import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, registerAuthRoutes } from "./replit_integrations/auth";

// User context for multi-tenancy
interface UserContext {
  userId: string;
  organizationId?: string;
  siteId?: string;
  role?: string;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication
  await setupAuth(app);
  registerAuthRoutes(app);

  // Helper to get user ID from request
  const getUserId = (req: any): string => {
    return req.user?.claims?.sub || "unknown";
  };

  // Helper to get user context for multi-tenancy
  const getUserContext = async (req: any): Promise<UserContext> => {
    const userId = req.user?.claims?.sub || "unknown";
    const siteUser = await storage.getSiteUserByUserId(userId);
    return {
      userId,
      organizationId: siteUser?.organizationId,
      siteId: siteUser?.siteId || undefined,
      role: siteUser?.role,
    };
  };

  // Role-based access control helper
  const hasRole = (userRole: string | undefined, allowedRoles: string[]): boolean => {
    if (!userRole) return false;
    return allowedRoles.includes(userRole);
  };

  // Middleware to check corporate-level access
  const requireCorporateAccess = async (req: Request, res: Response, next: NextFunction) => {
    const ctx = await getUserContext(req);
    if (!hasRole(ctx.role, ["corporate_admin", "corporate_viewer"])) {
      return res.status(403).json({ message: "Forbidden: Corporate access required" });
    }
    next();
  };

  // Middleware to check admin access
  const requireAdminAccess = async (req: Request, res: Response, next: NextFunction) => {
    const ctx = await getUserContext(req);
    if (!hasRole(ctx.role, ["corporate_admin", "site_owner"])) {
      return res.status(403).json({ message: "Forbidden: Admin access required" });
    }
    next();
  };

  // Dashboard (scoped by user's organization/site)
  app.get("/api/dashboard/stats", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Site users see their site stats, corporate users see org-wide stats
      const siteId = hasRole(ctx.role, ["corporate_admin", "corporate_viewer"]) 
        ? undefined 
        : ctx.siteId;
      const stats = await storage.getDashboardStats(siteId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  app.get("/api/dashboard/activity", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Site users see their site activity, corporate users see org-wide activity
      const orgId = ctx.organizationId;
      const siteId = hasRole(ctx.role, ["corporate_admin", "corporate_viewer"]) 
        ? undefined 
        : ctx.siteId;
      const events = await storage.getEventLogs(orgId, siteId, 10);
      const activity = events.map((event) => ({
        id: event.id,
        type: event.eventType.includes("incident") ? "incident" : 
              event.eventType.includes("acknowledge") ? "acknowledgment" : "other",
        description: `${event.eventType.replace(/_/g, " ")} - ${event.entityType}`,
        timestamp: event.createdAt ? new Date(event.createdAt).toLocaleString() : "",
        severity: (event.metadata as any)?.severity,
      }));
      res.json(activity);
    } catch (error) {
      console.error("Error fetching activity:", error);
      res.status(500).json({ message: "Failed to fetch activity" });
    }
  });

