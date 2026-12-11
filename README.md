# KLU Buddy (KLEF Study Hub) – KL University Student Portal

**Your Campus. Your Classes. Your Study Hub.**

KLU Buddy is a mobile-first Progressive Web App (PWA) and full-stack portal for KL University (KLEF) Y26 students, featuring the **KLEF Study Hub (PYQ Management & Study Materials)**, **Admin PYQ & Bulk Import Console** with server-side Gemini OCR, dynamic Cluster-to-Section timetables, high-contrast room & timing badges, attendance tracking, campus services, and offline PWA support.

---

## Key Modules

### 1. KLEF Study Hub (Student PYQ & Materials Portal)
- **Hierarchical PYQ Browser**: `KLEF → Academic Year → Program → Branch → Semester → Subject → Subject Code → Exam Type → Exam Year`
- **Search & Question Bank**: Search published question papers and verified extracted questions across sections, MCQ options, equations, and marks.
- **Integrated PDF.js & Image Viewer**: Zoom, page navigation, in-PDF text search, fullscreen reading, downloads, bookmarks, and issue reporting.
- **Unit Notes & Model Papers**: Downloadable subject notes, formula sheets, syllabus docs, and model papers.

### 2. Admin PYQ & Data Import Console (RBAC-Protected)
- **Single / Multi PDF, JPG/PNG, Drag-and-Drop & Bulk ZIP Upload**: SHA-256 duplicate file detection, progress bar, and Firebase Storage persistence.
- **Server-Side OCR & Question Extraction (`POST /api/pyq/ocr`)**: Extracts subject name/code, exam type/year, sections, marks, equations, and OCR confidence without inventing missing fields.
- **Verification & Publishing**: Review OCR metadata, edit questions, publish/unpublish/archive/delete papers, resolve student reports, and track audit logs.
- **CSV / XLSX Bulk Import Center**: Map columns, inspect validation previews, commit campus datasets (`subjects`, `fees`, `exams`, `seating`, `circulars`), or roll back import jobs.

### 3. Dynamic Cluster → Section Timetable & Student Hub
- **Automated Mon–Sat Timetable**: Select Cluster and Section dynamically to load courses, faculty, and timings with live `Now`, `Up Next`, and `Done` highlights.
- **High-Contrast Timings & Room Badges**: Every class card displays bold `16–18px` time ranges and high-contrast `ROOM:` badges without truncation.
- **Campus Services & Offline PWA**: Fees ledger hub, Assessment Hub (Admit Card / Exam Form / Report Card / Seating Plan + Official Exam Dates), Student Request Services, Classmates & Friends comparison, and Workbox offline caching.

---

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, PDF.js (`pdfjs-dist`), XLSX, JSZip
- **Backend**: Express (`server.ts`) + `@google/genai` server-side OCR proxy (`/api/pyq/ocr`)
- **Database, Auth & Storage**: Firebase Auth, Cloud Firestore (`firestore.rules`), Firebase Storage (`storage.rules`)

---

## Setup & Deployment

1. **Environment Variables** (see `.env.example`):
   - `GEMINI_API_KEY` (server-side Gemini OCR extraction in `/api/pyq/ocr`)
2. **Firebase Rules**:
   - Firestore rules are defined in `firestore.rules` and Storage rules in `storage.rules`. See `docs/FIREBASE_SETUP.md`.
3. **Run Locally / Production**:
```bash
npm install
npm run dev     # runs tsx server.ts on port 3000 with Vite middleware
npm run build   # builds client bundle into dist/
npm start       # runs node server.ts in production
```
