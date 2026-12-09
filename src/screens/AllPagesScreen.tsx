import { ChevronRight } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import type { ScreenName } from '../types/klu';

interface AllPagesScreenProps {
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
}

const PAGE_GROUPS: {
  group: string;
  items: { id: ScreenName; title: string; desc: string }[];
}[] = [
  {
    group: 'Entry & Authentication (4)',
    items: [
      { id: 'splash', title: '1. App Launch Splash', desc: 'KLU Buddy brand launch screen' },
      { id: 'onboarding', title: '2. Campus Onboarding', desc: '3-step KLU Student Hub intro' },
      { id: 'login', title: '3. Student ID Login', desc: 'Registration Number & Google Sign-In' },
      { id: 'token-verify', title: '4. Token & ID Verification', desc: 'Verify any of 5,207 Y26 registration tokens' },
    ],
  },
  {
    group: 'Dashboard & Profile (6)',
    items: [
      { id: 'home', title: '5. Student Home Dashboard', desc: 'Profile summary, attendance, classes & alerts' },
      { id: 'profile', title: '6. Profile & Settings Hub', desc: 'Account controls & quick settings' },
      { id: 'my-details', title: '7. My Official Student Details', desc: 'Reg.No., Branch, Program, Token & Section' },
      { id: 'section-picker', title: '8. Section & Hostel/Day Selection', desc: 'Choose eligible Y26 Trimester-02 section' },
      { id: 'privacy-permissions', title: '9. Classmate Privacy Permissions', desc: 'Control what classmates can view' },
      { id: 'all-pages', title: '10. All 36 Pages Directory', desc: 'Full connected app sitemap' },
    ],
  },
  {
    group: 'Courses, Registration & Materials (7)',
    items: [
      { id: 'subjects', title: '11. My Enrolled Courses', desc: 'Branch & section matched subjects' },
      { id: 'subject-detail', title: '12. Subject Detail View', desc: 'Course code, faculty & attendance log' },
      { id: 'course-materials', title: '13. Course Materials', desc: 'Lecture slides & files status' },
      { id: 'syllabus-view', title: '14. Syllabus & Credits Overview', desc: 'Course code structure & syllabus status' },
      { id: 'reg-option-forms', title: '15. Registration Option Forms', desc: 'Explore all 81 sections across 9 PDFs' },
      { id: 'foreign-languages', title: '16. Foreign Language Proficiency', desc: 'German, Korean & Japanese faculty allocations' },
      { id: 'branch-curriculum', title: '17. Branch & Program Stats', desc: '5,207 student distribution & tracks' },
    ],
  },
  {
    group: 'Faculty Directory (3)',
    items: [
      { id: 'faculty-directory', title: '18. KL Faculty Directory', desc: 'Search faculty by name, ID or course' },
      { id: 'faculty-detail', title: '19. Faculty Profile & Sections', desc: 'Courses & sections taught by instructor' },
      { id: 'department-faculty', title: '20. Course-wise Faculty Matrix', desc: 'Compare instructors per subject' },
    ],
  },
  {
    group: 'Timetable & Schedule (4)',
    items: [
      { id: 'timetable', title: '21. Daily Timetable', desc: 'Day schedule & personal slot tracker' },
      { id: 'timetable-week', title: '22. Weekly Timetable Grid', desc: 'Mon–Sat weekly overview' },
      { id: 'section-timetable', title: '23. Section Schedule Lookup', desc: 'Inspect section courses & timings status' },
      { id: 'free-slots', title: '24. Free Period & Break Checker', desc: 'Available break intervals status' },
    ],
  },
  {
    group: 'Attendance & Detention Eligibility (4)',
    items: [
      { id: 'attendance', title: '25. Overall Attendance', desc: 'Attendance ring & classmate comparison' },
      { id: 'attendance-subjects', title: '26. Subject-wise Attendance', desc: 'Per-course attendance breakdown' },
      { id: 'attendance-weekly', title: '27. Weekly Attendance Trend', desc: 'Week-by-week log status' },
      { id: 'attendance-calculator', title: '28. Eligibility & Detention Tool', desc: 'Calendar detention dates & target planner' },
    ],
  },
  {
    group: 'Academic Calendar & Alerts (5)',
    items: [
      { id: 'academic-calendar', title: '29. Master Academic Calendar', desc: '2026–27 Trimester overview & signatories' },
      { id: 'term-schedule', title: '30. Trimester Schedule Detail', desc: 'T1, T2, T3 & Summer Term events' },
      { id: 'exam-schedule', title: '31. Exam & Detention Schedule', desc: 'Mid, Lab, SEM-End & fee deadlines' },
      { id: 'holidays-calendar', title: '32. Break Weeks & Holidays', desc: 'Non-instruction break weeks from PDF' },
      { id: 'notifications', title: '33. Notifications & Circulars', desc: 'Calendar-derived academic alerts' },
    ],
  },
  {
    group: 'Classmates & Support (3)',
    items: [
      { id: 'friends', title: '34. Classmates & Batchmates', desc: 'Search 5,207 batchmates & manage list' },
      { id: 'classmate-profile', title: '35. Classmate Profile View', desc: 'Permission-gated profile, section & attendance' },
      { id: 'help-support', title: '36. App Settings & Data Sources', desc: 'ERP sync, data audit & support' },
    ],
  },
];

export function AllPagesScreen({ onNavigate, onBack }: AllPagesScreenProps) {
  return (
    <div className="flex-1 bg-[#FAF9FA] pb-6 lg:pb-8">
      <PageHeader
        title="All Connected Pages (36)"
        subtitle="Every page connected to the centralized KLU Buddy database"
        onBack={onBack}
      />

      <div className="px-4 lg:px-0 space-y-5">
        {PAGE_GROUPS.map((grp) => (
          <section key={grp.group}>
            <h2 className="font-display text-[13.5px] font-bold text-[#C40D1B] mb-2 px-1">
              {grp.group}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {grp.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className="bg-white rounded-2xl p-3.5 border border-black/[0.04] shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3 text-left hover:bg-[#FFF9FA] hover:border-[#C40D1B]/25 active:scale-[0.99] transition-all"
                >
                  <div className="min-w-0">
                    <p className="font-display text-[13.5px] font-bold text-[#1A1A1E] truncate">
                      {item.title}
                    </p>
                    <p className="text-[11.5px] text-[#6B7280] truncate mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#C40D1B] shrink-0" />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
