# VEXA Security Specification (Phase 0 — Payload-First TDD)

## 1. Data Invariants
1. A `/profiles/{userId}` document can only be read or created by the authenticated user whose `request.auth.uid == userId` (or a verified admin for reads/updates).
2. Client creation of `/profiles/{userId}` must strictly set `role == 'member'`, `freeTickets == 10`, `hearts == 15`, `puffs == 3`, `xp == 0`, `welcomeGrantClaimed == true`, and `isSubscriber == false`.
3. `uid`, `email`, `role`, `freeTickets`, `hearts`, `puffs`, `xp`, `welcomeGrantClaimed`, `isSubscriber`, and `createdAt` cannot be forged or elevated by a non-admin client during updates.
4. Profile updates are restricted to explicit allowlisted profile fields (`displayName`, `photoUrl`, `country`, `bio`, `dateOfBirth`, `isMinor`, `updatedAt`) with `updatedAt == request.time`.
5. No client may create, update, or delete `/admins/{userId}` documents.
6. All document IDs must match `^[a-zA-Z0-9_\-]+$` and stay within 128 characters.

## 2. Adversarial "Dirty Dozen" Payloads
1. **Self-Admin Escalation**: Create profile with `role: "admin"` -> DENIED.
2. **Welcome Ticket Inflation**: Create profile with `freeTickets: 9999` -> DENIED.
3. **Heart Inflation**: Create profile with `hearts: 5000` -> DENIED.
4. **Puff Inflation**: Create profile with `puffs: 500` -> DENIED.
5. **Cross-User Spoofing**: Create `/profiles/victimUid` as `attackerUid` -> DENIED.
6. **Shadow Field Injection**: Create profile containing extra field `isVerified: true` -> DENIED.
7. **Timestamp Forgery**: Create profile with client-supplied `createdAt: "2020-01-01"` instead of `request.time` -> DENIED.
8. **Role Update Escalation**: Update own profile with `role: "admin"` -> DENIED.
9. **Balance Tampering on Update**: Update own profile with `freeTickets: 100` -> DENIED.
10. **PII Cross-Read**: User B calls `get /profiles/userA` -> DENIED.
11. **Blanket List Scraping**: User calls `list /profiles` without being verified admin -> DENIED.
12. **Admin Doc Forgery**: User writes `/admins/{uid}` -> DENIED.
