# Database Design & MongoDB Schema Documentation

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : "has members"
    ORGANIZATION ||--o{ EVENT : "owns"
    EVENT ||--|| EVENT_PAGE : "has landing config"
    EVENT ||--|| REGISTRATION_FORM : "has form config"
    EVENT ||--o{ TICKET_CATEGORY : "offers"
    EVENT ||--o{ REGISTRATION : "receives"
    TICKET_CATEGORY ||--o{ REGISTRATION : "assigned to"
    EVENT ||--o{ EVENT_REPORT : "reported via"
    ORGANIZATION ||--o{ NOTIFICATION : "receives"
    USER ||--o{ AUDIT_LOG : "triggers"

    ORGANIZATION {
        ObjectId _id PK
        string name
        string slug UK
        string email UK
        string phone
        string description
        string logoUrl
        string status "active | suspended"
        datetime createdAt
    }

    USER {
        ObjectId _id PK
        ObjectId organizationId FK
        string name
        string email UK
        string passwordHash
        string role "organization | super_admin"
        boolean isEmailVerified
        string verificationTokenHash
        string resetTokenHash
        datetime resetTokenExpiresAt
        string refreshTokenHash
        boolean isActive
    }

    EVENT {
        ObjectId _id PK
        ObjectId organizationId FK
        string title
        string slug UK
        string description
        string category
        date eventDate
        string startTime
        string endTime
        string mode "online | offline | hybrid"
        object venue
        object organizer
        object media
        number maxRegistrations
        number totalRegistrations
        boolean allowMultipleRegistrationsPerEmail
        string publicationStatus "draft | published | unpublished | cancelled | taken_down"
        string registrationStatus "open | closed"
    }

    EVENT_PAGE {
        ObjectId _id PK
        ObjectId eventId FK
        ObjectId organizationId FK
        string templateId "modern-summit | tech-fest | minimal-workshop"
        object theme "primaryColor, accentColor, backgroundColor, fontFamily"
        array sections "ordered embedded section blocks"
    }

    REGISTRATION_FORM {
        ObjectId _id PK
        ObjectId eventId FK
        ObjectId organizationId FK
        array fields "ordered dynamic field definitions"
    }

    TICKET_CATEGORY {
        ObjectId _id PK
        ObjectId eventId FK
        ObjectId organizationId FK
        string name
        string description
        number totalQuantity
        number registeredCount
        datetime registrationStartDate
        datetime registrationEndDate
        boolean isActive
    }

    REGISTRATION {
        ObjectId _id PK
        string registrationCode UK
        ObjectId eventId FK
        ObjectId organizationId FK
        ObjectId ticketCategoryId FK
        string ticketCategoryName
        string participantName
        string participantEmail
        string participantPhone
        map answers "dynamic form key-value answers"
        string qrCodeDataUrl
        string status "confirmed | cancelled"
        string emailStatus "sent | pending_config | failed"
        datetime registeredAt
    }

    EVENT_REPORT {
        ObjectId _id PK
        ObjectId eventId FK
        ObjectId organizationId FK
        string reporterEmail
        string reason
        string details
        string status "pending | reviewed | dismissed | action_taken"
    }
```

## 2. Key Schema & Indexing Decisions
1. **Separate `users` and `organizations`**: Allows an organization to have a unique `organizationId` and clean profile metadata while supporting multiple roles (`organization` vs `super_admin`) through a unified auth system.
2. **Embedded `sections` in `eventPages` and `fields` in `registrationForms`**: Landing page sections and form fields are always loaded and saved as a cohesive ordered document per event, avoiding expensive joins and enabling atomic reorder persistence.
3. **Separate `ticketCategories` & `registrations` collections**: Ticket categories require atomic `$inc` concurrency checks, and `registrations` grow unboundedly per event, requiring dedicated pagination, text/regex search, and compound indexes:
   - `registrations`: `{ eventId: 1, registeredAt: -1 }`, `{ organizationId: 1, registeredAt: -1 }`, `{ eventId: 1, ticketCategoryId: 1 }`, `{ registrationCode: 1 }` (unique), and `{ eventId: 1, participantEmail: 1 }` (indexed for fast duplicate checks).
4. **`events` indexes**: `{ slug: 1 }` (unique), `{ organizationId: 1, createdAt: -1 }`, `{ publicationStatus: 1, eventDate: 1 }`.
