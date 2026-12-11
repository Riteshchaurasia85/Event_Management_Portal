# EventFlow REST API Documentation

Base URL: `http://localhost:5000/api/v1`  
Interactive Swagger UI: `http://localhost:5000/api/docs`  
OpenAPI JSON Spec: `http://localhost:5000/api/docs.json`

## Standard Response Envelope
```json
{
  "success": true,
  "message": "Descriptive message",
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 }
}
```

## Endpoint Groups

### 1. Authentication (`/auth`)
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register organization + create isolated workspace |
| POST | `/auth/login` | Public | Organization login (returns access + refresh tokens) |
| POST | `/auth/admin/login` | Public | Super Admin login |
| POST | `/auth/refresh` | Cookie/Body | Rotate refresh & access tokens |
| POST | `/auth/logout` | Bearer | Revoke refresh session & clear cookies |
| GET | `/auth/me` | Bearer | Current user & organization profile |
| POST | `/auth/verify-email` | Public | Verify email with token |
| POST | `/auth/forgot-password` | Public | Trigger password reset token & email |
| POST | `/auth/reset-password` | Public | Reset password with token |

### 2. Organization Workspace (`/organizations`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/organizations/profile` | Org | Fetch organization profile |
| PATCH | `/organizations/profile` | Org | Update organization profile |
| GET | `/organizations/dashboard` | Org | KPI totals, trend chart, upcoming/past events, recent signups |
| GET | `/organizations/participants` | Org | Paginated participants across organization's events |
| PATCH | `/organizations/participants/:registrationId/cancel` | Org | Cancel registration & restore seat |

### 3. Events, Builders & Tickets (`/events`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/events` | Org | List owned events (search/status filter) |
| POST | `/events` | Org | Create event (auto-initializes default Landing Page + Form) |
| POST | `/events/upload-media` | Org | Upload banner/gallery image (Cloudinary or local fallback) |
| GET | `/events/:eventId` | Org | Get owned event details, tickets, page & form configs |
| PATCH | `/events/:eventId` | Org | Update owned event details |
| PATCH | `/events/:eventId/status` | Org | Publish, unpublish, cancel, or close/reopen registrations |
| DELETE | `/events/:eventId` | Org | Delete event & cascading configs |
| GET/PUT | `/events/:eventId/page` | Org | Get/Save Landing Page Builder config (template, theme, sections) |
| GET/PUT | `/events/:eventId/form` | Org | Get/Save Dynamic Registration Form fields & validation |
| GET/POST | `/events/:eventId/tickets` | Org | List/Create free ticket categories |
| PATCH/DELETE | `/events/:eventId/tickets/:ticketId` | Org | Update/Delete ticket category |
| GET | `/events/:eventId/participants` | Org | Search/filter/paginate event participants |
| GET | `/events/:eventId/participants/export` | Org | Export filtered participants as CSV |
| GET | `/events/:eventId/analytics` | Org | Event KPIs, category breakdown, registrations-over-time |

### 4. Public Event & Participant Registration (`/public`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/public/events` | Public | Browse published events from active organizations |
| GET | `/public/events/:slug` | Public/Owner | Fetch public landing page, form, and live ticket seat counts |
| POST | `/public/events/:slug/register` | Public | Validate form, reserve seat atomically, issue Registration ID + QR |
| POST | `/public/events/:slug/report` | Public | Report inappropriate public event |
| POST | `/public/attachments` | Public | Upload participant file field attachment |
| GET | `/public/tickets/:registrationCode` | Public | Retrieve digital QR ticket pass |

### 5. Super Admin (`/admin`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/admin/dashboard` | Super Admin | Platform totals & recent orgs/events |
| GET | `/admin/organizations` | Super Admin | List all organizations with event/registration counts |
| PATCH | `/admin/organizations/:organizationId/status` | Super Admin | Activate or suspend an organization |
| GET | `/admin/events` | Super Admin | List all platform events |
| PATCH | `/admin/events/:eventId/moderation` | Super Admin | Take down or restore an event |
| GET | `/admin/reports` | Super Admin | List event moderation reports |
| PATCH | `/admin/reports/:reportId` | Super Admin | Dismiss or take down reported event |
