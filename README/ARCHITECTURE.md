# System Architecture Document

## 1. High-Level Architecture
EventFlow uses a clean decoupled monorepo architecture:

```
┌───────────────────────────┐        HTTPS / REST JSON        ┌─────────────────────────────┐
│   Next.js 15 App Router   │ ◄─────────────────────────────► │   Express.js TypeScript API │
│  React 19 + Tailwind CSS  │   Axios + JWT Bearer + Cookies  │  Mongoose ODM + Middleware  │
│  Zustand + Framer Motion  │                                 │  Zod + Multer + Swagger     │
└───────────────────────────┘                                 └──────────────┬──────────────┘
                                                                             │
                         ┌───────────────────────────┬───────────────────────┼───────────────────────┐
                         ▼                           ▼                       ▼                       ▼
                 ┌───────────────┐           ┌──────────────┐        ┌───────────────┐       ┌──────────────┐
                 │ MongoDB Atlas │           │  Cloudinary  │        │  Nodemailer   │       │    QRCode    │
                 │  (Mongoose)   │           │ Media Storage│        │  SMTP Mailer  │       │ Ticket Engine│
                 └───────────────┘           └──────────────┘        └───────────────┘       └──────────────┘
```

## 2. Multi-Tenant Data Isolation
- Every organization-scoped resource (`Event`, `EventPage`, `RegistrationForm`, `TicketCategory`, `Registration`, `Notification`) carries an indexed `organizationId` reference.
- All protected organization routes pass through:
  1. `authenticate`: Verifies JWT access token, loads user, ensures user is active (`isActive !== false`) and organization is active (unless super admin).
  2. `authorizeRoles('organization')`: Ensures role matches.
  3. Controller/Service layer scopes all queries strictly by `req.user.organizationId` (never trusting client-supplied `organizationId` in request body or params).
- Super Admin routes enforce `authorizeRoles('super_admin')` and cannot be accessed by organization tokens.

## 3. Authentication & Security Flow
- **Passwords**: Hashed with `bcryptjs` (salt rounds = 12). Never returned in API projections.
- **Tokens**: Short-lived JWT Access Token (`15m`) + Refresh Token (`7d`, stored as HTTP-only cookie and/or rotated refresh token hash in DB).
- **Security Middleware**:
  - `helmet()` for HTTP security headers (with cross-origin resource policy configured for assets).
  - `cors()` strictly whitelisting `CLIENT_URL` / `FRONTEND_URL`.
  - `express-rate-limit` on auth endpoints, public registration submissions, and general API traffic.
  - Custom NoSQL injection sanitizer (strips `$` and `.` keys from user input bodies/queries where appropriate without breaking dynamic form field values).
  - Multer file size (`5MB` max) and MIME-type allowlists (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`).

## 4. Concurrency-Safe Ticket Registration
To prevent overbooking when multiple participants register simultaneously:
1. Validate dynamic form payload against the event's `RegistrationForm` schema.
2. Perform an **atomic `findOneAndUpdate`** on `TicketCategory`:
   - Filter: `{ _id: categoryId, eventId, isActive: true, registrationStartDate: { $lte: now }, registrationEndDate: { $gte: now }, $expr: { $lt: ['$registeredCount', '$totalQuantity'] } }`
   - Update: `{ $inc: { registeredCount: 1 } }`
3. If `event.maxRegistrations > 0`, perform an **atomic `findOneAndUpdate`** on `Event`:
   - Filter: `{ _id: eventId, publicationStatus: 'published', registrationStatus: 'open', $expr: { $lt: ['$totalRegistrations', '$maxRegistrations'] } }`
   - Update: `{ $inc: { totalRegistrations: 1 } }`
   - If the event cap fails after category increment, immediately roll back `TicketCategory.registeredCount` via `$inc: -1`.
4. Insert `Registration` document (with unique index on `(eventId, normalizedEmail)` when duplicate prevention is enabled, rolling back counts if duplicate key error `11000` occurs).
This works reliably on both standalone MongoDB/in-memory MongoDB and MongoDB Atlas replica sets without requiring multi-document replica-set-only transaction setup during local dev.

## 5. Frontend Architecture
- **App Router Route Groups**:
  - `(auth)`: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`
  - `(organization)`: `/dashboard`, `/events`, `/events/new`, `/events/[id]`, `/events/[id]/builder`, `/events/[id]/form-builder`, `/events/[id]/tickets`, `/events/[id]/participants`, `/participants`, `/analytics`, `/settings`
  - `admin`: `/admin/login`, `/admin/dashboard`, `/admin/organizations`, `/admin/events`, `/admin/reports`
  - `event`: `/event/[slug]`, `/event/[slug]/ticket/[registrationId]`
- **Animations & 3D**:
  - Framer Motion for page transitions, staggered KPI entrances, modal springs, and interactive builder feedback.
  - Custom interactive 3D perspective/tilt ticket pass & 3D floating geometric hero stage (`ThreeCanvas` / CSS 3D layered card) that degrades gracefully with `prefers-reduced-motion`.
