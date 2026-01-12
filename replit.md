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

## Authority Hierarchy (Shieldy AI)
1. Corporate Policy (highest)
2. State Regulation
3. Best Practice (lowest)

Note: Shieldy never provides legal or medical advice - guidance only.
