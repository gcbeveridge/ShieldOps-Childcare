import { eq, and, desc, sql } from "drizzle-orm";
import { db } from "./db";
import {
  organizations,
  sites,
  siteUsers,
  children,
  guardians,
  childGuardians,
  incidents,
  parentNotifications,
  medications,
  medicationLogs,
  policies,
  policyAcknowledgments,
  evidence,
  eventLog,
  type Organization,
  type InsertOrganization,
  type Site,
  type InsertSite,
  type SiteUser,
  type InsertSiteUser,
  type Child,
  type InsertChild,
  type Guardian,
  type InsertGuardian,
  type Incident,
  type InsertIncident,
  type ParentNotification,
  type InsertParentNotification,
  type Medication,
  type InsertMedication,
  type MedicationLog,
  type InsertMedicationLog,
  type Policy,
  type InsertPolicy,
  type PolicyAcknowledgment,
  type InsertPolicyAcknowledgment,
  type Evidence,
  type InsertEvidence,
  type EventLog,
  type InsertEventLog,
} from "@shared/schema";

export interface IStorage {
  // Organizations
  getOrganizations(): Promise<Organization[]>;
  getOrganization(id: string): Promise<Organization | undefined>;
  createOrganization(org: InsertOrganization): Promise<Organization>;
  updateOrganization(id: string, org: Partial<InsertOrganization>): Promise<Organization | undefined>;

  // Sites
  getSites(organizationId?: string): Promise<Site[]>;
  getSite(id: string): Promise<Site | undefined>;
  createSite(site: InsertSite): Promise<Site>;
  updateSite(id: string, site: Partial<InsertSite>): Promise<Site | undefined>;

  // Site Users
  getSiteUsers(organizationId?: string, siteId?: string): Promise<SiteUser[]>;
  getSiteUser(id: string): Promise<SiteUser | undefined>;
  getSiteUserByUserId(userId: string): Promise<SiteUser | undefined>;
  getSiteUserByEmail(email: string): Promise<SiteUser | undefined>;
  createSiteUser(user: InsertSiteUser): Promise<SiteUser>;
  updateSiteUser(id: string, user: Partial<InsertSiteUser>): Promise<SiteUser | undefined>;

  // Children
  getChildren(siteId?: string): Promise<Child[]>;
  getChild(id: string): Promise<Child | undefined>;
  createChild(child: InsertChild): Promise<Child>;
  updateChild(id: string, child: Partial<InsertChild>): Promise<Child | undefined>;

  // Guardians
  getGuardians(): Promise<Guardian[]>;
  getGuardian(id: string): Promise<Guardian | undefined>;
  getGuardiansByChild(childId: string): Promise<Guardian[]>;
  getChildrenByGuardian(guardianId: string): Promise<Child[]>;
  createGuardian(guardian: InsertGuardian): Promise<Guardian>;
  updateGuardian(id: string, guardian: Partial<InsertGuardian>): Promise<Guardian | undefined>;
  linkChildGuardian(childId: string, guardianId: string): Promise<void>;

  // Incidents
  getIncidents(siteId?: string): Promise<Incident[]>;
  getIncident(id: string): Promise<Incident | undefined>;
  createIncident(incident: InsertIncident): Promise<Incident>;
  updateIncident(id: string, incident: Partial<InsertIncident>): Promise<Incident | undefined>;
  closeIncident(id: string, closedById: string): Promise<Incident | undefined>;

  // Parent Notifications
  getParentNotifications(incidentId: string): Promise<ParentNotification[]>;
  getParentNotificationById(id: string): Promise<ParentNotification | undefined>;
  createParentNotification(notification: InsertParentNotification): Promise<ParentNotification>;
  acknowledgeNotification(id: string, signature?: string, notes?: string): Promise<ParentNotification | undefined>;

  // Medications
  getMedications(childId?: string): Promise<Medication[]>;
  getMedication(id: string): Promise<Medication | undefined>;
  createMedication(medication: InsertMedication): Promise<Medication>;
  updateMedication(id: string, medication: Partial<InsertMedication>): Promise<Medication | undefined>;

  // Medication Logs
  getMedicationLogs(medicationId: string): Promise<MedicationLog[]>;
  createMedicationLog(log: InsertMedicationLog): Promise<MedicationLog>;

  // Policies
  getPolicies(organizationId?: string): Promise<Policy[]>;
  getPolicy(id: string): Promise<Policy | undefined>;
  createPolicy(policy: InsertPolicy): Promise<Policy>;
  updatePolicy(id: string, policy: Partial<InsertPolicy>): Promise<Policy | undefined>;