  // Organizations (all users can only see their own organization)
  app.get("/api/organizations", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // All users only see their own organization - no cross-tenant access
      if (ctx.organizationId) {
        const org = await storage.getOrganization(ctx.organizationId);
        res.json(org ? [org] : []);
      } else {
        res.json([]);
      }
    } catch (error) {
      console.error("Error fetching organizations:", error);
      res.status(500).json({ message: "Failed to fetch organizations" });
    }
  });

  app.get("/api/organizations/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // All users can only access their own organization
      if (ctx.organizationId !== req.params.id) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const org = await storage.getOrganization(req.params.id);
      if (!org) {
        return res.status(404).json({ message: "Organization not found" });
      }
      res.json(org);
    } catch (error) {
      console.error("Error fetching organization:", error);
      res.status(500).json({ message: "Failed to fetch organization" });
    }
  });

  app.post("/api/organizations", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Organization creation is typically a system/superadmin function
      // For now, corporate admins cannot create new organizations 
      // (they can only manage their own org)
      // This could be enabled for franchise expansion in a controlled way
      return res.status(403).json({ message: "Forbidden: Organization creation is restricted to system administrators" });
      
      // Disabled for security - uncomment if needed with proper system admin role
      /*
      if (!hasRole(ctx.role, ["corporate_admin"])) {
        return res.status(403).json({ message: "Forbidden: Corporate admin access required" });
      }
      const org = await storage.createOrganization(req.body);
      await storage.createEventLog({
        organizationId: org.id,
        userId: getUserId(req),
        eventType: "organization_created",
        entityType: "organization",
        entityId: org.id,
        metadata: { description: `Organization "${org.name}" created` },
      });
      res.status(201).json(org);
      */
    } catch (error) {
      console.error("Error creating organization:", error);
      res.status(500).json({ message: "Failed to create organization" });
    }
  });

  app.patch("/api/organizations/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Only corporate admins can update organizations, and only their own
      if (!hasRole(ctx.role, ["corporate_admin"])) {
        return res.status(403).json({ message: "Forbidden: Corporate admin access required" });
      }
      if (ctx.organizationId !== req.params.id) {
        return res.status(403).json({ message: "Forbidden: Can only update your own organization" });
      }
      const org = await storage.updateOrganization(req.params.id, req.body);
      if (!org) {
        return res.status(404).json({ message: "Organization not found" });
      }
      res.json(org);
    } catch (error) {
      console.error("Error updating organization:", error);
      res.status(500).json({ message: "Failed to update organization" });
    }
  });

  // Sites (strictly scoped to user's organization)
  app.get("/api/sites", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      if (!ctx.organizationId) {
        return res.json([]);
      }
      
      // Validate organizationId query param matches user's org (reject cross-org queries)
      const queryOrgId = req.query.organizationId as string | undefined;
      if (queryOrgId && queryOrgId !== ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden: Cannot access another organization's sites" });
      }
      
      // Corporate users can see all sites in their org, site users see their site only
      if (hasRole(ctx.role, ["corporate_admin", "corporate_viewer"])) {
        const siteList = await storage.getSites(ctx.organizationId);
        res.json(siteList);
      } else if (ctx.siteId) {
        const site = await storage.getSite(ctx.siteId);
        res.json(site ? [site] : []);
      } else {
        res.json([]);
      }
    } catch (error) {
      console.error("Error fetching sites:", error);
      res.status(500).json({ message: "Failed to fetch sites" });
    }
  });

  app.get("/api/sites/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const site = await storage.getSite(req.params.id);
      if (!site) {
        return res.status(404).json({ message: "Site not found" });
      }
      // Verify site belongs to user's organization
      if (site.organizationId !== ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      // Site users can only access their assigned site
      if (!hasRole(ctx.role, ["corporate_admin", "corporate_viewer"]) && ctx.siteId !== req.params.id) {
        return res.status(403).json({ message: "Forbidden" });
      }
      res.json(site);
    } catch (error) {
      console.error("Error fetching site:", error);
      res.status(500).json({ message: "Failed to fetch site" });
    }
  });

  app.post("/api/sites", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Only corporate admins can create sites
      if (!hasRole(ctx.role, ["corporate_admin"])) {
        return res.status(403).json({ message: "Forbidden: Corporate admin access required" });
      }
      if (!ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden: No organization context" });
      }
      
      // Force organizationId to user's org to prevent cross-org site creation
      const siteData = { ...req.body, organizationId: ctx.organizationId };
      
      const site = await storage.createSite(siteData);
      await storage.createEventLog({
        organizationId: site.organizationId,
        siteId: site.id,
        userId: getUserId(req),
        eventType: "site_created",
        entityType: "site",
        entityId: site.id,
        metadata: { description: `Site "${site.name}" created` },
      });
      res.status(201).json(site);
    } catch (error) {
      console.error("Error creating site:", error);
      res.status(500).json({ message: "Failed to create site" });
    }
  });

  app.patch("/api/sites/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Only corporate admins can update sites
      if (!hasRole(ctx.role, ["corporate_admin"])) {
        return res.status(403).json({ message: "Forbidden: Corporate admin access required" });
      }
      
      // Verify site belongs to user's organization
      const existingSite = await storage.getSite(req.params.id);
      if (!existingSite) {
        return res.status(404).json({ message: "Site not found" });
      }
      if (existingSite.organizationId !== ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden: Cannot update site from different organization" });
      }
      
      // Prevent changing organizationId
      const updateData = { ...req.body };
      delete updateData.organizationId;
      
      const site = await storage.updateSite(req.params.id, updateData);
      if (!site) {
        return res.status(404).json({ message: "Site not found" });
      }
      res.json(site);
    } catch (error) {
      console.error("Error updating site:", error);
      res.status(500).json({ message: "Failed to update site" });
    }
  });

  // Users (Site Users) - scoped by organization/site
  app.get("/api/users", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Corporate users see org users, site users see their site users
      if (hasRole(ctx.role, ["corporate_admin", "corporate_viewer"])) {
        const users = await storage.getSiteUsers(ctx.organizationId);
        res.json(users);
      } else if (ctx.siteId) {
        const users = await storage.getSiteUsers(ctx.organizationId, ctx.siteId);
        res.json(users);
      } else {
        res.json([]);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Only admins can create users
      if (!hasRole(ctx.role, ["corporate_admin", "site_owner"])) {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      if (!ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden: No organization context" });
      }
      
      // Force organizationId to user's org to prevent cross-org user creation
      const organizationId = ctx.organizationId;
      let siteId = req.body.siteId;
      
      // Validate siteId if provided - must be in user's org
      if (siteId) {
        const site = await storage.getSite(siteId);
        if (!site || site.organizationId !== ctx.organizationId) {
          return res.status(403).json({ message: "Forbidden: Cannot assign user to site outside your organization" });
        }
      }
      
      // Site owners can only create users for their own site
      if (!hasRole(ctx.role, ["corporate_admin"])) {
        siteId = ctx.siteId;
      }
      
      const user = await storage.createSiteUser({
        ...req.body,
        organizationId,
        siteId: siteId || null,
      });
      await storage.createEventLog({
        organizationId: user.organizationId,
        siteId: user.siteId || undefined,
        userId: getUserId(req),
        eventType: "user_created",
        entityType: "site_user",
        entityId: user.id,
        metadata: { description: `User "${user.firstName} ${user.lastName}" created with role ${user.role}` },
      });
      res.status(201).json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  // Children (scoped by user's organization/site)
  app.get("/api/children", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      if (!ctx.organizationId) {
        return res.json([]);
      }
      
      // Get all sites in user's org first
      const orgSites = await storage.getSites(ctx.organizationId);
      const orgSiteIds = new Set(orgSites.map((s) => s.id));
      
      // For site-level users, further restrict to their site
      const allowedSiteIds = hasRole(ctx.role, ["corporate_admin", "corporate_viewer"])
        ? orgSiteIds
        : new Set(ctx.siteId ? [ctx.siteId] : []);
      
      // Optional siteId filter from query - must be validated
      const querySiteId = req.query.siteId as string | undefined;
      if (querySiteId && !allowedSiteIds.has(querySiteId)) {
        return res.status(403).json({ message: "Forbidden: Cannot access that site" });
      }
      
      const siteId = querySiteId || (hasRole(ctx.role, ["corporate_admin", "corporate_viewer"]) ? undefined : ctx.siteId);
      let childrenList = await storage.getChildren(siteId);
      
      // Additional org filtering for corporate users without siteId
      if (!siteId) {
        childrenList = childrenList.filter((c) => orgSiteIds.has(c.siteId));
      }
      
      res.json(childrenList);
    } catch (error) {
      console.error("Error fetching children:", error);
      res.status(500).json({ message: "Failed to fetch children" });
    }
  });

  app.get("/api/children/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const child = await storage.getChild(req.params.id);
      if (!child) {
        return res.status(404).json({ message: "Child not found" });
      }
      // Verify user has access to this child's site (includes org check)
      if (!await verifySiteAccess(child.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      res.json(child);
    } catch (error) {
      console.error("Error fetching child:", error);
      res.status(500).json({ message: "Failed to fetch child" });
    }
  });

  app.post("/api/children", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      if (!ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden: No organization context" });
      }
      
      // Derive siteId from user context if not corporate level
      let siteId = req.body.siteId;
      if (!hasRole(ctx.role, ["corporate_admin", "corporate_viewer"])) {
        siteId = ctx.siteId; // Force user's site
      }
      if (!siteId) {
        return res.status(400).json({ message: "Site ID required" });
      }
      
      // Validate site belongs to user's organization
      if (!await verifySiteAccess(siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden: Cannot create child at that site" });
      }
      
      const child = await storage.createChild({ ...req.body, siteId });
      const site = await storage.getSite(child.siteId);
      await storage.createEventLog({
        organizationId: site?.organizationId,
        siteId: child.siteId,
        userId: getUserId(req),
        eventType: "child_enrolled",
        entityType: "child",
        entityId: child.id,
        metadata: { description: `${child.firstName} ${child.lastName} enrolled` },
      });
      res.status(201).json(child);
    } catch (error) {
      console.error("Error creating child:", error);
      res.status(500).json({ message: "Failed to create child" });
    }
  });

  app.patch("/api/children/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const existingChild = await storage.getChild(req.params.id);
      if (!existingChild) {
        return res.status(404).json({ message: "Child not found" });
      }
      // Verify user has access to this child's site (includes org check)
      if (!await verifySiteAccess(existingChild.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      // Prevent changing siteId to a site user doesn't have access to
      if (req.body.siteId) {
        if (!await verifySiteAccess(req.body.siteId, ctx)) {
          return res.status(403).json({ message: "Cannot move child to different site" });
        }
      }
      
      const child = await storage.updateChild(req.params.id, req.body);
      if (!child) {
        return res.status(404).json({ message: "Child not found" });
      }
      const site = await storage.getSite(child.siteId);
      await storage.createEventLog({
        organizationId: site?.organizationId,
        siteId: child.siteId,
        userId: getUserId(req),
        eventType: "child_updated",
        entityType: "child",
        entityId: child.id,
        metadata: { description: `${child.firstName} ${child.lastName} updated` },
      });
      res.json(child);
    } catch (error) {
      console.error("Error updating child:", error);
      res.status(500).json({ message: "Failed to update child" });
    }
  });

  // Helper to verify organization-level access (even for corporate roles)
  const verifyOrganizationAccess = async (entityOrgId: string | null | undefined, ctx: UserContext): Promise<boolean> => {
    if (!ctx.organizationId) return false; // User must belong to an org
    if (!entityOrgId) return true; // Entity has no org (system-wide)
    return entityOrgId === ctx.organizationId;
  };

  // Helper to verify site-level access (includes org check)
  const verifySiteAccess = async (entitySiteId: string, ctx: UserContext): Promise<boolean> => {
    const site = await storage.getSite(entitySiteId);
    if (!site) return false;
    
    // First verify organization access
    if (!await verifyOrganizationAccess(site.organizationId, ctx)) return false;
    
    // Corporate users can access any site within their org
    if (hasRole(ctx.role, ["corporate_admin", "corporate_viewer"])) return true;
    
    // Site-level users can only access their assigned site
    return ctx.siteId === entitySiteId;
  };

  // Helper to verify guardian belongs to user's accessible sites (within their org)
  const verifyGuardianAccess = async (guardianId: string, ctx: UserContext): Promise<boolean> => {
    if (!ctx.organizationId) return false;
    
    // Guardian is accessible if they are linked to any child at user's site/org
    const linkedChildren = await storage.getChildrenByGuardian(guardianId);
    if (linkedChildren.length === 0) return false; // Unlinked guardians not accessible
    
    // Verify at least one linked child is at user's org/site
    for (const child of linkedChildren) {
      const site = await storage.getSite(child.siteId);
      if (!site || site.organizationId !== ctx.organizationId) continue;
      
      // Corporate roles can access any child in their org
      if (hasRole(ctx.role, ["corporate_admin", "corporate_viewer"])) return true;
      
      // Site users can only access children at their site
      if (ctx.siteId === child.siteId) return true;
    }
    
    return false;
  };

  // Guardians (with child relationships, scoped by organization/site)
  app.get("/api/guardians", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      if (!ctx.organizationId) {
        return res.json([]);
      }
      
      const guardianList = await storage.getGuardians();
      
      // Filter guardians by organization/site access
      const accessibleGuardians = await Promise.all(
        guardianList.map(async (guardian) => {
          const childLinks = await storage.getChildrenByGuardian(guardian.id);
          
          // Filter children to only those in user's org
          const orgChildren = [];
          for (const child of childLinks) {
            const site = await storage.getSite(child.siteId);
            if (!site || site.organizationId !== ctx.organizationId) continue;
            
            // For site users, further filter to their site
            if (!hasRole(ctx.role, ["corporate_admin", "corporate_viewer"]) && ctx.siteId !== child.siteId) {
              continue;
            }
            
            orgChildren.push(child);
          }
          
          if (orgChildren.length === 0) return null;
          
          return {
            ...guardian,
            childrenNames: orgChildren.map((c) => `${c.firstName} ${c.lastName}`),
          };
        })
      );
      
      res.json(accessibleGuardians.filter((g) => g !== null));
    } catch (error) {
      console.error("Error fetching guardians:", error);
      res.status(500).json({ message: "Failed to fetch guardians" });
    }
  });

  app.get("/api/guardians/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const guardian = await storage.getGuardian(req.params.id);
      if (!guardian) {
        return res.status(404).json({ message: "Guardian not found" });
      }
      
      // Verify user has access to this guardian
      const hasAccess = await verifyGuardianAccess(guardian.id, ctx);
      if (!hasAccess) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const linkedChildren = await storage.getChildrenByGuardian(guardian.id);
      res.json({
        ...guardian,
        childrenNames: linkedChildren.map((c) => `${c.firstName} ${c.lastName}`),
      });
    } catch (error) {
      console.error("Error fetching guardian:", error);
      res.status(500).json({ message: "Failed to fetch guardian" });
    }
  });

  app.post("/api/guardians", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      if (!ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden: No organization context" });
      }
      
      // If childId is provided, verify user has access to that child (includes org check)
      if (req.body.childId) {
        const child = await storage.getChild(req.body.childId);
        if (!child) {
          return res.status(404).json({ message: "Child not found" });
        }
        // Use verifySiteAccess which includes org validation
        if (!await verifySiteAccess(child.siteId, ctx)) {
          return res.status(403).json({ message: "Cannot create guardian for child at different site/organization" });
        }
      }
      
      const guardian = await storage.createGuardian(req.body);
      
      // Link to child if specified
      if (req.body.childId) {
        await storage.linkChildGuardian(req.body.childId, guardian.id);
        const child = await storage.getChild(req.body.childId);
        const site = child ? await storage.getSite(child.siteId) : null;
        await storage.createEventLog({
          organizationId: site?.organizationId,
          siteId: child?.siteId,
          userId: getUserId(req),
          eventType: "guardian_added",
          entityType: "guardian",
          entityId: guardian.id,
          metadata: { description: `${guardian.firstName} ${guardian.lastName} added for ${child?.firstName} ${child?.lastName}` },
        });
      } else {
        await storage.createEventLog({
          organizationId: ctx.organizationId,
          siteId: ctx.siteId,
          userId: getUserId(req),
          eventType: "guardian_added",
          entityType: "guardian",
          entityId: guardian.id,
          metadata: { description: `${guardian.firstName} ${guardian.lastName} added` },
        });
      }
      
      res.status(201).json(guardian);
    } catch (error) {
      console.error("Error creating guardian:", error);
      res.status(500).json({ message: "Failed to create guardian" });
    }
  });

  app.patch("/api/guardians/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      if (!ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden: No organization context" });
      }
      
      const existingGuardian = await storage.getGuardian(req.params.id);
      if (!existingGuardian) {
        return res.status(404).json({ message: "Guardian not found" });
      }
      
      // Verify user has access to this guardian
      const hasAccess = await verifyGuardianAccess(existingGuardian.id, ctx);
      if (!hasAccess) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // Guardian updates don't contain foreign keys that need validation
      // (child linkages are handled separately if needed)
      
      const guardian = await storage.updateGuardian(req.params.id, req.body);
      if (!guardian) {
        return res.status(404).json({ message: "Guardian not found" });
      }
      res.json(guardian);
    } catch (error) {
      console.error("Error updating guardian:", error);
      res.status(500).json({ message: "Failed to update guardian" });
    }
  });

  // Incidents (scoped by user's organization/site)
  app.get("/api/incidents", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      if (!ctx.organizationId) {
        return res.json([]);
      }
      
      // Get all sites in user's org first
      const orgSites = await storage.getSites(ctx.organizationId);
      const orgSiteIds = new Set(orgSites.map((s) => s.id));
      
      // For site-level users, further restrict to their site
      const allowedSiteIds = hasRole(ctx.role, ["corporate_admin", "corporate_viewer"])
        ? orgSiteIds
        : new Set(ctx.siteId ? [ctx.siteId] : []);
      
      // Optional siteId filter from query - must be validated
      const querySiteId = req.query.siteId as string | undefined;
      if (querySiteId && !allowedSiteIds.has(querySiteId)) {
        return res.status(403).json({ message: "Forbidden: Cannot access that site" });
      }
      
      const siteId = querySiteId || (hasRole(ctx.role, ["corporate_admin", "corporate_viewer"]) ? undefined : ctx.siteId);
      let incidentList = await storage.getIncidents(siteId);
      
      // Additional org filtering for corporate users without siteId
      if (!siteId) {
        incidentList = incidentList.filter((i) => orgSiteIds.has(i.siteId));
      }
      
      // Enrich with child names
      const enriched = await Promise.all(
        incidentList.map(async (incident) => {
          const child = await storage.getChild(incident.childId);
          const notifications = await storage.getParentNotifications(incident.id);
          const pending = notifications.filter((n) => n.status === "pending").length;
          return {
            ...incident,
            childName: child ? `${child.firstName} ${child.lastName}` : undefined,
            pendingAcknowledgments: pending,
          };
        })
      );
      res.json(enriched);
    } catch (error) {
      console.error("Error fetching incidents:", error);
      res.status(500).json({ message: "Failed to fetch incidents" });
    }
  });

  app.get("/api/incidents/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const incident = await storage.getIncident(req.params.id);
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
      }
      // Verify user has access to this incident's site (includes org check)
      if (!await verifySiteAccess(incident.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const child = await storage.getChild(incident.childId);
      const notifications = await storage.getParentNotifications(incident.id);
      const evidenceList = await storage.getEvidence(incident.id);
      res.json({
        ...incident,
        childName: child ? `${child.firstName} ${child.lastName}` : undefined,
        notifications,
        evidence: evidenceList,
      });
    } catch (error) {
      console.error("Error fetching incident:", error);
      res.status(500).json({ message: "Failed to fetch incident" });
    }
  });

  app.post("/api/incidents", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      if (!ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden: No organization context" });
      }
      
      // Derive siteId from user context if not corporate level
      let siteId = req.body.siteId;
      if (!hasRole(ctx.role, ["corporate_admin", "corporate_viewer"])) {
        siteId = ctx.siteId;
      }
      if (!siteId) {
        return res.status(400).json({ message: "Site ID required" });
      }
      
      // Validate site belongs to user's organization
      if (!await verifySiteAccess(siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden: Cannot create incident at that site" });
      }
      
      // Verify the child belongs to the site and user has access
      const child = await storage.getChild(req.body.childId);
      if (!child) {
        return res.status(404).json({ message: "Child not found" });
      }
      if (child.siteId !== siteId) {
        return res.status(400).json({ message: "Child does not belong to specified site" });
      }
      
      const incident = await storage.createIncident({
        ...req.body,
        siteId,
        reportedById: getUserId(req),
      });
      const site = await storage.getSite(incident.siteId);
      await storage.createEventLog({
        organizationId: site?.organizationId,
        siteId: incident.siteId,
        userId: getUserId(req),
        eventType: "incident_created",
        entityType: "incident",
        entityId: incident.id,
        metadata: {
          description: `${incident.incidentType} incident reported for ${child.firstName} ${child.lastName}`,
          severity: incident.severity,
        },
      });
      res.status(201).json(incident);
    } catch (error) {
      console.error("Error creating incident:", error);
      res.status(500).json({ message: "Failed to create incident" });
    }
  });

  app.patch("/api/incidents/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const existingIncident = await storage.getIncident(req.params.id);
      if (!existingIncident) {
        return res.status(404).json({ message: "Incident not found" });
      }
      // Verify user has access to this incident's site (includes org check)
      if (!await verifySiteAccess(existingIncident.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      // Validate foreign keys if being changed - prevent cross-org linkage
      const updateData = { ...req.body };
      if (updateData.siteId && updateData.siteId !== existingIncident.siteId) {
        if (!await verifySiteAccess(updateData.siteId, ctx)) {
          return res.status(403).json({ message: "Cannot move incident to different site/organization" });
        }
      }
      if (updateData.childId && updateData.childId !== existingIncident.childId) {
        const child = await storage.getChild(updateData.childId);
        if (!child) {
          return res.status(404).json({ message: "Child not found" });
        }
        if (!await verifySiteAccess(child.siteId, ctx)) {
          return res.status(403).json({ message: "Cannot link incident to child outside your organization" });
        }
      }
      
      const incident = await storage.updateIncident(req.params.id, updateData);
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
      }
      const site = await storage.getSite(incident.siteId);
      await storage.createEventLog({
        organizationId: site?.organizationId,
        siteId: incident.siteId,
        userId: getUserId(req),
        eventType: "incident_updated",
        entityType: "incident",
        entityId: incident.id,
        metadata: { description: "Incident updated" },
      });
      res.json(incident);
    } catch (error) {
      console.error("Error updating incident:", error);
      res.status(500).json({ message: "Failed to update incident" });
    }
  });

  app.post("/api/incidents/:id/close", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const existingIncident = await storage.getIncident(req.params.id);
      if (!existingIncident) {
        return res.status(404).json({ message: "Incident not found" });
      }
      // Verify user has access to this incident's site (includes org check)
      if (!await verifySiteAccess(existingIncident.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const incident = await storage.closeIncident(req.params.id, getUserId(req));
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
      }
      const site = await storage.getSite(incident.siteId);
      await storage.createEventLog({
        organizationId: site?.organizationId,
        siteId: incident.siteId,
        userId: getUserId(req),
        eventType: "incident_closed",
        entityType: "incident",
        entityId: incident.id,
        metadata: { description: "Incident closed" },
      });
      res.json(incident);
    } catch (error) {
      console.error("Error closing incident:", error);
      res.status(500).json({ message: "Failed to close incident" });
    }
  });

  // Parent Notifications - Immutable workflow (scoped by incident access)
  app.get("/api/incidents/:incidentId/notifications", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const incident = await storage.getIncident(req.params.incidentId);
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
      }
      // Verify user has access to this incident's site (includes org check)
      if (!await verifySiteAccess(incident.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const notifications = await storage.getParentNotifications(req.params.incidentId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.post("/api/incidents/:incidentId/notifications", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const incident = await storage.getIncident(req.params.incidentId);
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
      }
      // Verify user has access to this incident's site (includes org check)
      if (!await verifySiteAccess(incident.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }

      // Create immutable snapshot of the message
      const child = await storage.getChild(incident.childId);
      const messageSnapshot = `Incident Report for ${child?.firstName} ${child?.lastName}\n\n` +
        `Type: ${incident.incidentType}\n` +
        `Occurred: ${new Date(incident.occurredAt).toLocaleString()}\n` +
        `Location: ${incident.location || "Not specified"}\n\n` +
        `Description: ${incident.description}\n\n` +
        `Actions Taken: ${incident.actionsTaken || "None specified"}\n\n` +
        (req.body.additionalMessage || "");

      const notification = await storage.createParentNotification({
        ...req.body,
        incidentId: req.params.incidentId,
        sentById: getUserId(req),
        sentAt: new Date(),
        messageSnapshot,
        status: "sent",
      });

      const site = await storage.getSite(incident.siteId);
      await storage.createEventLog({
        organizationId: site?.organizationId,
        siteId: incident.siteId,
        userId: getUserId(req),
        eventType: "parent_notified",
        entityType: "parent_notification",
        entityId: notification.id,
        metadata: { 
          description: `Parent notification sent for incident #${incident.id.slice(0, 8)}`,
          deliveryMethod: notification.deliveryMethod,
          guardianId: notification.guardianId,
          incidentId: incident.id,
        },
      });
      res.status(201).json(notification);
    } catch (error) {
      console.error("Error creating notification:", error);
      res.status(500).json({ message: "Failed to create notification" });
    }
  });

  app.post("/api/notifications/:id/acknowledge", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      
      // First get the notification to find the incident
      const existingNotification = await storage.getParentNotificationById(req.params.id);
      if (!existingNotification) {
        return res.status(404).json({ message: "Notification not found" });
      }
      
      // Verify user has access to this incident's site
      const incident = await storage.getIncident(existingNotification.incidentId);
      if (!incident) {
        return res.status(404).json({ message: "Associated incident not found" });
      }
      // Verify user has access to this incident's site (includes org check)
      if (!await verifySiteAccess(incident.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const { signature, notes } = req.body;
      const notification = await storage.acknowledgeNotification(req.params.id, signature, notes);
      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }
      
      const site = await storage.getSite(incident.siteId);
      
      await storage.createEventLog({
        organizationId: site?.organizationId,
        siteId: incident.siteId,
        userId: getUserId(req),
        eventType: "parent_acknowledged",
        entityType: "parent_notification",
        entityId: notification.id,
        metadata: { 
          description: `Parent acknowledged notification for incident #${notification.incidentId.slice(0, 8)}`,
          incidentId: notification.incidentId,
          acknowledgedAt: notification.acknowledgedAt,
        },
      });
      res.json(notification);
    } catch (error) {
      console.error("Error acknowledging notification:", error);
      res.status(500).json({ message: "Failed to acknowledge notification" });
    }
  });

  // Export parent acknowledgments for an incident (compliance export)
  app.get("/api/incidents/:incidentId/notifications/export", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const incident = await storage.getIncident(req.params.incidentId);
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
      }
      // Verify user has access to this incident's site (includes org check)
      if (!await verifySiteAccess(incident.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const notifications = await storage.getParentNotifications(req.params.incidentId);
      const child = await storage.getChild(incident.childId);
      
      const exportData = {
        incidentId: incident.id,
        childName: child ? `${child.firstName} ${child.lastName}` : "Unknown",
        incidentType: incident.incidentType,
        severity: incident.severity,
        occurredAt: incident.occurredAt,
        description: incident.description,
        notifications: notifications.map((n) => ({
          id: n.id,
          deliveryMethod: n.deliveryMethod,
          messageSnapshot: n.messageSnapshot,
          sentAt: n.sentAt,
          status: n.status,
          acknowledgedAt: n.acknowledgedAt,
          acknowledgedSignature: n.acknowledgedSignature,
          acknowledgedNotes: n.acknowledgedNotes,
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: getUserId(req),
      };
      
      res.json(exportData);
    } catch (error) {
      console.error("Error exporting notifications:", error);
      res.status(500).json({ message: "Failed to export notifications" });
    }
  });

  // Medications (scoped by user's organization/site)
  app.get("/api/medications", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      if (!ctx.organizationId) {
        return res.json([]);
      }
      
      // Get all sites in user's org first
      const orgSites = await storage.getSites(ctx.organizationId);
      const orgSiteIds = new Set(orgSites.map((s) => s.id));
      
      // Get accessible children based on role
      let accessibleChildIds: Set<string>;
      if (hasRole(ctx.role, ["corporate_admin", "corporate_viewer"])) {
        // Corporate users can see medications for all children in their org
        const allOrgChildren = await Promise.all(
          Array.from(orgSiteIds).map((siteId) => storage.getChildren(siteId))
        );
        accessibleChildIds = new Set(allOrgChildren.flat().map((c) => c.id));
      } else if (ctx.siteId) {
        // Site users only see medications for children at their site
        const siteChildren = await storage.getChildren(ctx.siteId);
        accessibleChildIds = new Set(siteChildren.map((c) => c.id));
      } else {
        return res.json([]);
      }
      
      // Validate childId filter if provided
      const childId = req.query.childId as string | undefined;
      if (childId && !accessibleChildIds.has(childId)) {
        return res.status(403).json({ message: "Forbidden: Cannot access that child's medications" });
      }
      
      let medicationList = await storage.getMedications(childId);
      
      // Filter to only accessible children
      medicationList = medicationList.filter((m) => accessibleChildIds.has(m.childId));
      
      // Enrich with child names
      const enriched = await Promise.all(
        medicationList.map(async (med) => {
          const child = await storage.getChild(med.childId);
          return {
            ...med,
            childName: child ? `${child.firstName} ${child.lastName}` : undefined,
          };
        })
      );
      res.json(enriched);
    } catch (error) {
      console.error("Error fetching medications:", error);
      res.status(500).json({ message: "Failed to fetch medications" });
    }
  });

  app.get("/api/medications/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const medication = await storage.getMedication(req.params.id);
      if (!medication) {
        return res.status(404).json({ message: "Medication not found" });
      }
      // Get child to check site access
      const child = await storage.getChild(medication.childId);
      if (!child) {
        return res.status(404).json({ message: "Associated child not found" });
      }
      // Verify user has access to this child's site (includes org check)
      if (!await verifySiteAccess(child.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const logs = await storage.getMedicationLogs(medication.id);
      res.json({ 
        ...medication, 
        logs,
        childName: `${child.firstName} ${child.lastName}`,
      });
    } catch (error) {
      console.error("Error fetching medication:", error);
      res.status(500).json({ message: "Failed to fetch medication" });
    }
  });

  app.get("/api/medications/:id/logs", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const medication = await storage.getMedication(req.params.id);
      if (!medication) {
        return res.status(404).json({ message: "Medication not found" });
      }
      const child = await storage.getChild(medication.childId);
      if (!child) {
        return res.status(404).json({ message: "Associated child not found" });
      }
      // Verify user has access to this child's site (includes org check)
      if (!await verifySiteAccess(child.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const logs = await storage.getMedicationLogs(req.params.id);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching medication logs:", error);
      res.status(500).json({ message: "Failed to fetch medication logs" });
    }
  });

  app.post("/api/medications", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Verify child belongs to user's site
      const child = await storage.getChild(req.body.childId);
      if (!child) {
        return res.status(404).json({ message: "Child not found" });
      }
      // Verify user has access to this child's site (includes org check)
      if (!await verifySiteAccess(child.siteId, ctx)) {
        return res.status(403).json({ message: "Cannot create medication for child at different site" });
      }
      
      const medication = await storage.createMedication(req.body);
      const site = await storage.getSite(child.siteId);
      await storage.createEventLog({
        organizationId: site?.organizationId,
        siteId: child.siteId,
        userId: getUserId(req),
        eventType: "medication_created",
        entityType: "medication",
        entityId: medication.id,
        metadata: { description: `Medication "${medication.name}" created for ${child.firstName} ${child.lastName}` },
      });
      res.status(201).json(medication);
    } catch (error) {
      console.error("Error creating medication:", error);
      res.status(500).json({ message: "Failed to create medication" });
    }
  });

  app.patch("/api/medications/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const existingMedication = await storage.getMedication(req.params.id);
      if (!existingMedication) {
        return res.status(404).json({ message: "Medication not found" });
      }
      const child = await storage.getChild(existingMedication.childId);
      if (!child) {
        return res.status(404).json({ message: "Associated child not found" });
      }
      // Verify user has access to this child's site (includes org check)
      if (!await verifySiteAccess(child.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const medication = await storage.updateMedication(req.params.id, req.body);
      if (!medication) {
        return res.status(404).json({ message: "Medication not found" });
      }
      res.json(medication);
    } catch (error) {
      console.error("Error updating medication:", error);
      res.status(500).json({ message: "Failed to update medication" });
    }
  });

  app.post("/api/medications/:id/log", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const medication = await storage.getMedication(req.params.id);
      if (!medication) {
        return res.status(404).json({ message: "Medication not found" });
      }
      const child = await storage.getChild(medication.childId);
      if (!child) {
        return res.status(404).json({ message: "Associated child not found" });
      }
      // Verify user has access to this child's site (includes org check)
      if (!await verifySiteAccess(child.siteId, ctx)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const log = await storage.createMedicationLog({
        ...req.body,
        medicationId: req.params.id,
        childId: medication.childId,
        administeredById: getUserId(req),
        administeredAt: new Date(),
      });
      const site = await storage.getSite(child.siteId);
      await storage.createEventLog({
        organizationId: site?.organizationId,
        siteId: child.siteId,
        userId: getUserId(req),
        eventType: "medication_administered",
        entityType: "medication_log",
        entityId: log.id,
        metadata: { description: `${medication.name} administered to ${child.firstName} ${child.lastName}` },
      });
      res.status(201).json(log);
    } catch (error) {
      console.error("Error logging medication:", error);
      res.status(500).json({ message: "Failed to log medication" });
    }
  });

  // Policies (scoped by user's organization)
  app.get("/api/policies", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const orgId = ctx.organizationId || (req.query.organizationId as string | undefined);
      const policyList = await storage.getPolicies(orgId);
      
      // Enrich with acknowledgment counts
      const enriched = await Promise.all(
        policyList.map(async (policy) => {
          const acks = await storage.getPolicyAcknowledgments(policy.id);
          return {
            ...policy,
            acknowledgedCount: acks.length,
            requiredCount: 10, // Placeholder - would be based on active staff
          };
        })
      );
      res.json(enriched);
    } catch (error) {
      console.error("Error fetching policies:", error);
      res.status(500).json({ message: "Failed to fetch policies" });
    }
  });

  app.get("/api/policies/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const policy = await storage.getPolicy(req.params.id);
      if (!policy) {
        return res.status(404).json({ message: "Policy not found" });
      }
      // Verify user has access to this organization's policies
      if (ctx.organizationId && policy.organizationId !== ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const acks = await storage.getPolicyAcknowledgments(policy.id);
      res.json({ ...policy, acknowledgments: acks });
    } catch (error) {
      console.error("Error fetching policy:", error);
      res.status(500).json({ message: "Failed to fetch policy" });
    }
  });

  app.post("/api/policies", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Only corporate admins can create policies
      if (!hasRole(ctx.role, ["corporate_admin"])) {
        return res.status(403).json({ message: "Forbidden: Corporate admin access required" });
      }
      
      const organizationId = req.body.organizationId || ctx.organizationId;
      if (!organizationId) {
        return res.status(400).json({ message: "Organization ID required" });
      }
      
      const policy = await storage.createPolicy({
        ...req.body,
        organizationId,
        createdById: getUserId(req),
      });
      await storage.createEventLog({
        organizationId: policy.organizationId,
        userId: getUserId(req),
        eventType: "policy_created",
        entityType: "policy",
        entityId: policy.id,
        metadata: { description: `Policy "${policy.title}" created` },
      });
      res.status(201).json(policy);
    } catch (error) {
      console.error("Error creating policy:", error);
      res.status(500).json({ message: "Failed to create policy" });
    }
  });

  app.patch("/api/policies/:id", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Only corporate admins can update policies
      if (!hasRole(ctx.role, ["corporate_admin"])) {
        return res.status(403).json({ message: "Forbidden: Corporate admin access required" });
      }
      
      const existingPolicy = await storage.getPolicy(req.params.id);
      if (!existingPolicy) {
        return res.status(404).json({ message: "Policy not found" });
      }
      // Verify organization access
      if (ctx.organizationId && existingPolicy.organizationId !== ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const policy = await storage.updatePolicy(req.params.id, req.body);
      if (!policy) {
        return res.status(404).json({ message: "Policy not found" });
      }
      await storage.createEventLog({
        organizationId: policy.organizationId,
        userId: getUserId(req),
        eventType: "policy_updated",
        entityType: "policy",
        entityId: policy.id,
        metadata: { description: `Policy "${policy.title}" updated to v${policy.version}` },
      });
      res.json(policy);
    } catch (error) {
      console.error("Error updating policy:", error);
      res.status(500).json({ message: "Failed to update policy" });
    }
  });

  app.post("/api/policies/:id/acknowledge", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const policy = await storage.getPolicy(req.params.id);
      if (!policy) {
        return res.status(404).json({ message: "Policy not found" });
      }
      // Verify user has access to this organization's policies
      if (ctx.organizationId && policy.organizationId !== ctx.organizationId) {
        return res.status(403).json({ message: "Forbidden" });
      }
      
      const ack = await storage.createPolicyAcknowledgment({
        policyId: req.params.id,
        userId: getUserId(req),
        signature: req.body.signature,
        ipAddress: req.ip,
      });
      await storage.createEventLog({
        organizationId: policy.organizationId,
        userId: getUserId(req),
        eventType: "policy_acknowledged",
        entityType: "policy_acknowledgment",
        entityId: ack.id,
        metadata: { description: `Policy "${policy.title}" acknowledged` },
      });
      res.status(201).json(ack);
    } catch (error) {
      console.error("Error acknowledging policy:", error);
      res.status(500).json({ message: "Failed to acknowledge policy" });
    }
  });

  // Event Log (scoped by user's organization/site)
  app.get("/api/events", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Corporate users can see all events, site users only see their site
      const orgId = hasRole(ctx.role, ["corporate_admin", "corporate_viewer"]) 
        ? (req.query.organizationId as string | undefined) || ctx.organizationId
        : ctx.organizationId;
      const siteId = hasRole(ctx.role, ["corporate_admin", "corporate_viewer"]) 
        ? (req.query.siteId as string | undefined) 
        : ctx.siteId;
      const limit = parseInt(req.query.limit as string) || 50;
      const events = await storage.getEventLogs(orgId, siteId, limit);
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  return httpServer;
}
