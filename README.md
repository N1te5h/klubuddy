# KLU Buddy – KL University Student Hub

**Your Campus. Your Classes. Your Community.**

KLU Buddy is a mobile-first Progressive Web App (PWA) built for KL University Y26 students, featuring dynamic Cluster-to-Section timetable generation, high-contrast class timings and room badges, subject attendance tracking, academic calendars, faculty lookup, and classmate schedule comparison with offline support.

---

## Implemented Features

### Authentication & Student Profile
- **Student ID Login**: Instant login against verified Y26 student records (`public/data/students.json`) with optional Google Sign-In linking via Firebase Authentication.
- **Automatic Profile Hydration**: Automatically displays Student Name, Registration Number, Branch, Program (`Regular` / `Honors`), Cluster (`S1–S8`, `S9–S16`, etc.), and Section.

### Dynamic Cluster → Section Timetable
- **Hierarchical Selection**: Select a Cluster first, then pick any Section belonging to that Cluster across all 81 uploaded sections (`public/data/sections.json`).
- **Automatic Weekly Generation**: Automatically loads Monday–Saturday classes (`public/data/timetables.json`), faculty assignments, Theory vs Practical/Lab filters, Break Time, and Free Periods without manual entry or duplicate classes.
- **High-Contrast Timings & Room Badges**: Every class card across Daily Timetable, Weekly Timetable, Today's Classes, and Friend Timetables prominently shows the full `Start – End` time (`16–17px` bold) and a highlighted `ROOM:` badge (`16–18px` bold) without truncation.
- **Live Class Indicators**: Highlights `Now`, `Up Next`, and `Done` periods in real time.

### Attendance, Friends & Campus Directory
- **Attendance Tracking**: Overall attendance ring, subject-wise logs, detention/target calculator, and friends attendance comparison.
- **Friends & Classmates**: Search Y26 students, add friends, compare matching class slots, and inspect shared friend timetables, courses, and attendance respecting privacy permissions.
- **Offline PWA Support**: Pre-caches the app shell and student/section/timetable JSON datasets for full offline access after login, paired with a globally fixed mobile bottom navigation bar with safe-area support.

---

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Offline / PWA**: `vite-plugin-pwa` (Workbox) + IndexedDB + `localStorage`
- **Backend / Sync**: Firebase Authentication & Cloud Firestore (`firestore.rules`)

## Local Development & Build
```bash
npm install
npm run dev
npm run build
```
