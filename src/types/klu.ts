export type ScreenName =
  // 1-4: Entry & Auth
  | 'splash'
  | 'onboarding'
  | 'login'
  | 'token-verify'
  // 5-10: Dashboard & Academic Profile
  | 'home'
  | 'profile'
  | 'my-details'
  | 'section-picker'
  | 'privacy-permissions'
  | 'all-pages'
  // 11-17: Subjects, Curriculum & Materials
  | 'subjects'
  | 'subject-detail'
  | 'course-materials'
  | 'syllabus-view'
  | 'reg-option-forms'
  | 'foreign-languages'
  | 'branch-curriculum'
  // 18-20: Faculty Directory
  | 'faculty-directory'
  | 'faculty-detail'
  | 'department-faculty'
  // 21-24: Timetable & Schedule
  | 'timetable'
  | 'timetable-week'
  | 'section-timetable'
  | 'free-slots'
  // 25-28: Attendance & Eligibility
  | 'attendance'
  | 'attendance-subjects'
  | 'attendance-weekly'
  | 'attendance-calculator'
  // 29-33: Academic Calendar, Exams & Alerts
  | 'academic-calendar'
  | 'term-schedule'
  | 'exam-schedule'
  | 'holidays-calendar'
  | 'notifications'
  // 34-36: Classmates, Token Directory & Settings
  | 'friends'
  | 'classmate-profile'
  | 'help-support';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
export type ProgramType = 'Regular' | 'Honors';
export type StudentType = 'Day Scholars' | 'Hosteler' | 'All' | 'Not Set';

export interface ClassmatePermissions {
  allowProfileView: boolean;
  allowSectionView: boolean;
  allowTimetableView: boolean;
  allowAttendanceView: boolean;
}

export interface StudentDirectoryRecord {
  regNo: string;
  sNo: number;
  name: string;
  branch: string;
  program: ProgramType;
  tokenNumber: number | null;
  batch: string;
  trimester: string;
  academicYear: string;
}

export interface FacultyAssignment {
  name: string;
  empId: string | null;
  language: string | null;
  raw: string;
}

export interface SectionCourseOffering {
  courseCode: string | null;
  courseName: string;
  shortName: string;
  faculty: FacultyAssignment | null;
  secondaryFaculty?: FacultyAssignment | null;
}

export interface SectionOffering {
  id: string;
  section: string;
  program: ProgramType;
  applicableBranches: string[];
  branchLabel: string;
  studentType: 'Day Scholars' | 'Hosteler' | 'All';
  trimester: string;
  academicYear: string;
  sourcePdf: string;
  courses: SectionCourseOffering[];
}

export interface FacultyDirectoryEntry {
  key: string;
  name: string;
  empId: string | null;
  courses: { courseCode: string | null; courseName: string; shortName: string }[];
  sections: { sectionId: string; section: string; program: ProgramType; branchLabel: string; studentType: string }[];
  languages: string[];
}

export interface CalendarEvent {
  category: 'Academic' | 'SEM-IN' | 'LAB' | 'SEM-END';
  start: string;
  end: string;
  startLabel: string;
  endLabel: string;
  description: string;
}

export interface CalendarKeyDate {
  date: string;
  dateLabel: string;
  description: string;
}

export interface CalendarBreak {
  start: string;
  end: string;
  startLabel: string;
  endLabel: string;
  note: string;
}

export interface AcademicTerm {
  id: string;
  name: string;
  shortName: string;
  monthsCovered: string[];
  academicEvents: CalendarEvent[];
  keyDates: CalendarKeyDate[];
  highlightedBreaks: CalendarBreak[];
}

export interface AcademicCalendarData {
  title: string;
  sourcePdf: string;
  signatories: { name: string; role: string }[];
  terms: AcademicTerm[];
}

export interface UserProfile {
  uid: string;
  name: string;
  email?: string;
  regNo: string;
  branch: string;
  program: ProgramType;
  tokenNumber: number | null;
  yearBatch: string;
  trimester: string;
  academicYear: string;
  cluster?: string | null;
  section: string | null;
  selectedSectionId: string | null;
  studentType: StudentType;
  erpConnected: boolean;
  erpUsername?: string;
  photoUrl?: string;
  notificationsEnabled: boolean;
  attendanceGoal: number;
  permissions: ClassmatePermissions;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  shortName?: string;
  faculty: string;
  facultyEmpId?: string | null;
  room: string | null;
  credits: number | null;
  presentCount: number;
  absentCount: number;
}

export type PeriodCode = 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7';

export interface PeriodSlotDefinition {
  period: PeriodCode;
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
}

export interface StudentTimetableRecord {
  regNo: string;
  sourceLabel: string;
  primarySection: string;
  courseSections: Record<string, string>;
  slots: TimetableSlot[];
}

export interface SectionTimetableRecord {
  section: string;
  cluster?: string;
  program?: ProgramType;
  sourceLabel: string;
  slots: TimetableSlot[];
}

export interface ClusterGroup {
  id: string;
  rangeLabel: string;
  label: string;
  program: ProgramType;
  studentType: 'Day Scholars' | 'Hosteler' | 'All';
  sections: SectionOffering[];
  timetableCount: number;
}

export interface TimetablesDataset {
  periods: PeriodSlotDefinition[];
  studentTimetables: Record<string, StudentTimetableRecord>;
  sectionTimetables?: Record<string, SectionTimetableRecord>;
}

export interface TimetableSlot {
  id: string;
  dayOfWeek: DayOfWeek;
  period?: PeriodCode;
  subjectCode: string;
  subjectName: string;
  componentType?: 'L' | 'T' | 'P' | 'S' | null;
  section?: string | null;
  faculty?: string | null;
  startTime: string;
  endTime: string;
  room: string;
  slotType: 'lecture' | 'lab' | 'break';
  sortOrder: number;
  isCurrent?: boolean;
}

export interface FriendRecord {
  id: string;
  friendRegNo: string;
  name: string;
  branch: string;
  program: ProgramType;
  tokenNumber: number | null;
  yearBatch: string;
  section: string | null;
  overallAttendance: number | null;
  statusTone: 'green' | 'olive' | 'amber' | 'neutral';
}

export interface NotificationItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'Academic' | 'Exam' | 'Circular';
  timeLabel: string;
  unread: boolean;
  detail?: string;
  termName?: string;
}
