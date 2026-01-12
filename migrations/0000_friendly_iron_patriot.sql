CREATE TYPE "public"."acknowledgment_status" AS ENUM('pending', 'sent', 'delivered', 'acknowledged');--> statement-breakpoint
CREATE TYPE "public"."delivery_method" AS ENUM('in_person', 'email', 'sms', 'phone');--> statement-breakpoint
CREATE TYPE "public"."event_type" AS ENUM('incident_created', 'incident_updated', 'parent_notified', 'parent_acknowledged', 'medication_administered', 'policy_created', 'policy_updated', 'policy_acknowledged', 'user_login', 'user_logout', 'child_enrolled', 'child_updated', 'guardian_added', 'evidence_added');--> statement-breakpoint
CREATE TYPE "public"."incident_severity" AS ENUM('minor', 'moderate', 'severe', 'critical');--> statement-breakpoint
CREATE TYPE "public"."incident_type" AS ENUM('injury', 'behavior', 'illness', 'near_miss', 'other');--> statement-breakpoint
CREATE TYPE "public"."medication_frequency" AS ENUM('as_needed', 'once_daily', 'twice_daily', 'three_times_daily', 'four_times_daily', 'with_meals');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('corporate_admin', 'corporate_viewer', 'site_owner', 'site_director', 'staff');--> statement-breakpoint
CREATE TYPE "public"."user_status" AS ENUM('active', 'inactive', 'pending', 'suspended');--> statement-breakpoint
CREATE TABLE "child_guardians" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"child_id" varchar NOT NULL,
	"guardian_id" varchar NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "children" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" varchar NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"date_of_birth" timestamp NOT NULL,
	"gender" text,
	"allergies" text[],
	"medical_notes" text,
	"emergency_contact" text,
	"emergency_phone" text,
	"photo_url" text,
	"enrollment_date" timestamp DEFAULT now(),
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "event_log" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar,
	"site_id" varchar,
	"user_id" varchar,
	"event_type" "event_type" NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" varchar NOT NULL,
	"metadata" jsonb,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "evidence" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"incident_id" varchar NOT NULL,
	"file_url" text NOT NULL,
	"file_name" text NOT NULL,
	"file_type" text NOT NULL,
	"file_size" integer,
	"description" text,
	"uploaded_by_id" varchar NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "guardians" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text,
	"phone" text,
	"relationship" text NOT NULL,
	"is_primary" boolean DEFAULT false,
	"can_pickup" boolean DEFAULT true,
	"address" text,
	"preferred_contact_method" "delivery_method" DEFAULT 'email',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "incidents" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" varchar NOT NULL,
	"child_id" varchar NOT NULL,
	"reported_by_id" varchar NOT NULL,
	"incident_type" "incident_type" NOT NULL,
	"severity" "incident_severity" NOT NULL,
	"occurred_at" timestamp NOT NULL,
	"location" text,
	"description" text NOT NULL,
	"actions_taken" text,
	"witness_names" text,
	"requires_parent_notification" boolean DEFAULT true,
	"internal_notes" text,
	"corrective_actions" text,
	"is_closed" boolean DEFAULT false,
	"closed_at" timestamp,
	"closed_by_id" varchar,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "medication_logs" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"medication_id" varchar NOT NULL,
	"child_id" varchar NOT NULL,
	"administered_by_id" varchar NOT NULL,
	"administered_at" timestamp NOT NULL,
	"dosage_given" text NOT NULL,
	"notes" text,
	"witness_id" varchar,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "medications" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"child_id" varchar NOT NULL,
	"name" text NOT NULL,
	"dosage" text NOT NULL,
	"frequency" "medication_frequency" NOT NULL,
	"instructions" text,
	"prescribed_by" text,
	"start_date" timestamp NOT NULL,
	"end_date" timestamp,
	"requires_refrigeration" boolean DEFAULT false,
	"parent_consent_date" timestamp,
	"parent_consent_signature" text,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"logo_url" text,
	"primary_state" text NOT NULL,
	"timezone" text DEFAULT 'America/New_York',
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "organizations_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "parent_notifications" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"incident_id" varchar NOT NULL,
	"guardian_id" varchar NOT NULL,
	"delivery_method" "delivery_method" NOT NULL,
	"message_snapshot" text NOT NULL,
	"sent_at" timestamp DEFAULT now(),
	"sent_by_id" varchar NOT NULL,
	"status" "acknowledgment_status" DEFAULT 'pending',
	"delivered_at" timestamp,
	"acknowledged_at" timestamp,
	"acknowledged_signature" text,
	"acknowledged_notes" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "policies" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"content" text NOT NULL,
	"version" integer DEFAULT 1,
	"effective_date" timestamp NOT NULL,
	"expiration_date" timestamp,
	"requires_acknowledgment" boolean DEFAULT true,
	"applicable_states" text[],
	"authority_level" text NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_by_id" varchar NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "policy_acknowledgments" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"policy_id" varchar NOT NULL,
	"user_id" varchar NOT NULL,
	"acknowledged_at" timestamp DEFAULT now(),
	"signature" text,
	"ip_address" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "site_users" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" varchar NOT NULL,
	"organization_id" varchar NOT NULL,
	"site_id" varchar,
	"email" text,
	"password_hash" text,
	"first_name" text,
	"last_name" text,
	"role" "user_role",
	"status" "user_status" DEFAULT 'active',
	"is_active" boolean DEFAULT true,
	"last_login_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sites" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"city" text,
	"state" text NOT NULL,
	"zip_code" text,
	"phone" text,
	"email" text,
	"license_number" text,
	"capacity" integer,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"sid" varchar PRIMARY KEY NOT NULL,
	"sess" jsonb NOT NULL,
	"expire" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar,
	"first_name" varchar,
	"last_name" varchar,
	"profile_image_url" varchar,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "child_guardians" ADD CONSTRAINT "child_guardians_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_guardians" ADD CONSTRAINT "child_guardians_guardian_id_guardians_id_fk" FOREIGN KEY ("guardian_id") REFERENCES "public"."guardians"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "children" ADD CONSTRAINT "children_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_log" ADD CONSTRAINT "event_log_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_log" ADD CONSTRAINT "event_log_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_incident_id_incidents_id_fk" FOREIGN KEY ("incident_id") REFERENCES "public"."incidents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medication_logs" ADD CONSTRAINT "medication_logs_medication_id_medications_id_fk" FOREIGN KEY ("medication_id") REFERENCES "public"."medications"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medication_logs" ADD CONSTRAINT "medication_logs_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medications" ADD CONSTRAINT "medications_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parent_notifications" ADD CONSTRAINT "parent_notifications_incident_id_incidents_id_fk" FOREIGN KEY ("incident_id") REFERENCES "public"."incidents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parent_notifications" ADD CONSTRAINT "parent_notifications_guardian_id_guardians_id_fk" FOREIGN KEY ("guardian_id") REFERENCES "public"."guardians"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "policies" ADD CONSTRAINT "policies_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "policy_acknowledgments" ADD CONSTRAINT "policy_acknowledgments_policy_id_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "public"."policies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_users" ADD CONSTRAINT "site_users_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_users" ADD CONSTRAINT "site_users_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sites" ADD CONSTRAINT "sites_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_child_guardians_child" ON "child_guardians" USING btree ("child_id");--> statement-breakpoint
