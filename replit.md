# ShieldOps-Children

## Overview
ShieldOps-Children is an enterprise, multi-tenant safety, compliance, and risk management platform for childcare franchise organizations. Built with React, TypeScript, Express, and PostgreSQL.

## Architecture
- **Multi-tenant**: Organization → Site → User hierarchy
- **Role-based access control**: Corporate Admin, Corporate Viewer, Site Owner, Site Director, Staff
- **PostgreSQL database** with Drizzle ORM
- **Immutable event log** for audit trail
- **Replit Auth** for authentication

## Core Domains
- Organizations (franchise groups)
- Sites (childcare locations)
- Users (with role-based permissions)
- Children (enrolled children)
- Guardians (parents/caregivers)
- Incidents (injury, behavior, illness, near-miss)
- Medications (authorizations and administration logs)
- Policies & Standards (versioned with acknowledgments)
- Parent Notifications (immutable snapshots with acknowledgment tracking)
- Event Log (audit trail)

## Key Features
- Incident reporting with severity levels and parent notification workflow
- Immutable parent acknowledgment system with exportable records
- Medication management with consent tracking
- Versioned policy system with staff acknowledgments
- Evidence timeline for incidents
- AI Assistant placeholder ("Shieldy") - guidance only, not legal/medical advice

## Tech Stack
- **Frontend**: React 18, TypeScript, TailwindCSS, shadcn/ui, wouter, TanStack Query
- **Backend**: Express.js, Node.js
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: Replit Auth (OpenID Connect)

## Project Structure
```
client/
  src/
    components/     # UI components including sidebar and Shieldy assistant
    hooks/          # Custom React hooks (use-auth, use-toast, etc.)
    lib/            # Utilities (queryClient)
    pages/          # Page components
server/
  db.ts            # Database connection
  routes.ts        # API endpoints
  storage.ts       # Data access layer
  replit_integrations/auth/  # Replit Auth setup
shared/
  schema.ts        # Drizzle schema definitions
  models/auth.ts   # Auth-related models
```

## API Endpoints
All endpoints require authentication (except /api/login, /api/logout, /api/callback)

- `GET /api/dashboard/stats` - Dashboard statistics
- `GET /api/dashboard/activity` - Recent activity feed
- `GET/POST /api/organizations` - Organization CRUD
- `GET/POST /api/sites` - Site CRUD
- `GET/POST /api/users` - User management
- `GET/POST /api/children` - Children CRUD
- `GET/POST /api/guardians` - Guardian CRUD
- `GET/POST /api/incidents` - Incident CRUD
- `POST /api/incidents/:id/notifications` - Send parent notification
- `POST /api/notifications/:id/acknowledge` - Record acknowledgment
- `GET/POST /api/medications` - Medication CRUD
- `POST /api/medications/:id/log` - Log medication administration
- `GET/POST /api/policies` - Policy CRUD
- `POST /api/policies/:id/acknowledge` - Acknowledge policy
- `GET /api/events` - Event log (audit trail)

## Running the Project
```bash
npm run dev       # Start development server
npm run db:push   # Push schema changes to database
```

## UX Philosophy
- Calm, non-overwhelming interface
- Progressive disclosure of information
- Designed for directors under stress
- Clear visual hierarchy with severity indicators

## Security & Multi-Tenant RBAC

### Authorization Model
All API endpoints enforce multi-tenant data isolation via route-level authorization:

1. **User Context**: `getUserContext(req)` retrieves the authenticated user's organizationId, siteId, and role
2. **Organization-Level Checks**: `verifyOrganizationAccess()` validates entity org matches user's org
3. **Site-Level Checks**: `verifySiteAccess()` validates org first, then site access for non-corporate roles
4. **Guardian Checks**: `verifyGuardianAccess()` validates guardian is linked to children within user's org/site

### Endpoint Authorization

**Organizations**
- All users can only see their own organization
- Organization creation is restricted (disabled for security)
- Updates require corporate_admin role AND matching org context

**Sites**
- Corporate users see all sites within their organization only
- Site-level users see only their assigned site
- Cross-organization queries are rejected with 403 Forbidden
- Site creation/updates force organizationId from caller's context

**Users**
- User creation forces organizationId from caller context
- Site assignment validated against caller's organization
- Site owners can only create users for their own site

**Children, Incidents, Medications**
- All list endpoints filter by organization's sites
- All detail/mutation endpoints use verifySiteAccess (includes org check)
- Creation endpoints validate siteId via verifySiteAccess
- Foreign keys (childId, siteId) validated before updates

**Guardians**
- Filtered by child linkages within user's org/site
- Guardian access validated via verifyGuardianAccess

**Parent Notifications**
- All endpoints validate incident access via verifySiteAccess

### Role Permissions
- **corporate_admin**: Full access within their organization; can create sites/users
- **corporate_viewer**: Read-only access within their organization
- **site_owner**: Full access to their assigned site; can create users for their site
- **site_director**: Full operational access to their site
- **staff**: Limited access to their site's data

### Defense-in-Depth Note
Route-level authorization provides functional multi-tenant isolation. For enhanced security in production:
- Consider adding organization filtering at the storage/database layer
- Implement rate limiting to prevent ID enumeration
- Add automated authorization tests for regression prevention

## Authority Hierarchy (Shieldy AI)
1. Corporate Policy (highest)
2. State Regulation
3. Best Practice (lowest)

Note: Shieldy never provides legal or medical advice - guidance only.
