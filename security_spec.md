# Firestore Security Specification (`officialdanamusic.online`)

## 1. Data Invariants
- `/members/{memberId}` PII is strictly isolated to `request.auth.uid == memberId` or verified `isAdmin()`.
- Standard signups may only create `/members/{uid}` with `role == 'member'` (or omitted) and `status == 'active'`; non-admins cannot create, remove, or escalate `role` or `status` on update.
- Admin status requires either verified owner email (`adereraadenike@gmail.com` with `email_verified == true`) or an existing `/admins/{request.auth.uid}` document created by an admin.
- Every `/conversations/{convId}/messages/{msgId}` access enforces parent ownership (`isConversationOwner(convId)`) or `isAdmin()`.
- Closed conversations (`status == 'closed'`) cannot be re-opened or updated by members.
- `/inquiries` and `/orders` enforce strict allowlisted schemas on creation (`status == 'new'` and `status == 'pending_review'`), and reads/updates are restricted to the owner or verified admins.
- `/audit_log` records are strictly append-only by admins (`update` and `delete` permanently denied).

## 2. Adversarial "Dirty Dozen" Payloads Blocked by Rules
1. Unauthenticated read/list on `/members` -> `PERMISSION_DENIED`.
2. Self-signup injecting `role: "super_admin"` on `/members/{uid}` -> `PERMISSION_DENIED`.
3. Self-update injecting `role: "super_admin"` when `role` was omitted -> `PERMISSION_DENIED`.
4. Unverified email spoofing `adereraadenike@gmail.com` (`email_verified == false`) reading `/admins` -> `PERMISSION_DENIED`.
5. Shadow ghost field `isVerified: true` on `/members/{uid}` or `/orders/{id}` -> `PERMISSION_DENIED`.
6. Oversized document ID (`> 128` chars or non-alphanumeric `/../`) -> `PERMISSION_DENIED`.
7. Cross-tenant conversation read or message injection by non-owner UID -> `PERMISSION_DENIED`.
8. Member posting message with `senderRole: "team"` -> `PERMISSION_DENIED`.
9. Member updating a closed conversation (`status == 'closed'`) -> `PERMISSION_DENIED`.
10. Order creation with pre-confirmed status (`status: "confirmed"`) or quantity `99` -> `PERMISSION_DENIED`.
11. Inquiry creation with `venueName` > 150 chars or shadow field `internalNotes` -> `PERMISSION_DENIED`.
12. Non-admin deleting or mutating `/audit_log/{id}` -> `PERMISSION_DENIED`.
