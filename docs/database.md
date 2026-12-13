# MarketPulse Database Architecture (Phase 2)

## 1. Overview

MarketPulse uses **MongoDB** modeled with **Mongoose ODM** (`^8.10.1`). The database design normalizes core B2B entities into **9 collections** connected via `ObjectId` references (`ref`), eliminating data duplication while preserving fast query paths through targeted indexes.

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ COMPANIES : "owns"
    USERS ||--o{ CONTACTS : "creates"
    USERS ||--o{ LEADS : "assigned_to"
    USERS ||--o{ CAMPAIGNS : "creates"
    USERS ||--o{ TASKS : "assigned_to"
    USERS ||--o{ NOTIFICATIONS : "receives"

    COMPANIES ||--o{ CONTACTS : "employs"
    COMPANIES ||--o{ LEADS : "generates"
    COMPANIES ||--o{ ACTIVITIES : "performs"
    COMPANIES ||--o{ TASKS : "relates_to"
    COMPANIES ||--o{ CAMPAIGN_ACCOUNTS : "enrolled_in"
    COMPANIES ||--o{ NOTIFICATIONS : "referenced_by"

    CONTACTS ||--o{ LEADS : "primary_contact"
    CONTACTS ||--o{ ACTIVITIES : "optional_visitor"

    CAMPAIGNS ||--o{ CAMPAIGN_ACCOUNTS : "targets"
    CAMPAIGNS ||--o{ LEADS : "attributes"

    LEADS ||--o{ TASKS : "follow_up_for"
    LEADS ||--o{ NOTIFICATIONS : "referenced_by"
    TASKS ||--o{ NOTIFICATIONS : "referenced_by"
```

---

## 3. Collections & Field Definitions

### 1. `users` (`User`)
Stores platform team members across the 4 supported roles.

| Field | Type | Constraints / Rules | Purpose |
|---|---|---|---|
| `name` | `String` | Required, trim, 2–100 chars | Display name |
| `email` | `String` | Required, unique, lowercase, email regex | Login identifier |
| `password` | `String` | Required, min 6 chars, `select: false` | Password hash storage (hashing in Phase 3) |
| `role` | `String` | Enum: `Admin`, `Sales Manager`, `Sales Representative`, `Marketing Manager` | Role assignment |
| `status` | `String` | Enum: `Active`, `Inactive`, `Pending` | Account state |
| `department` | `String` | Default `'Revenue Team'` | Team grouping |
| `phone` | `String` | Optional | Contact phone |
| `location` | `String` | Optional | Office/region |
| `joinedAt` | `Date` | Default `Date.now` | Onboarding date |

**Indexes:** `email` (unique), `{ role: 1, status: 1 }`.

---

### 2. `companies` (`Company`)
Stores target B2B accounts, firmographics, and buying intent scores.

| Field | Type | Constraints / Rules | Purpose |
|---|---|---|---|
| `name` | `String` | Required, trim, max 150 chars | Company legal/brand name |
| `website` | `String` | Required, trim | Corporate website URL |
| `industry` | `String` | Required, enum matching frontend industries | Vertical classification |
| `location` | `String` | Required, trim | HQ city/country |
| `employeeCount` | `Number` | Required, min 1 | Headcount |
| `annualRevenue` | `Number` | Required, min 0 | Annual revenue (USD) |
| `companySize` | `String` | Enum: `Startup`, `Mid-Market`, `Enterprise` | Account tier |
| `accountStatus` | `String` | Enum: `Active`, `Target Account`, `Prospect`, `Inactive` | Account lifecycle status |
| `intentScore` | `Number` | 0–100, default `0` | Composite buying intent score |
| `intentTrend` | `String` | Default `'0%'` | 7-day intent change |
| `description` | `String` | Max 1000 chars | Account summary |
| `intentBreakdown` | `[Subdocument]` | `{ signal, score, maxScore, detail }` | Signal-level breakdown |
| `owner` | `ObjectId` | Ref `User` | Account owner |

**Indexes:** `name`, `{ industry: 1, accountStatus: 1 }`, `{ intentScore: -1 }`, `owner`.

---

### 3. `contacts` (`Contact`)
Stores stakeholders and buyers linked to a `Company`.

| Field | Type | Constraints / Rules | Purpose |
|---|---|---|---|
| `name` | `String` | Required, trim, max 120 chars | Contact full name |
| `email` | `String` | Required, lowercase, email regex | Work email |
| `phone` | `String` | Required, trim | Phone number |
| `designation` | `String` | Required, trim | Job title |
| `department` | `String` | Default `'Sales'` | Functional group |
| `company` | `ObjectId` | Required, ref `Company` | Parent account |
| `status` | `String` | Enum: `Active`, `Pending`, `Inactive` | Contact status |
| `lastContacted` | `Date` | Optional | Last outreach date |
| `createdBy` | `ObjectId` | Ref `User` | Creator |

**Indexes:** `{ company: 1, email: 1 }` (unique), `{ department: 1, status: 1 }`.

---

### 4. `leads` (`Lead`)
Tracks 7-stage sales pipeline opportunities tied to companies, contacts, and reps.

| Field | Type | Constraints / Rules | Purpose |
|---|---|---|---|
| `leadName` | `String` | Required, trim, max 160 chars | Opportunity title |
| `company` | `ObjectId` | Required, ref `Company` | Target account |
| `contact` | `ObjectId` | Required, ref `Contact` | Primary buyer contact |
| `email` | `String` | Required, lowercase, email regex | Contact email |
| `assignedRep` | `ObjectId` | Ref `User` | Assigned sales representative |
| `campaign` | `ObjectId` | Ref `Campaign` | Attributed campaign (optional) |
| `source` | `String` | Enum: `Website Demo`, `ABM Campaign`, `Webinar`, `Partner Referral`, `Content Download`, `LinkedIn Ads`, `Other` | Acquisition channel |
| `status` | `String` | Enum: `New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost` | Pipeline stage |
| `priority` | `String` | Enum: `High`, `Medium`, `Low` | Rep priority |
| `estimatedValue` | `Number` | Min 0, default `0` | Deal size (USD) |

**Indexes:** `{ status: 1, priority: 1 }`, `company`, `assignedRep`, `campaign`.

---

### 5. `activities` (`Activity`)
Stores website visitor events and intent-impacting touchpoints.

| Field | Type | Constraints / Rules | Purpose |
|---|---|---|---|
| `activityType` | `String` | Required, enum: `Pricing View`, `Demo Request`, `Page Visit`, `Whitepaper Download`, `Webinar Attendance`, `Email Click` | Event classification |
| `company` | `ObjectId` | Required, ref `Company` | Matched account |
| `contact` | `ObjectId` | Ref `Contact` (nullable for anonymous visitors) | Identified contact |
| `visitorName` | `String` | Required, trim | Display label |
| `visitedPage` | `String` | Required, trim | Page path |
| `timestamp` | `Date` | Required, default `Date.now` | Event time |
| `sessionDuration` | `String` | Default `'00m 00s'` | Time on site |
| `device` | `String` | Optional | Device/OS label |
| `location` | `String` | Optional | Geo location |
| `sessionId` | `String` | Required, trim | Session identifier |
| `intentImpact` | `String` | Enum: `High`, `Medium`, `Low` | Signal weight |

**Indexes:** `{ company: 1, timestamp: -1 }`, `{ activityType: 1, intentImpact: 1 }`, `sessionId`.

---

### 6. `campaigns` (`Campaign`)
Stores ABM and multi-channel marketing campaigns.

| Field | Type | Constraints / Rules | Purpose |
|---|---|---|---|
| `name` | `String` | Required, trim, max 160 chars | Campaign title |
| `type` | `String` | Required, enum: `Account-Based Marketing`, `Email Outreach`, `Webinar Series`, `LinkedIn Paid`, `Content Syndication` | Campaign channel |
| `description` | `String` | Max 1000 chars | Messaging overview |
| `targetIndustry` | `String` | Required, trim | Target vertical |
| `targetLocation` | `String` | Required, trim | Target region |
| `minIntentScore` | `Number` | 0–100, default `60` | Minimum intent threshold |
| `startDate` | `Date` | Required | Launch date |
| `endDate` | `Date` | Required, validated `>= startDate` | End date |
| `status` | `String` | Enum: `Active`, `Scheduled`, `Completed`, `Paused` | Campaign status |
| `targetedCompanies` | `Number` | Min 0 | Summary count |
| `targetedContacts` | `Number` | Min 0 | Summary count |
| `enquiries` | `Number` | Min 0 | Generated enquiries |
| `convertedLeads` | `Number` | Min 0 | Closed-won conversions |
| `budget` | `Number` | Min 0 | Campaign budget (USD) |
| `performanceSeries` | `[Subdocument]` | `{ week, enquiries, conversions }` | Weekly chart series |
| `createdBy` | `ObjectId` | Ref `User` | Campaign owner |

**Indexes:** `{ status: 1, type: 1 }`, `targetIndustry`.

---

### 7. `campaign_accounts` (`CampaignAccount`)
Many-to-many join collection linking `Campaign` and `Company` with account-specific engagement tracking.

| Field | Type | Constraints / Rules | Purpose |
|---|---|---|---|
| `campaign` | `ObjectId` | Required, ref `Campaign` | Enrolled campaign |
| `company` | `ObjectId` | Required, ref `Company` | Enrolled target company |
| `engagementStatus` | `String` | Enum: `Targeted`, `Engaged`, `Enquired`, `Converted`, `Opted Out` | Account funnel status |
| `intentScoreAtEnrollment` | `Number` | 0–100 | Baseline intent snapshot |
| `touchesCount` | `Number` | Min 0 | Recorded outreach touches |
| `enrolledAt` | `Date` | Default `Date.now` | Enrollment timestamp |
| `enrolledBy` | `ObjectId` | Ref `User` | Enrolling user |

**Indexes:** `{ campaign: 1, company: 1 }` (unique), `company`.

---

### 8. `tasks` (`Task`)
Stores follow-up action items assigned to sales or marketing users.

| Field | Type | Constraints / Rules | Purpose |
|---|---|---|---|
| `title` | `String` | Required, trim, max 200 chars | Action summary |
| `assignedUser` | `ObjectId` | Required, ref `User` | Task owner |
| `company` | `ObjectId` | Required, ref `Company` | Target account |
| `lead` | `ObjectId` | Ref `Lead` (optional) | Related opportunity |
| `dueDate` | `Date` | Required | Deadline |
| `priority` | `String` | Enum: `High`, `Medium`, `Low` | Urgency |
| `status` | `String` | Enum: `Pending`, `In Progress`, `Completed`, `Overdue` | Workflow state |
| `notes` | `String` | Max 1000 chars | Execution notes |

**Indexes:** `{ assignedUser: 1, status: 1 }`, `company`, `dueDate`.

---

### 9. `notifications` (`Notification`)
Stores user alerts for intent spikes, lead updates, overdue tasks, and campaign milestones.

| Field | Type | Constraints / Rules | Purpose |
|---|---|---|---|
| `recipient` | `ObjectId` | Required, ref `User` | Target user |
| `title` | `String` | Required, trim, max 160 chars | Alert heading |
| `description` | `String` | Required, trim, max 500 chars | Alert detail |
| `type` | `String` | Enum: `High Intent`, `Lead Update`, `Task Due`, `Campaign`, `System` | Alert category |
| `isRead` | `Boolean` | Default `false` | Read status |
| `relatedCompany` | `ObjectId` | Ref `Company` | Optional context link |
| `relatedLead` | `ObjectId` | Ref `Lead` | Optional context link |
| `relatedTask` | `ObjectId` | Ref `Task` | Optional context link |
| `relatedCampaign` | `ObjectId` | Ref `Campaign` | Optional context link |
| `timestamp` | `Date` | Default `Date.now` | Alert time |

**Indexes:** `{ recipient: 1, isRead: 1, timestamp: -1 }`, `type`.

---

## 4. Relationship Design Notes

1. **Avoided Duplicated Display Names:** Unlike Phase 1 static JSON (which included `companyName` alongside `companyId`), MongoDB documents store normalized `ObjectId` references (`company`, `contact`, `assignedRep`) and resolve display fields cleanly via Mongoose `.populate()` in Phase 3+ APIs.
2. **Dedicated `campaign_accounts` Join Collection:** Instead of storing an unbounded array of company IDs inside `Campaign`, `CampaignAccount` models the many-to-many relationship cleanly, prevents duplicate enrollments with a unique compound index `{ campaign: 1, company: 1 }`, and stores per-account status (`Targeted`, `Engaged`, `Enquired`, `Converted`).
3. **Embedded Subdocuments Where Bounded:** `Company.intentBreakdown` and `Campaign.performanceSeries` stay embedded because they are small, fixed-scope arrays always fetched together with their parent document.
