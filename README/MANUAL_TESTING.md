# Manual Testing Checklist — EventFlow

## Checklist Scope
Verify each user workflow across Desktop (`1440x900`), Tablet (`768x1024`), and Mobile (`390x844`) viewports.

| # | Module | Scenario | Expected Result |
|---|---|---|---|
| M1 | Auth | Register new organization | Account created, redirected to `/dashboard`, JWT stored |
| M2 | Auth | Login & Logout | Authenticated session works, Logout clears state & redirects to `/login` |
| M3 | Auth | Forgot Password & Reset | Request succeeds without enumeration; reset link updates password |
| M4 | Isolation | Access Org A event from Org B token | Backend returns 404/403; Org B dashboard shows only Org B data |
| M5 | Dashboard | View KPIs & Trend Chart | Metrics reflect real MongoDB counts |
| M6 | Events | 4-Step Event Creation Wizard | Draft saved with auto-generated Landing Page & Default Form |
| M7 | Events | Edit Event Details | Changes persist after page reload |
| M8 | Builder | Switch templates, edit colors/fonts, reorder sections via dnd-kit & arrows | Live preview updates immediately and persists on save |
| M9 | Form Builder | Add default & custom fields, set validation rules, reorder | Saved form renders dynamically on public page |
| M10 | Tickets | Create General & VIP free passes with quantities & dates | Remaining seats compute accurately |
| M11 | Publishing | Publish event -> open `/event/[slug]` without login | Published page renders custom theme & sections |
| M12 | Registration | Visitor registers, receives `REG-...` ID & 3D QR pass | Seat count decrements, duplicate email blocked |
| M13 | Email | Confirmation email integration | Sends via SMTP when configured; gracefully marks `pending_config` otherwise |
| M14 | Participants | Search, filter by ticket/date, inspect details, export CSV | Accurate filtered table and valid downloadable CSV |
| M15 | Destructive | Cancel event & Delete event confirmation modals | Confirmation dialog guards destructive actions |
| M16 | Admin | Admin login, suspend/activate org, review report, takedown event | Suspended org blocked; taken-down event removed from public view |
| M17 | Responsive | Test navigation, builders, tables, 3D ticket on mobile viewport | Clean layout without horizontal overflow |
