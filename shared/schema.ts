import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, jsonb, index, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Re-export auth models
export * from "./models/auth";

// ============================================
// ENUMS
// ============================================

export const userRoleEnum = pgEnum("user_role", [
  "corporate_admin",
  "corporate_viewer", 
  "site_owner",
  "site_director",
  "staff"
]);

export const incidentTypeEnum = pgEnum("incident_type", [
  "injury",
  "behavior",
  "illness",
  "near_miss",
  "other"
]);

export const incidentSeverityEnum = pgEnum("incident_severity", [
  "minor",
  "moderate",
  "severe",
  "critical"
]);

export const deliveryMethodEnum = pgEnum("delivery_method", [
  "in_person",
  "email",
  "sms",
  "phone"
]);

export const acknowledgmentStatusEnum = pgEnum("acknowledgment_status", [
  "pending",
  "sent",
  "delivered",
  "acknowledged"
]);

export const medicationFrequencyEnum = pgEnum("medication_frequency", [
  "as_needed",
  "once_daily",
  "twice_daily",
  "three_times_daily",
  "four_times_daily",
  "with_meals"
]);

export const eventTypeEnum = pgEnum("event_type", [
  "incident_created",
  "incident_updated",
  "parent_notified",
  "parent_acknowledged",
  "medication_administered",
  "policy_created",
  "policy_updated",
  "policy_acknowledged",
  "user_login",
  "user_logout",
  "child_enrolled",
  "child_updated",
  "guardian_added",
  "evidence_added",
  "user_created",
  "user_logged_in"
]);

// ============================================
// ORGANIZATIONS (Top-level tenant)
// ============================================

