# Firebase & Server Setup Guide — KLEF Study Hub

## 1. Environment Variables
Set `GEMINI_API_KEY` in your server environment (never prefix with `VITE_` so it stays strictly on the Express backend `/api/pyq/ocr`).

## 2. Admin Access Control (RBAC)
Admin access is enforced by `firestore.rules` and `storage.rules`:
- **Bootstrap Super Admin**: Sign in using Google with `localbuildhelp@gmail.com` (`email_verified == true`).
- **Additional Admins**: Create a document at `/admins/{uid}` in Firestore (authorized via a verified super admin or Firebase Console).

## 3. Firestore Rules (`firestore.rules`)
Firestore collections and gates:
- `pyqPapers`, `pyqQuestions`, `studyMaterials`, `campusDatasets`: Publicly readable only when published (`publicationStatus == 'published'` and approved/verified); writes restricted to verified admins.
- `uploadJobs`, `auditLogs`: Verified admin access only.
- `pyqReports`: Verified signed-in users can create reports (`reporterUid == request.auth.uid`); admins manage status.
- `users/{uid}` & `users/{uid}/bookmarks/{bookmarkId}`: Owner-scoped read/write with `ownerId` and `uid` immutability checks.

## 4. Firebase Storage Rules (`storage.rules`)
Deploy Storage rules using Firebase CLI when configuring Storage for the first time:
```bash
firebase deploy --only storage
```
Storage buckets handle:
- `/pyqs/{fileName}` — Admin upload (`<= 20 MB`, PDF/JPG/PNG), public read for published downloads.
- `/study-materials/{fileName}` — Admin upload (`<= 20 MB`), public read.
- `/user-docs/{uid}/{fileName}` — Owner upload/read (`<= 10 MB`).
