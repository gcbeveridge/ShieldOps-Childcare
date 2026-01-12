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

  // Dashboard
  app.get("/api/dashboard/stats", isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  app.get("/api/dashboard/activity", isAuthenticated, async (req, res) => {
    try {
      const events = await storage.getEventLogs(undefined, undefined, 10);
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

  // Organizations
  app.get("/api/organizations", isAuthenticated, async (req, res) => {
    try {
      const orgs = await storage.getOrganizations();
      res.json(orgs);
    } catch (error) {
      console.error("Error fetching organizations:", error);
      res.status(500).json({ message: "Failed to fetch organizations" });
    }
  });

  app.get("/api/organizations/:id", isAuthenticated, async (req, res) => {
    try {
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
      const org = await storage.createOrganization(req.body);
      await storage.createEventLog({
        organizationId: org.id,
        userId: getUserId(req),
        eventType: "policy_created",
        entityType: "organization",
        entityId: org.id,
        metadata: { description: `Organization "${org.name}" created` },
      });
      res.status(201).json(org);
    } catch (error) {
      console.error("Error creating organization:", error);
      res.status(500).json({ message: "Failed to create organization" });
    }
  });

  app.patch("/api/organizations/:id", isAuthenticated, async (req, res) => {
    try {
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

  // Sites
  app.get("/api/sites", isAuthenticated, async (req, res) => {
    try {
      const orgId = req.query.organizationId as string | undefined;
      const siteList = await storage.getSites(orgId);
      res.json(siteList);
    } catch (error) {
      console.error("Error fetching sites:", error);
      res.status(500).json({ message: "Failed to fetch sites" });
    }
  });

  app.get("/api/sites/:id", isAuthenticated, async (req, res) => {
    try {
      const site = await storage.getSite(req.params.id);
      if (!site) {
        return res.status(404).json({ message: "Site not found" });
      }
      res.json(site);
    } catch (error) {
      console.error("Error fetching site:", error);
      res.status(500).json({ message: "Failed to fetch site" });
    }
  });

  app.post("/api/sites", isAuthenticated, async (req, res) => {
    try {
      const site = await storage.createSite(req.body);
      await storage.createEventLog({
        organizationId: site.organizationId,
        siteId: site.id,
        userId: getUserId(req),
        eventType: "policy_created",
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
      const site = await storage.updateSite(req.params.id, req.body);
      if (!site) {
        return res.status(404).json({ message: "Site not found" });
      }
      res.json(site);
    } catch (error) {
      console.error("Error updating site:", error);
      res.status(500).json({ message: "Failed to update site" });
    }
  });

  // Users (Site Users)
  app.get("/api/users", isAuthenticated, async (req, res) => {
    try {
      const users = await storage.getSiteUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", isAuthenticated, async (req, res) => {
    try {
      const user = await storage.createSiteUser(req.body);
      res.status(201).json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  // Children (scoped by user's site)
  app.get("/api/children", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      // Corporate users can see all children, site users only see their site
      const siteId = hasRole(ctx.role, ["corporate_admin", "corporate_viewer"]) 
        ? (req.query.siteId as string | undefined) 
        : ctx.siteId;
      const childrenList = await storage.getChildren(siteId);
      res.json(childrenList);
    } catch (error) {
      console.error("Error fetching children:", error);
      res.status(500).json({ message: "Failed to fetch children" });
    }
  });

  app.get("/api/children/:id", isAuthenticated, async (req, res) => {
    try {
      const child = await storage.getChild(req.params.id);
      if (!child) {
        return res.status(404).json({ message: "Child not found" });
      }
      res.json(child);
    } catch (error) {
      console.error("Error fetching child:", error);
      res.status(500).json({ message: "Failed to fetch child" });
    }
  });

  app.post("/api/children", isAuthenticated, async (req, res) => {
    try {
      const child = await storage.createChild(req.body);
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
      const child = await storage.updateChild(req.params.id, req.body);
      if (!child) {
        return res.status(404).json({ message: "Child not found" });
      }
      await storage.createEventLog({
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

  // Guardians (with child relationships)
  app.get("/api/guardians", isAuthenticated, async (req, res) => {
    try {
      const guardianList = await storage.getGuardians();
      // Enrich with linked children names
      const enriched = await Promise.all(
        guardianList.map(async (guardian) => {
          const childLinks = await storage.getChildrenByGuardian(guardian.id);
          return {
            ...guardian,
            childrenNames: childLinks.map((c) => `${c.firstName} ${c.lastName}`),
          };
        })
      );
      res.json(enriched);
    } catch (error) {
      console.error("Error fetching guardians:", error);
      res.status(500).json({ message: "Failed to fetch guardians" });
    }
  });

  app.get("/api/guardians/:id", isAuthenticated, async (req, res) => {
    try {
      const guardian = await storage.getGuardian(req.params.id);
      if (!guardian) {
        return res.status(404).json({ message: "Guardian not found" });
      }
      res.json(guardian);
    } catch (error) {
      console.error("Error fetching guardian:", error);
      res.status(500).json({ message: "Failed to fetch guardian" });
    }
  });

  app.post("/api/guardians", isAuthenticated, async (req, res) => {
    try {
      const guardian = await storage.createGuardian(req.body);
      await storage.createEventLog({
        userId: getUserId(req),
        eventType: "guardian_added",
        entityType: "guardian",
        entityId: guardian.id,
        metadata: { description: `${guardian.firstName} ${guardian.lastName} added` },
      });
      res.status(201).json(guardian);
    } catch (error) {
      console.error("Error creating guardian:", error);
      res.status(500).json({ message: "Failed to create guardian" });
    }
  });

  app.patch("/api/guardians/:id", isAuthenticated, async (req, res) => {
    try {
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
      // Corporate users can see all incidents, site users only see their site
      const siteId = hasRole(ctx.role, ["corporate_admin", "corporate_viewer"]) 
        ? (req.query.siteId as string | undefined) 
        : ctx.siteId;
      const incidentList = await storage.getIncidents(siteId);
      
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
      const incident = await storage.getIncident(req.params.id);
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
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
      const incident = await storage.createIncident({
        ...req.body,
        reportedById: getUserId(req),
      });
      const site = await storage.getSite(incident.siteId);
      const child = await storage.getChild(incident.childId);
      await storage.createEventLog({
        organizationId: site?.organizationId,
        siteId: incident.siteId,
        userId: getUserId(req),
        eventType: "incident_created",
        entityType: "incident",
        entityId: incident.id,
        metadata: {
          description: `${incident.incidentType} incident reported for ${child?.firstName} ${child?.lastName}`,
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
      const incident = await storage.updateIncident(req.params.id, req.body);
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
      }
      await storage.createEventLog({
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
      const incident = await storage.closeIncident(req.params.id, getUserId(req));
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
      }
      res.json(incident);
    } catch (error) {
      console.error("Error closing incident:", error);
      res.status(500).json({ message: "Failed to close incident" });
    }
  });

  // Parent Notifications
  // Parent Notifications - Immutable workflow
  app.get("/api/incidents/:incidentId/notifications", isAuthenticated, async (req, res) => {
    try {
      const notifications = await storage.getParentNotifications(req.params.incidentId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.post("/api/incidents/:incidentId/notifications", isAuthenticated, async (req, res) => {
    try {
      const incident = await storage.getIncident(req.params.incidentId);
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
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
      const { signature, notes } = req.body;
      const notification = await storage.acknowledgeNotification(req.params.id, signature, notes);
      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }
      
      // Get incident for context
      const incident = await storage.getIncident(notification.incidentId);
      const site = incident ? await storage.getSite(incident.siteId) : null;
      
      await storage.createEventLog({
        organizationId: site?.organizationId,
        siteId: incident?.siteId,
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
      const incident = await storage.getIncident(req.params.incidentId);
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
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

  // Medications (scoped by user's site)
  app.get("/api/medications", isAuthenticated, async (req, res) => {
    try {
      const ctx = await getUserContext(req);
      const childId = req.query.childId as string | undefined;
      let medicationList = await storage.getMedications(childId);
      
      // Filter by site for non-corporate users
      if (!hasRole(ctx.role, ["corporate_admin", "corporate_viewer"]) && ctx.siteId) {
        const siteChildren = await storage.getChildren(ctx.siteId);
        const siteChildIds = new Set(siteChildren.map((c) => c.id));
        medicationList = medicationList.filter((m) => siteChildIds.has(m.childId));
      }
      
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
      const medication = await storage.getMedication(req.params.id);
      if (!medication) {
        return res.status(404).json({ message: "Medication not found" });
      }
      const logs = await storage.getMedicationLogs(medication.id);
      const child = await storage.getChild(medication.childId);
      res.json({ 
        ...medication, 
        logs,
        childName: child ? `${child.firstName} ${child.lastName}` : undefined,
      });
    } catch (error) {
      console.error("Error fetching medication:", error);
      res.status(500).json({ message: "Failed to fetch medication" });
    }
  });

  app.get("/api/medications/:id/logs", isAuthenticated, async (req, res) => {
    try {
      const logs = await storage.getMedicationLogs(req.params.id);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching medication logs:", error);
      res.status(500).json({ message: "Failed to fetch medication logs" });
    }
  });

  app.post("/api/medications", isAuthenticated, async (req, res) => {
    try {
      const medication = await storage.createMedication(req.body);
      res.status(201).json(medication);
    } catch (error) {
      console.error("Error creating medication:", error);
      res.status(500).json({ message: "Failed to create medication" });
    }
  });

  app.patch("/api/medications/:id", isAuthenticated, async (req, res) => {
    try {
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
      const medication = await storage.getMedication(req.params.id);
      if (!medication) {
        return res.status(404).json({ message: "Medication not found" });
      }
      const log = await storage.createMedicationLog({
        ...req.body,
        medicationId: req.params.id,
        childId: medication.childId,
        administeredById: getUserId(req),
        administeredAt: new Date(),
      });
      await storage.createEventLog({
        userId: getUserId(req),
        eventType: "medication_administered",
        entityType: "medication_log",
        entityId: log.id,
        metadata: { description: `${medication.name} administered` },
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
      const policy = await storage.getPolicy(req.params.id);
      if (!policy) {
        return res.status(404).json({ message: "Policy not found" });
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
      const policy = await storage.createPolicy({
        ...req.body,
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
      const ack = await storage.createPolicyAcknowledgment({
        policyId: req.params.id,
        userId: getUserId(req),
        signature: req.body.signature,
        ipAddress: req.ip,
      });
      await storage.createEventLog({
        userId: getUserId(req),
        eventType: "policy_acknowledged",
        entityType: "policy_acknowledgment",
        entityId: ack.id,
        metadata: { description: "Policy acknowledged" },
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