export const organizations = pgTable("organizations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logoUrl: text("logo_url"),
  primaryState: text("primary_state").notNull(),
  timezone: text("timezone").default("America/New_York"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertOrganizationSchema = createInsertSchema(organizations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Organization = typeof organizations.$inferSelect;
export type InsertOrganization = z.infer<typeof insertOrganizationSchema>;

// ============================================
// SITES (Childcare locations under organization)
// ============================================

export const sites = pgTable("sites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  name: text("name").notNull(),
  address: text("address"),
  city: text("city"),
  state: text("state").notNull(),
  zipCode: text("zip_code"),
  phone: text("phone"),
  email: text("email"),
  licenseNumber: text("license_number"),
  capacity: integer("capacity"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_sites_organization").on(table.organizationId),
]);

export const insertSiteSchema = createInsertSchema(sites).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Site = typeof sites.$inferSelect;
export type InsertSite = z.infer<typeof insertSiteSchema>;

// ============================================
// SITE USERS (Users with roles at sites)
// ============================================

export const userStatusEnum = pgEnum("user_status", ["active", "inactive", "pending", "suspended"]);

export const siteUsers = pgTable("site_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  siteId: varchar("site_id").references(() => sites.id),
  email: text("email"),
  passwordHash: text("password_hash"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  role: userRoleEnum("role"),
  status: userStatusEnum("status").default("active"),
  isActive: boolean("is_active").default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_site_users_user").on(table.userId),
  index("idx_site_users_org").on(table.organizationId),
  index("idx_site_users_site").on(table.siteId),
  index("idx_site_users_email").on(table.email),
]);

export const insertSiteUserSchema = createInsertSchema(siteUsers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type SiteUser = typeof siteUsers.$inferSelect;
export type InsertSiteUser = z.infer<typeof insertSiteUserSchema>;

// ============================================
// CHILDREN
// ============================================

export const children = pgTable("children", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  siteId: varchar("site_id").notNull().references(() => sites.id),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  dateOfBirth: timestamp("date_of_birth").notNull(),
  gender: text("gender"),
  allergies: text("allergies").array(),
  medicalNotes: text("medical_notes"),
  emergencyContact: text("emergency_contact"),
  emergencyPhone: text("emergency_phone"),
  photoUrl: text("photo_url"),
  enrollmentDate: timestamp("enrollment_date").defaultNow(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_children_site").on(table.siteId),
]);

export const insertChildSchema = createInsertSchema(children).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Child = typeof children.$inferSelect;
export type InsertChild = z.infer<typeof insertChildSchema>;

// ============================================
// GUARDIANS (Parents/Caregivers)
// ============================================

export const guardians = pgTable("guardians", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email"),
  phone: text("phone"),
  relationship: text("relationship").notNull(),
  isPrimary: boolean("is_primary").default(false),
  canPickup: boolean("can_pickup").default(true),
  address: text("address"),
  preferredContactMethod: deliveryMethodEnum("preferred_contact_method").default("email"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertGuardianSchema = createInsertSchema(guardians).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Guardian = typeof guardians.$inferSelect;
export type InsertGuardian = z.infer<typeof insertGuardianSchema>;

// ============================================
// CHILD-GUARDIAN RELATIONSHIP
// ============================================

export const childGuardians = pgTable("child_guardians", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  childId: varchar("child_id").notNull().references(() => children.id),
  guardianId: varchar("guardian_id").notNull().references(() => guardians.id),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_child_guardians_child").on(table.childId),
  index("idx_child_guardians_guardian").on(table.guardianId),
]);

export type ChildGuardian = typeof childGuardians.$inferSelect;

// ============================================
// INCIDENTS
// ============================================

export const incidents = pgTable("incidents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  siteId: varchar("site_id").notNull().references(() => sites.id),
  childId: varchar("child_id").notNull().references(() => children.id),
  reportedById: varchar("reported_by_id").notNull(),
  incidentType: incidentTypeEnum("incident_type").notNull(),
  severity: incidentSeverityEnum("severity").notNull(),
  occurredAt: timestamp("occurred_at").notNull(),
  location: text("location"),
  description: text("description").notNull(),
  actionsTaken: text("actions_taken"),
  witnessNames: text("witness_names"),
  requiresParentNotification: boolean("requires_parent_notification").default(true),
  internalNotes: text("internal_notes"),
  correctiveActions: text("corrective_actions"),
  isClosed: boolean("is_closed").default(false),
  closedAt: timestamp("closed_at"),
  closedById: varchar("closed_by_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_incidents_site").on(table.siteId),
  index("idx_incidents_child").on(table.childId),
  index("idx_incidents_date").on(table.occurredAt),
]);

export const insertIncidentSchema = createInsertSchema(incidents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  closedAt: true,
  closedById: true,
});

export type Incident = typeof incidents.$inferSelect;
export type InsertIncident = z.infer<typeof insertIncidentSchema>;

// ============================================
// PARENT NOTIFICATIONS (Immutable)
// ============================================

export const parentNotifications = pgTable("parent_notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  incidentId: varchar("incident_id").notNull().references(() => incidents.id),
  guardianId: varchar("guardian_id").notNull().references(() => guardians.id),
  deliveryMethod: deliveryMethodEnum("delivery_method").notNull(),
  messageSnapshot: text("message_snapshot").notNull(),
  sentAt: timestamp("sent_at").defaultNow(),
  sentById: varchar("sent_by_id").notNull(),
  status: acknowledgmentStatusEnum("status").default("pending"),
  deliveredAt: timestamp("delivered_at"),
  acknowledgedAt: timestamp("acknowledged_at"),
  acknowledgedSignature: text("acknowledged_signature"),
  acknowledgedNotes: text("acknowledged_notes"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_parent_notifications_incident").on(table.incidentId),
  index("idx_parent_notifications_guardian").on(table.guardianId),
]);

export const insertParentNotificationSchema = createInsertSchema(parentNotifications).omit({
  id: true,
  createdAt: true,
  deliveredAt: true,
  acknowledgedAt: true,
});

export type ParentNotification = typeof parentNotifications.$inferSelect;
export type InsertParentNotification = z.infer<typeof insertParentNotificationSchema>;

// ============================================
// MEDICATIONS
// ============================================

export const medications = pgTable("medications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  childId: varchar("child_id").notNull().references(() => children.id),
  name: text("name").notNull(),
  dosage: text("dosage").notNull(),
  frequency: medicationFrequencyEnum("frequency").notNull(),
  instructions: text("instructions"),
  prescribedBy: text("prescribed_by"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"),
  requiresRefrigeration: boolean("requires_refrigeration").default(false),
  parentConsentDate: timestamp("parent_consent_date"),
  parentConsentSignature: text("parent_consent_signature"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_medications_child").on(table.childId),
]);

export const insertMedicationSchema = createInsertSchema(medications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Medication = typeof medications.$inferSelect;
export type InsertMedication = z.infer<typeof insertMedicationSchema>;

// ============================================
// MEDICATION LOGS
// ============================================

export const medicationLogs = pgTable("medication_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  medicationId: varchar("medication_id").notNull().references(() => medications.id),
  childId: varchar("child_id").notNull().references(() => children.id),
  administeredById: varchar("administered_by_id").notNull(),
  administeredAt: timestamp("administered_at").notNull(),
  dosageGiven: text("dosage_given").notNull(),
  notes: text("notes"),
  witnessId: varchar("witness_id"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_medication_logs_medication").on(table.medicationId),
  index("idx_medication_logs_child").on(table.childId),
  index("idx_medication_logs_date").on(table.administeredAt),
]);

export const insertMedicationLogSchema = createInsertSchema(medicationLogs).omit({
  id: true,
  createdAt: true,
});

export type MedicationLog = typeof medicationLogs.$inferSelect;
export type InsertMedicationLog = z.infer<typeof insertMedicationLogSchema>;

// ============================================
// POLICIES & STANDARDS (Versioned)
// ============================================

export const policies = pgTable("policies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id),
  title: text("title").notNull(),
  category: text("category").notNull(),
  content: text("content").notNull(),
  version: integer("version").default(1),
  effectiveDate: timestamp("effective_date").notNull(),
  expirationDate: timestamp("expiration_date"),
  requiresAcknowledgment: boolean("requires_acknowledgment").default(true),
  applicableStates: text("applicable_states").array(),
  authorityLevel: text("authority_level").notNull(),
  isActive: boolean("is_active").default(true),
  createdById: varchar("created_by_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_policies_org").on(table.organizationId),
  index("idx_policies_category").on(table.category),
]);

export const insertPolicySchema = createInsertSchema(policies).omit({
  id: true,
  version: true,
  createdAt: true,
  updatedAt: true,
});

export type Policy = typeof policies.$inferSelect;
export type InsertPolicy = z.infer<typeof insertPolicySchema>;

// ============================================
// POLICY ACKNOWLEDGMENTS
// ============================================

export const policyAcknowledgments = pgTable("policy_acknowledgments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  policyId: varchar("policy_id").notNull().references(() => policies.id),
  userId: varchar("user_id").notNull(),
  acknowledgedAt: timestamp("acknowledged_at").defaultNow(),
  signature: text("signature"),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_policy_acknowledgments_policy").on(table.policyId),
  index("idx_policy_acknowledgments_user").on(table.userId),
]);

export const insertPolicyAcknowledgmentSchema = createInsertSchema(policyAcknowledgments).omit({
  id: true,
  createdAt: true,
  acknowledgedAt: true,
});

export type PolicyAcknowledgment = typeof policyAcknowledgments.$inferSelect;
export type InsertPolicyAcknowledgment = z.infer<typeof insertPolicyAcknowledgmentSchema>;

// ============================================
// EVIDENCE (Attachments for incidents)
// ============================================

export const evidence = pgTable("evidence", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  incidentId: varchar("incident_id").notNull().references(() => incidents.id),
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size"),
  description: text("description"),
  uploadedById: varchar("uploaded_by_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_evidence_incident").on(table.incidentId),
]);

export const insertEvidenceSchema = createInsertSchema(evidence).omit({
  id: true,
  createdAt: true,
});

export type Evidence = typeof evidence.$inferSelect;
export type InsertEvidence = z.infer<typeof insertEvidenceSchema>;

// ============================================
// EVENT LOG (Immutable audit trail)
// ============================================

export const eventLog = pgTable("event_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").references(() => organizations.id),
  siteId: varchar("site_id").references(() => sites.id),
  userId: varchar("user_id"),
  eventType: eventTypeEnum("event_type").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: varchar("entity_id").notNull(),
  metadata: jsonb("metadata"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_event_log_org").on(table.organizationId),
  index("idx_event_log_site").on(table.siteId),
  index("idx_event_log_entity").on(table.entityType, table.entityId),
  index("idx_event_log_date").on(table.createdAt),
]);

export const insertEventLogSchema = createInsertSchema(eventLog).omit({
  id: true,
  createdAt: true,
});

export type EventLog = typeof eventLog.$inferSelect;
export type InsertEventLog = z.infer<typeof insertEventLogSchema>;

// ============================================
// RELATIONS
// ============================================

export const organizationsRelations = relations(organizations, ({ many }) => ({
  sites: many(sites),
  siteUsers: many(siteUsers),
  policies: many(policies),
  eventLogs: many(eventLog),
}));

export const sitesRelations = relations(sites, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [sites.organizationId],
    references: [organizations.id],
  }),
  children: many(children),
  incidents: many(incidents),
  siteUsers: many(siteUsers),
}));

export const childrenRelations = relations(children, ({ one, many }) => ({
  site: one(sites, {
    fields: [children.siteId],
    references: [sites.id],
  }),
  childGuardians: many(childGuardians),
  incidents: many(incidents),
  medications: many(medications),
}));

export const guardiansRelations = relations(guardians, ({ many }) => ({
  childGuardians: many(childGuardians),
  parentNotifications: many(parentNotifications),
}));

export const incidentsRelations = relations(incidents, ({ one, many }) => ({
  site: one(sites, {
    fields: [incidents.siteId],
    references: [sites.id],
  }),
  child: one(children, {
    fields: [incidents.childId],
    references: [children.id],
  }),
  parentNotifications: many(parentNotifications),
  evidence: many(evidence),
}));

export const medicationsRelations = relations(medications, ({ one, many }) => ({
  child: one(children, {
    fields: [medications.childId],
    references: [children.id],
  }),
  logs: many(medicationLogs),
}));

export const policiesRelations = relations(policies, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [policies.organizationId],
    references: [organizations.id],
  }),
  acknowledgments: many(policyAcknowledgments),
}));
