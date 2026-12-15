# MarketPulse CRM — Multi-Tenant Architecture Design (Phase 19.8)

> [!NOTE]
> **Architecture Design Only:** Per Phase 19 scope, this document evaluates multi-tenancy for a future commercial SaaS version of MarketPulse CRM. **Multi-tenancy has not been implemented** in the current single-organization codebase.

---

## 1. Current Single-Tenant State

Currently, all 9 MongoDB collections (`users`, `companies`, `contacts`, `leads`, `tasks`, `campaigns`, `campaign_accounts`, `activities`, `notifications`) operate within a single shared workspace:
- `User.email` has a global unique index.
- `Contact` has a compound unique index on `{ company: 1, email: 1 }`.
- Authorization (`authenticate` + `authorize(...)`) checks user role (`Admin`, `Sales Manager`, `Marketing Manager`, `Sales Representative`) without an `organizationId` boundary (except `notifications`, which checks `recipient === req.user._id`).

---

## 2. Proposed Organization / Tenant Model

Introduce an `Organization` collection (`organizations`):

| Field | Type | Purpose |
|---|---|---|
| `_id` | `ObjectId` | Primary tenant identifier (`organizationId`) |
| `name` | `String` | Organization display name |
| `slug` | `String` | Unique URL-safe tenant identifier |
| `status` | `String` | `Active`, `Suspended`, `Trial` |
| `owner` | `ObjectId` | Primary `Admin` user reference |
| `planTier` | `String` | Link to Phase 19.9 subscription tier |
| `createdAt` / `updatedAt` | `Date` | Timestamps |

---

## 3. Tenant Isolation & Data Ownership

- **Shared-Database, Discriminator-Key Strategy (Recommended for Student/Early SaaS Budget):**
  - Add `organizationId: { type: ObjectId, ref: 'Organization', required: true, index: true }` to all 9 tenant-owned collections.
  - Embed `organizationId` in the signed JWT payload and attach `req.organizationId = req.user.organizationId` inside `authenticate()`.
- **Mandatory Query Scoping:**
  - Every `find`, `findOne`, `countDocuments`, `aggregate`, `updateOne`, and `deleteOne` must include `{ organizationId: req.organizationId }`.
  - Cross-tenant `ObjectId` lookups must return `404` or `403` to prevent Insecure Direct Object Reference (IDOR) attacks.

---

## 4. Authorization Boundaries

- `Admin` role must be scoped strictly to `req.organizationId` (an organization `Admin` must never list, edit, or delete users in another organization).
- Platform-wide super-admin operations (if any) must be separated from tenant `Admin`.
- `CampaignAccount` enrollments must verify that both `campaign.organizationId` and `company.organizationId` match `req.organizationId`.

---

## 5. Migration Risks & Mitigation Plan

| Risk | Impact | Mitigation |
|---|---|---|
| Backfilling existing 9 collections | Orphan records if `organizationId` is missing | Create a default `Organization`, backfill all 9 collections in a tested script on a staging DB copy first, then enforce `required: true`. |
| Global unique index conflicts | `User.email` or `Company` constraints blocking multi-org users | Evaluate whether `User.email` stays globally unique or becomes `{ organizationId: 1, email: 1 }`, and update indexes in a controlled maintenance window. |
| Missed query filter (IDOR) | Cross-tenant data leakage | Implement a Mongoose query helper/plugin and automated cross-tenant isolation tests before enabling multi-org signups. |
