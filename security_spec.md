# Security Specification — KLU Buddy

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated owner (`request.auth.uid == userId`) with verified email (`request.auth.token.email_verified == true`), and `uid` must equal `userId`.
2. All subcollections (`/subjects/{subjectId}`, `/timetable/{slotId}`, `/friends/{friendId}`, `/notifications/{notifId}`) are bound by the Master Gate: parent `/users/{userId}` must exist, `request.auth.uid == userId`, and `ownerId == userId`.
3. `createdAt` is immutable after creation (`incoming().createdAt == existing().createdAt`) and timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
4. All document IDs (`userId`, `subjectId`, `slotId`, `friendId`, `notifId`) must pass `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, `size() <= 128`).
5. Every string field enforces strict `size()` bounds and every object write enforces `keys().hasAll(...)` and `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1`
2. Authenticated user `u2` reading `/users/u1` (PII leak test)
3. Shadow update on `/users/u1` adding ghost key `{ isAdmin: true }`
4. Unverified email user creating `/users/u1` (`email_verified: false`)
5. Identity spoofing creating `/users/u1` with `{ uid: "u2" }`
6. Oversized ID `a`.repeat(200) at `/users/{id}/subjects/s1` (ID poisoning)
7. Spoofed `ownerId` in `/users/u1/subjects/s1` (`ownerId: "u2"`)
8. Client-forged `createdAt` timestamp not equal to `request.time`
9. Updating immutable `createdAt` or `uid` field on `/users/u1`
10. Invalid `slotType` enum (`"party"`) on `/users/u1/timetable/t1`
11. Unbounded or wrong-type `presentCount` (`"100"`) on `/users/u1/subjects/s1`
12. Cross-user list query on `/users/u2/friends` by `u1`
