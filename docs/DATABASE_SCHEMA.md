# FitCore – Multi-Tenant Database Schema

## 1. Multi-Tenancy Strategy
FitCore uses **shared-database, shared-schema multi-tenancy** isolated by `gymId` on every gym-specific table:
- `Gym` is the tenant root entity.
- Every tenant-owned table (`GymStaff`, `GymMember`, `MembershipPlan`, `MemberSubscription`, `Attendance`, `Payment`, `Trainer`, `WorkoutPlan`) stores a non-null `gymId` foreign key referencing `Gym(id)` with an index on `gymId`.
- `Notification` has an optional `gymId` (null for platform-wide notifications, non-null for gym-scoped notifications).
- All backend queries in tenant-scoped modules must filter by `gymId` derived from the authenticated user's JWT/membership context—never from an unverified client payload.

---

## 2. Entities & Relationships

```text
User (1) ──< Gym (ownerId)
User (1) ──< GymStaff (userId) >── (1) Gym
User (1) ──< GymMember (userId) >── (1) Gym
User (1) ──< Notification (userId)

Gym (1) ──< MembershipPlan
Gym (1) ──< Trainer
GymMember (1) ──< MemberSubscription >── (1) MembershipPlan
GymMember (1) ──< Attendance
GymMember (1) ──< Payment >── (0..1) MemberSubscription
GymMember (1) ──< WorkoutPlan >── (0..1) Trainer
```

### Key Constraints & Data Integrity Rules
- **Unique Tenant Memberships:** `(gymId, userId)` is unique on both `GymStaff` and `GymMember`.
- **Unique Member Code per Gym:** `(gymId, memberCode)` is unique on `GymMember`.
- **Unique Plan Name per Gym:** `(gymId, name)` is unique on `MembershipPlan`.
- **Duplicate Check-In Prevention:** `(gymId, memberId, checkInDate)` is unique on `Attendance` (storing the UTC calendar date in `checkInDate` `@db.Date`).
- **Monetary Precision:** All currency amounts (`MembershipPlan.price`, `Payment.amount`, `Payment.refundedAmount`) use `Decimal(10, 2)`—never floating point.
- **Timestamps:** All timestamps are stored in UTC (`DateTime` / `timestamptz`).
- **Payment Reconciliation:** `Payment` includes `transactionRef`, `gatewayOrderId`, `gatewayPaymentId`, `refundedAmount`, `refundedAt`, and `receiptNumber` for future Razorpay reconciliation.

