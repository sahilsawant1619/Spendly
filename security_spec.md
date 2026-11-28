# Spendly Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Strict User Isolation**: Every document in `/users/{userId}`, `/users/{userId}/transactions/{transactionId}`, and `/users/{userId}/goals/{goalId}` is strictly owned by `userId`. No authenticated user can read, list, create, update, or delete another user's profile, transactions, or goals.
2. **Verified Identity**: Write and read operations require an authenticated Firebase user (`request.auth != null`) with a verified email (`request.auth.token.email_verified == true`) and matching UID (`request.auth.uid == userId`).
3. **Parent Integrity (Master Gate)**: Transactions and goals under `/users/{userId}` can only be created or modified if the parent `/users/{userId}` document exists.
4. **Immutable Ownership & Creation Time**: `uid` / `userId` and `createdAt` can never be changed after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Bounded Types & Strict Keys**: Every write validates exact allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), positive/non-negative numeric ranges, enum allowlists, and maximum string sizes.

## 2. Adversarial Payloads ("Dirty Dozen")

1. **Unauthenticated Read**: Unauthenticated client requests `GET /users/user123/transactions/tx1` -> `PERMISSION_DENIED`.
2. **Cross-User Transaction Read**: User A (`uid: alice`) requests `GET /users/bob/transactions/tx1` -> `PERMISSION_DENIED`.
3. **Cross-User User Enumeration**: Authenticated user attempts `LIST /users` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `CREATE /users/alice/transactions/tx1` -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Create**: User A (`alice`) creates `/users/alice/transactions/tx1` with `userId: "bob"` -> `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection**: User A creates `/users/alice/transactions/tx1` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Negative / Zero Transaction Amount**: User A creates transaction with `amount: -500` or `amount: 0` -> `PERMISSION_DENIED`.
8. **1MB Resource Exhaustion String**: User A creates transaction with 10,000-char `title` or oversized `transactionId` (`>128` chars) -> `PERMISSION_DENIED`.
9. **Client-Spoofed Timestamp**: User A creates transaction with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: User A updates transaction attempting to alter `createdAt` or `userId` -> `PERMISSION_DENIED`.
11. **Invalid Category / Payment Method Enum**: User A updates transaction with `category: "UnknownHack"` -> `PERMISSION_DENIED`.
12. **Cross-User Goal Contribution**: User A attempts `UPDATE /users/bob/goals/g1` to alter `currentAmount` -> `PERMISSION_DENIED`.
