# MarketPulse CRM — Subscription & Billing Architecture (Phase 19.9)

> [!NOTE]
> **Architecture Design Only:** Per Phase 19 scope, this document evaluates subscription plans, billing, invoices, and usage limits for a future commercial SaaS version. **No payment provider has been integrated**, and this phase depends on **Phase 19.8 (Multi-Tenancy)** being implemented first.

---

## 1. Proposed Subscription Plans & Usage Limits

| Feature / Quota | Free / Academic Tier | Pro Tier | Enterprise Tier |
|---|---|---|---|
| **Active Users** | Up to 5 | Up to 25 | Custom / Unlimited |
| **CRM Companies / Leads** | Up to 500 | Up to 10,000 | Unlimited |
| **AI Requests / Day** | 20 (or fallback-only) | 500 | Custom quota |
| **Automated Cloud Backups** | Manual logical exports | Daily snapshots | Continuous / PITR |
| **RBAC & Audit Logs** | Standard 4 roles | Standard + Export | Custom + SSO |

---

## 2. Proposed Billing & Invoice Data Model

Once `Organization` (Phase 19.8) exists, add `Subscription` and `Invoice` collections:

- **`subscriptions`:** `organizationId` (unique ref), `provider` (e.g. Stripe/Razorpay), `providerCustomerId`, `providerSubscriptionId`, `planTier`, `status` (`trialing`, `active`, `past_due`, `canceled`), `currentPeriodEnd`.
- **`invoices`:** `organizationId`, `providerInvoiceId`, `amount`, `currency`, `status` (`paid`, `open`, `void`), `hostedInvoiceUrl`, `issuedAt`.
- **`usage_counters`:** `organizationId`, `periodKey` (`YYYY-MM`), `aiRequestsCount`, `activeUsersCount`, `companiesCount`.

---

## 3. Payment Processing & Security Considerations

- **Never Handle Raw Card Data:** Use provider-hosted Checkout and Customer Portal pages (e.g., Stripe Checkout) so MarketPulse CRM stays out of PCI-DSS cardholder scope.
- **Webhook Signature Verification:** Verify incoming webhook signatures on a raw-body Express route (`express.raw({ type: 'application/json' })`) before updating `Subscription.status`.
- **Idempotency:** Store processed `event.id` values to prevent duplicate webhook processing.
- **Server-Side Quota Enforcement:** Enforce plan limits in backend middleware/controllers (never rely on frontend UI hiding alone).
- **Graceful Downgrades:** When a subscription lapses or is canceled, restrict new record creation / AI calls rather than deleting customer CRM data.

---

## 4. Prerequisites Before Implementation

1. Complete **Phase 19.8** (`Organization` model + tenant isolation across all 9 collections).
2. Finalize legal **Privacy Policy** and **Terms of Service** (reviewed by legal counsel).
3. Register a business/merchant account with the chosen payment provider and configure webhook secrets in Render.