CREATE INDEX "idx_child_guardians_guardian" ON "child_guardians" USING btree ("guardian_id");--> statement-breakpoint
CREATE INDEX "idx_children_site" ON "children" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "idx_event_log_org" ON "event_log" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "idx_event_log_site" ON "event_log" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "idx_event_log_entity" ON "event_log" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "idx_event_log_date" ON "event_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_evidence_incident" ON "evidence" USING btree ("incident_id");--> statement-breakpoint
CREATE INDEX "idx_incidents_site" ON "incidents" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "idx_incidents_child" ON "incidents" USING btree ("child_id");--> statement-breakpoint
CREATE INDEX "idx_incidents_date" ON "incidents" USING btree ("occurred_at");--> statement-breakpoint
CREATE INDEX "idx_medication_logs_medication" ON "medication_logs" USING btree ("medication_id");--> statement-breakpoint
CREATE INDEX "idx_medication_logs_child" ON "medication_logs" USING btree ("child_id");--> statement-breakpoint
CREATE INDEX "idx_medication_logs_date" ON "medication_logs" USING btree ("administered_at");--> statement-breakpoint
CREATE INDEX "idx_medications_child" ON "medications" USING btree ("child_id");--> statement-breakpoint
CREATE INDEX "idx_parent_notifications_incident" ON "parent_notifications" USING btree ("incident_id");--> statement-breakpoint
CREATE INDEX "idx_parent_notifications_guardian" ON "parent_notifications" USING btree ("guardian_id");--> statement-breakpoint
CREATE INDEX "idx_policies_org" ON "policies" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "idx_policies_category" ON "policies" USING btree ("category");--> statement-breakpoint
CREATE INDEX "idx_policy_acknowledgments_policy" ON "policy_acknowledgments" USING btree ("policy_id");--> statement-breakpoint
CREATE INDEX "idx_policy_acknowledgments_user" ON "policy_acknowledgments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_site_users_user" ON "site_users" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_site_users_org" ON "site_users" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "idx_site_users_site" ON "site_users" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "idx_site_users_email" ON "site_users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "idx_sites_organization" ON "sites" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "IDX_session_expire" ON "sessions" USING btree ("expire");