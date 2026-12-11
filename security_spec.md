# Security Specification — KLEF Buddy & Study Hub

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated owner (`request.auth.uid == userId`) with verified email (`request.auth.token.email_verified == true`), and `uid` must equal `userId`.
2. All student subcollections (`/subjects/{subjectId}`, `/timetable/{slotId}`, `/friends/{friendId}`, `/notifications/{notifId}`, `/bookmarks/{paperId}`) are bound by the Master Gate: parent `/users/{userId}` must exist, `request.auth.uid == userId`, and `ownerId == userId`.
3. `createdAt` is immutable after creation (`incoming().createdAt == existing().createdAt`) and timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
4. All document IDs (`userId`, `subjectId`, `slotId`, `friendId`, `notifId`, `paperId`, `questionId`, `materialId`, `reportId`, `jobId`, `logId`, `datasetId`, `adminUid`) must pass `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, `size() <= 128`).
5. **Admin Role Authority**: `isAdmin()` requires `request.auth != null && request.auth.token.email_verified == true && (request.auth.token.email == 'localbuildhelp@gmail.com' || exists(/databases/$(database)/documents/admins/$(request.auth.uid)))`. Client profile payloads cannot grant admin access.
6. **Public Study Hub Gate**: Students and visitors can only `get` or `list` `/pyqPapers` where `approvalStatus == 'approved' && publicationStatus == 'published'`, `/pyqQuestions` where `verificationStatus == 'verified' && publicationStatus == 'published'`, `/studyMaterials` where `publicationStatus == 'published'`, and `/campusDatasets` where `publicationStatus == 'published'`. Unpublished drafts, OCR processing states, upload jobs, and audit logs are strictly limited to `isAdmin()`.
7. **Report Creation**: Verified signed-in users can create `/pyqReports/{reportId}` only with `reporterUid == request.auth.uid`, `status == 'open'`, and `createdAt == request.time`. Only `isAdmin()` can update/resolve/delete reports.

## 2. Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1`
2. Authenticated user `u2` reading `/users/u1` (PII leak test)
3. Shadow update on `/users/u1` adding ghost key `{ isAdmin: true }`
4. Unverified email user creating `/users/u1` (`email_verified: false`)
5. Identity spoofing creating `/users/u1` with `{ uid: "u2" }`
6. Oversized ID `a`.repeat(200) at `/users/{id}/subjects/s1` (ID poisoning)
7. Spoofed `ownerId` in `/users/u1/bookmarks/p1` (`ownerId: "u2"`)
8. Non-admin reading draft PYQ paper at `/pyqPapers/p1` (`publicationStatus: "draft"`)
9. Non-admin creating or publishing `/pyqPapers/p1` (`approvalStatus: "approved", publicationStatus: "published"`)
10. Non-admin creating `/admins/u2` to escalate privileges
11. Non-admin reading `/auditLogs/log1` or `/uploadJobs/job1`
12. Student creating `/pyqReports/r1` with pre-resolved `status: "resolved"` or spoofed `reporterUid: "u2"`
