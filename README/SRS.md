# Software Requirement Specification (SRS)
## EventFlow — Multi-Organization Event Management & Registration Platform

### 1. Purpose & Scope
EventFlow is a multi-tenant web application enabling independent organizations to register, create and publish events, build no-code customizable event landing pages, configure dynamic participant registration forms, manage free ticket categories with capacity limits, and track registrations and analytics through dedicated dashboards. A separate Super Admin interface provides platform-wide governance.

All event registrations are **free of charge** (no payment gateways).

---

### 2. User Roles
1. **Organization Admin / Organizer (`organization`)**:
   - Registers an organization account, verifies email, logs in, and manages their own organization profile.
   - Creates, edits, previews, publishes, unpublishes, cancels, and deletes events owned exclusively by their organization.
   - Builds landing pages using templates, section editors, appearance controls, and drag-and-drop ordering.
   - Builds dynamic registration forms with default and custom fields and validation rules.
   - Manages free ticket categories, capacities, and registration windows.
   - Views participant lists, searches, filters, exports CSV, and monitors analytics.
2. **Public Visitor / Participant (Unauthenticated)**:
   - Visits `/event/[slug]` without creating an account.
   - Views published landing page sections and live ticket seat availability.
   - Selects an active ticket category, completes the dynamic registration form, and submits.
   - Receives a unique Registration ID, interactive QR digital ticket pass, and confirmation email.
   - Can report inappropriate public events.
3. **Platform Super Admin (`super_admin`)**:
   - Logs in via dedicated admin login (`/admin/login`).
   - Views platform-level metrics (total organizations, events, registrations, open reports).
   - Activates or deactivates organizations.
   - Reviews reported events and takes down (suspends/unpublishes) violating events.

---

### 3. Functional Requirements Summary
- **Module 1 (Auth & Multi-Tenancy)**: Bcrypt password hashing, JWT access + refresh tokens, email verification token flow, forgot/reset password flow, strict backend `organizationId` ownership checks on every query/mutation, role-based access control (`organization`, `super_admin`).
- **Module 2 (Organization Dashboard)**: Real-time MongoDB aggregations for total events, active events, total registrations, upcoming/past events, recent registrations, and registration trend charts.
- **Module 3 (Event Creation Wizard)**: Multi-step wizard (Basic Details, Location Online/Offline, Organizer Details, Media Banner + Gallery + Promo Video) with Draft saving and publish-readiness validation.
- **Module 4 (No-Code Landing Page Builder)**: Multiple templates (Modern Summit, Tech Fest, Minimal Workshop), 8 required sections (Hero, About, Schedule, Speakers/Guests, Sponsors, Venue Details, FAQs, Contact Info), add/remove/edit/toggle visibility, dnd-kit drag-and-drop + up/down reordering, color & font customization, live preview, dynamic public rendering from MongoDB.
- **Module 5 (Dynamic Form Builder)**: 11 default field presets + custom fields across 10 types (Short Text, Long Text, Email, Phone, Number, Dropdown, Radio, Checkbox, Date, File Upload), reorderable, configurable required/optional, labels, placeholders, options, min/max length, numeric min/max, validated on both frontend (Zod) and backend.
- **Module 6 (Ticket Categories & Capacity)**: Multiple free ticket categories per event, per-category quantity + event-level `maxRegistrations`, start/end dates, atomic MongoDB conditional updates (`$inc` with `$lt` capacity guard) to prevent overbooking under concurrency.
- **Module 7 (Publishing & Public URLs)**: Unique readable slugs (`/event/[slug]`), independent `publicationStatus` (`draft | published | unpublished | cancelled | taken_down`) and `registrationStatus` (`open | closed`), preview mode for owners.
- **Module 8 (Participant Registration & Tickets)**: End-to-end visitor submission, dynamic validation, atomic capacity reservation, unique Registration ID (`REG-XXXXXX`), QR code generation, downloadable ticket pass, Nodemailer confirmation email, duplicate registration rule enforcement.
- **Module 9 (Event Management Dashboard)**: Per-event KPIs, ticket breakdown, registrations-over-time chart, paginated/searchable/filterable participant table, CSV export, destructive action confirmation modals.
- **Module 10 (Platform Admin Panel)**: Separate admin auth, organization activation/deactivation, event takedown, report moderation, platform KPIs.
- **Module 11 (Animated SaaS UI/UX)**: Responsive desktop/tablet/mobile design, Framer Motion transitions, subtle 3D interactive elements (3D hero card / 3D interactive digital ticket pass), loading/empty/error states, accessible forms.

---

### 4. Business Rules & Documented Assumptions
1. **Duplicate Registration Prevention Rule**:
   - By default (`preventDuplicateEmailPerEvent = true` on each event), a participant cannot register more than once for the same event using the same email address (case-insensitive) unless their previous registration was cancelled. Organizers can toggle `allowMultipleRegistrationsPerEmail` in event settings if desired.
2. **Event-Level vs. Category-Level Capacity**:
   - An event has `maxRegistrations` (optional overall cap, or sum of categories) and each ticket category has `totalQuantity` and `registeredCount`. A registration succeeds only if both the category has remaining capacity (`registeredCount < totalQuantity`) AND the event's `totalRegistrations < maxRegistrations` (when `maxRegistrations > 0`), updated atomically.
3. **Registration Window**:
   - A ticket category is purchasable/claimable only when `now >= registrationStartDate` and `now <= registrationEndDate`, `event.publicationStatus === 'published'`, `event.registrationStatus === 'open'`, and `organization.status === 'active'`.
4. **Email & Cloudinary Graceful Fallback**:
   - When SMTP credentials are not configured, Nodemailer logs a clear "awaiting SMTP credentials" status (or uses Ethereal in test mode if enabled) without crashing registration, and reports `emailStatus: 'pending_config'` in the registration record and API response.
   - When Cloudinary credentials are not configured, Multer stores uploaded images safely under `backend/uploads` (development fallback) or returns a clear configuration warning in production.
5. **Email Verification**:
   - Newly registered organizations receive a verification token. In development/local testing without SMTP, verification tokens are persisted in MongoDB and logged safely only as non-secret verification status, and organizations can also request verification resend or verify via token link. Organizations can log in and test workflows immediately while showing a clear email verification banner if unverified (configurable `REQUIRE_EMAIL_VERIFICATION=false` by default for smooth local evaluation, settable to `true` in production).
