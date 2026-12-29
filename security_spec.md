# Franco Flow Security Specification

## Data Invariants
1. **Default-Deny**: Every path not explicitly matched is denied for both read and write.
2. **Admin Role Isolation**: Only verified `hbrar8852@gmail.com` or UIDs listed in `/admins/{uid}` satisfy `isAdmin()`. Auth email claims require `request.auth.token.email_verified == true`.
3. **No Self-Promotion**: New users creating `/users/{uid}` MUST set `membershipStatus == 'free'`, `batchName == ''`, and `adminNote == ''`. Students can only move themselves from `'free'` to `'pending'` atomically alongside an `/accessRequests/{uid}` document (`existsAfter`). Only admins can set `'paid'`.
4. **PII Protection**: `/users/{uid}` and `/accessRequests/{uid}` disallow blanket reads; only the owner (`uid`) or an admin can `get`, and only admins can `list`.
5. **Server-Enforced Paywall**: Full lesson content lives in `/lessonContents/{lessonId}` separate from catalog outlines in `/lessons/{lessonId}`. Non-admin `get` on paid lesson content succeeds ONLY when `users/{auth.uid}.membershipStatus == 'paid'`. Listing `/lessonContents` is admin-only.
6. **Relational Integrity**: Every `/lessons/{lessonId}` references an existing module (`existsAfter`), and every `/lessonContents/{lessonId}` references an existing lesson (`existsAfter`).
7. **Immutable Quiz History**: `/quizAttempts/{attemptId}` verifies `userId == request.auth.uid`, `score <= totalQuestions`, `createdAt == request.time`, and forbids client updates (`allow update: if false`).
8. **Payload Boundaries**: Every string and list has explicit size limits matching `firebase-blueprint.json`, and all document IDs pass `isValidId()`.

## Red Team "Dirty Dozen" Attack Matrix
1. Free user creates `/users/u1` with `{ membershipStatus: "paid" }` -> DENIED by create rule.
2. Free user updates `/users/u1` to `{ membershipStatus: "paid" }` -> DENIED by update action branch.
3. Free user updates `/users/u1` to `{ membershipStatus: "pending" }` without creating `/accessRequests/u1` -> DENIED by `existsAfter`.
4. Free user adds shadow field `{ isAdmin: true }` to `/users/u1` -> DENIED by `hasOnly`.
5. Unverified user (`email_verified: false`) spoofs `hbrar8852@gmail.com` -> DENIED by `isVerified()`.
6. Student `u1` reads `/users/u2` or lists `/users` -> DENIED by PII isolation.
7. Free user reads `/lessonContents/paid_lesson_1` -> DENIED by `isPaidUser()`.
8. Free user lists `/lessonContents` -> DENIED (`allow list: if isAdmin()`).
9. Student creates `/quizAttempts/a1` with `userId: "u2"` -> DENIED by identity check.
10. Student updates `/quizAttempts/a1` to raise `score` -> DENIED (`allow update: if false`).
11. Student creates `/lessons/l1` pointing to nonexistent module -> DENIED (`isAdmin()` + `existsAfter`).
12. Attacker injects 2KB invalid ID string in `/modules/{id}` -> DENIED by `isValidId()`.