  // Policy Acknowledgments
  getPolicyAcknowledgments(policyId: string): Promise<PolicyAcknowledgment[]>;
  createPolicyAcknowledgment(ack: InsertPolicyAcknowledgment): Promise<PolicyAcknowledgment>;

  // Evidence
  getEvidence(incidentId: string): Promise<Evidence[]>;
  createEvidence(evidence: InsertEvidence): Promise<Evidence>;

  // Event Log
  getEventLogs(organizationId?: string, siteId?: string, limit?: number): Promise<EventLog[]>;
  createEventLog(event: InsertEventLog): Promise<EventLog>;

  // Dashboard
  getDashboardStats(siteId?: string): Promise<{
    totalChildren: number;
    activeIncidents: number;
    pendingAcknowledgments: number;
    medicationsToday: number;
    complianceRate: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // Organizations
  async getOrganizations(): Promise<Organization[]> {
    return db.select().from(organizations).orderBy(organizations.name);
  }

  async getOrganization(id: string): Promise<Organization | undefined> {
    const [org] = await db.select().from(organizations).where(eq(organizations.id, id));
    return org;
  }

  async createOrganization(org: InsertOrganization): Promise<Organization> {
    const [created] = await db.insert(organizations).values(org).returning();
    return created;
  }

  async updateOrganization(id: string, org: Partial<InsertOrganization>): Promise<Organization | undefined> {
    const [updated] = await db
      .update(organizations)
      .set({ ...org, updatedAt: new Date() })
      .where(eq(organizations.id, id))
      .returning();
    return updated;
  }

  // Sites
  async getSites(organizationId?: string): Promise<Site[]> {
    if (organizationId) {
      return db.select().from(sites).where(eq(sites.organizationId, organizationId)).orderBy(sites.name);
    }
    return db.select().from(sites).orderBy(sites.name);
  }

  async getSite(id: string): Promise<Site | undefined> {
    const [site] = await db.select().from(sites).where(eq(sites.id, id));
    return site;
  }

  async createSite(site: InsertSite): Promise<Site> {
    const [created] = await db.insert(sites).values(site).returning();
    return created;
  }

  async updateSite(id: string, site: Partial<InsertSite>): Promise<Site | undefined> {
    const [updated] = await db
      .update(sites)
      .set({ ...site, updatedAt: new Date() })
      .where(eq(sites.id, id))
      .returning();
    return updated;
  }

  // Site Users
  async getSiteUsers(organizationId?: string, siteId?: string): Promise<SiteUser[]> {
    let query = db.select().from(siteUsers);
    if (organizationId && siteId) {
      query = query.where(and(eq(siteUsers.organizationId, organizationId), eq(siteUsers.siteId, siteId))) as any;
    } else if (organizationId) {
      query = query.where(eq(siteUsers.organizationId, organizationId)) as any;
    } else if (siteId) {
      query = query.where(eq(siteUsers.siteId, siteId)) as any;
    }
    return query;
  }

  async getSiteUser(id: string): Promise<SiteUser | undefined> {
    const [user] = await db.select().from(siteUsers).where(eq(siteUsers.id, id));
    return user;
  }

  async getSiteUserByUserId(userId: string): Promise<SiteUser | undefined> {
    const [user] = await db.select().from(siteUsers).where(eq(siteUsers.userId, userId));
    return user;
  }

  async getSiteUserByEmail(email: string): Promise<SiteUser | undefined> {
    const [user] = await db.select().from(siteUsers).where(eq(siteUsers.email, email));
    return user;
  }

  async createSiteUser(user: InsertSiteUser): Promise<SiteUser> {
    const [created] = await db.insert(siteUsers).values(user).returning();
    return created;
  }

  async updateSiteUser(id: string, user: Partial<InsertSiteUser>): Promise<SiteUser | undefined> {
    const [updated] = await db
      .update(siteUsers)
      .set({ ...user, updatedAt: new Date() })
      .where(eq(siteUsers.id, id))
      .returning();
    return updated;
  }

  // Children
  async getChildren(siteId?: string): Promise<Child[]> {
    if (siteId) {
      return db.select().from(children).where(eq(children.siteId, siteId)).orderBy(children.lastName);
    }
    return db.select().from(children).orderBy(children.lastName);
  }

  async getChild(id: string): Promise<Child | undefined> {
    const [child] = await db.select().from(children).where(eq(children.id, id));
    return child;
  }

  async createChild(child: InsertChild): Promise<Child> {
    const [created] = await db.insert(children).values(child).returning();
    return created;
  }

  async updateChild(id: string, child: Partial<InsertChild>): Promise<Child | undefined> {
    const [updated] = await db
      .update(children)
      .set({ ...child, updatedAt: new Date() })
      .where(eq(children.id, id))
      .returning();
    return updated;
  }

  // Guardians
  async getGuardians(): Promise<Guardian[]> {
    return db.select().from(guardians).orderBy(guardians.lastName);
  }

  async getGuardian(id: string): Promise<Guardian | undefined> {
    const [guardian] = await db.select().from(guardians).where(eq(guardians.id, id));
    return guardian;
  }

  async getGuardiansByChild(childId: string): Promise<Guardian[]> {
    const links = await db.select().from(childGuardians).where(eq(childGuardians.childId, childId));
    if (links.length === 0) return [];
    const guardianIds = links.map((l) => l.guardianId);
    return db.select().from(guardians).where(sql`${guardians.id} = ANY(${guardianIds})`);
  }

  async getChildrenByGuardian(guardianId: string): Promise<Child[]> {
    const links = await db.select().from(childGuardians).where(eq(childGuardians.guardianId, guardianId));
    if (links.length === 0) return [];
    const childIds = links.map((l) => l.childId);
    return db.select().from(children).where(sql`${children.id} = ANY(${childIds})`);
  }

  async createGuardian(guardian: InsertGuardian): Promise<Guardian> {
    const [created] = await db.insert(guardians).values(guardian).returning();
    return created;
  }

  async updateGuardian(id: string, guardian: Partial<InsertGuardian>): Promise<Guardian | undefined> {
    const [updated] = await db
      .update(guardians)
      .set({ ...guardian, updatedAt: new Date() })
      .where(eq(guardians.id, id))
      .returning();
    return updated;
  }

  async linkChildGuardian(childId: string, guardianId: string): Promise<void> {
    await db.insert(childGuardians).values({ childId, guardianId });
  }

  // Incidents
  async getIncidents(siteId?: string): Promise<Incident[]> {
    if (siteId) {
      return db.select().from(incidents).where(eq(incidents.siteId, siteId)).orderBy(desc(incidents.occurredAt));
    }
    return db.select().from(incidents).orderBy(desc(incidents.occurredAt));
  }

  async getIncident(id: string): Promise<Incident | undefined> {
    const [incident] = await db.select().from(incidents).where(eq(incidents.id, id));
    return incident;
  }

  async createIncident(incident: InsertIncident): Promise<Incident> {
    const [created] = await db.insert(incidents).values(incident).returning();
    return created;
  }

  async updateIncident(id: string, incident: Partial<InsertIncident>): Promise<Incident | undefined> {
    const [updated] = await db
      .update(incidents)
      .set({ ...incident, updatedAt: new Date() })
      .where(eq(incidents.id, id))
      .returning();
    return updated;
  }

  async closeIncident(id: string, closedById: string): Promise<Incident | undefined> {
    const [updated] = await db
      .update(incidents)
      .set({ isClosed: true, closedAt: new Date(), closedById, updatedAt: new Date() })
      .where(eq(incidents.id, id))
      .returning();
    return updated;
  }

  // Parent Notifications
  async getParentNotifications(incidentId: string): Promise<ParentNotification[]> {
    return db.select().from(parentNotifications).where(eq(parentNotifications.incidentId, incidentId));
  }

  async getParentNotificationById(id: string): Promise<ParentNotification | undefined> {
    const [notification] = await db.select().from(parentNotifications).where(eq(parentNotifications.id, id));
    return notification;
  }

  async createParentNotification(notification: InsertParentNotification): Promise<ParentNotification> {
    const [created] = await db.insert(parentNotifications).values(notification).returning();
    return created;
  }

  async acknowledgeNotification(id: string, signature?: string, notes?: string): Promise<ParentNotification | undefined> {
    const [updated] = await db
      .update(parentNotifications)
      .set({
        status: "acknowledged",
        acknowledgedAt: new Date(),
        acknowledgedSignature: signature,
        acknowledgedNotes: notes,
      })
      .where(eq(parentNotifications.id, id))
      .returning();
    return updated;
  }

  // Medications
  async getMedications(childId?: string): Promise<Medication[]> {
    if (childId) {
      return db.select().from(medications).where(eq(medications.childId, childId)).orderBy(medications.name);
    }
    return db.select().from(medications).orderBy(medications.name);
  }

  async getMedication(id: string): Promise<Medication | undefined> {
    const [medication] = await db.select().from(medications).where(eq(medications.id, id));
    return medication;
  }

  async createMedication(medication: InsertMedication): Promise<Medication> {
    const [created] = await db.insert(medications).values(medication).returning();
    return created;
  }

  async updateMedication(id: string, medication: Partial<InsertMedication>): Promise<Medication | undefined> {
    const [updated] = await db
      .update(medications)
      .set({ ...medication, updatedAt: new Date() })
      .where(eq(medications.id, id))
      .returning();
    return updated;
  }

  // Medication Logs
  async getMedicationLogs(medicationId: string): Promise<MedicationLog[]> {
    return db.select().from(medicationLogs).where(eq(medicationLogs.medicationId, medicationId)).orderBy(desc(medicationLogs.administeredAt));
  }

  async createMedicationLog(log: InsertMedicationLog): Promise<MedicationLog> {
    const [created] = await db.insert(medicationLogs).values(log).returning();
    return created;
  }

  // Policies
  async getPolicies(organizationId?: string): Promise<Policy[]> {
    if (organizationId) {
      return db.select().from(policies).where(eq(policies.organizationId, organizationId)).orderBy(policies.title);
    }
    return db.select().from(policies).orderBy(policies.title);
  }

  async getPolicy(id: string): Promise<Policy | undefined> {
    const [policy] = await db.select().from(policies).where(eq(policies.id, id));
    return policy;
  }

  async createPolicy(policy: InsertPolicy): Promise<Policy> {
    const [created] = await db.insert(policies).values(policy).returning();
    return created;
  }

  async updatePolicy(id: string, policy: Partial<InsertPolicy>): Promise<Policy | undefined> {
    const existingPolicy = await this.getPolicy(id);
    if (!existingPolicy) return undefined;
    
    const [updated] = await db
      .update(policies)
      .set({ ...policy, version: (existingPolicy.version ?? 1) + 1, updatedAt: new Date() })
      .where(eq(policies.id, id))
      .returning();
    return updated;
  }

  // Policy Acknowledgments
  async getPolicyAcknowledgments(policyId: string): Promise<PolicyAcknowledgment[]> {
    return db.select().from(policyAcknowledgments).where(eq(policyAcknowledgments.policyId, policyId));
  }

  async createPolicyAcknowledgment(ack: InsertPolicyAcknowledgment): Promise<PolicyAcknowledgment> {
    const [created] = await db.insert(policyAcknowledgments).values(ack).returning();
    return created;
  }

  // Evidence
  async getEvidence(incidentId: string): Promise<Evidence[]> {
    return db.select().from(evidence).where(eq(evidence.incidentId, incidentId));
  }

  async createEvidence(ev: InsertEvidence): Promise<Evidence> {
    const [created] = await db.insert(evidence).values(ev).returning();
    return created;
  }

  // Event Log
  async getEventLogs(organizationId?: string, siteId?: string, limit: number = 50): Promise<EventLog[]> {
    let query = db.select().from(eventLog);
    if (organizationId && siteId) {
      query = query.where(and(eq(eventLog.organizationId, organizationId), eq(eventLog.siteId, siteId))) as any;
    } else if (organizationId) {
      query = query.where(eq(eventLog.organizationId, organizationId)) as any;
    } else if (siteId) {
      query = query.where(eq(eventLog.siteId, siteId)) as any;
    }
    return query.orderBy(desc(eventLog.createdAt)).limit(limit);
  }

  async createEventLog(event: InsertEventLog): Promise<EventLog> {
    const [created] = await db.insert(eventLog).values(event).returning();
    return created;
  }

  // Dashboard Stats
  async getDashboardStats(siteId?: string): Promise<{
    totalChildren: number;
    activeIncidents: number;
    pendingAcknowledgments: number;
    medicationsToday: number;
    complianceRate: number;
  }> {
    const childrenList = siteId
      ? await db.select().from(children).where(and(eq(children.siteId, siteId), eq(children.isActive, true)))
      : await db.select().from(children).where(eq(children.isActive, true));

    const incidentsList = siteId
      ? await db.select().from(incidents).where(and(eq(incidents.siteId, siteId), eq(incidents.isClosed, false)))
      : await db.select().from(incidents).where(eq(incidents.isClosed, false));

    const pendingNotifications = await db
      .select()
      .from(parentNotifications)
      .where(eq(parentNotifications.status, "pending"));

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const medicationLogsToday = await db
      .select()
      .from(medicationLogs)
      .where(sql`${medicationLogs.administeredAt} >= ${today}`);

    return {
      totalChildren: childrenList.length,
      activeIncidents: incidentsList.length,
      pendingAcknowledgments: pendingNotifications.length,
      medicationsToday: medicationLogsToday.length,
      complianceRate: 95,
    };
  }
}

export const storage = new DatabaseStorage();
