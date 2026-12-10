import type {
  AcademicCalendarData,
  ClusterGroup,
  DayOfWeek,
  FacultyDirectoryEntry,
  NotificationItem,
  PeriodSlotDefinition,
  ProgramType,
  SectionCourseOffering,
  SectionOffering,
  StudentDirectoryRecord,
  StudentTimetableRecord,
  Subject,
  TimetablesDataset,
  TimetableSlot,
} from '../types/klu';

export interface KluDatabase {
  students: StudentDirectoryRecord[];
  sections: SectionOffering[];
  calendar: AcademicCalendarData;
  timetables: TimetablesDataset;
  studentByRegNo: Map<string, StudentDirectoryRecord>;
  sectionById: Map<string, SectionOffering>;
  facultyList: FacultyDirectoryEntry[];
  branchStats: { program: ProgramType; branch: string; count: number }[];
}

let cachedPromise: Promise<KluDatabase> | null = null;
let cachedDb: KluDatabase | null = null;

export function normalizeSectionCode(sec: string): string {
  const m = sec.trim().toUpperCase().match(/^([A-Z]+)-?0*(\d+)$/);
  if (!m) return sec.trim().toUpperCase();
  return `${m[1]}-${m[2].padStart(2, '0')}`;
}

export function extractSectionNumber(sec: string): number | null {
  const m = sec.trim().toUpperCase().match(/^[A-Z]+-?0*(\d+)/);
  return m ? Number(m[1]) : null;
}

export function deriveClusterFromSection(sec: string | null | undefined): string | null {
  if (!sec) return null;
  const firstPart = sec.split('/')[0]?.trim() || sec;
  const num = extractSectionNumber(firstPart);
  if (num === null || Number.isNaN(num) || num <= 0) return null;
  const start = Math.floor((num - 1) / 8) * 8 + 1;
  return `S${start}–S${start + 7}`;
}

export function deduplicateTimetableSlots(slots: TimetableSlot[]): TimetableSlot[] {
  const seen = new Set<string>();
  const out: TimetableSlot[] = [];
  for (const s of slots) {
    const key = `${s.dayOfWeek}|${s.period || s.sortOrder}|${s.subjectCode}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out.sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getCurrentDayOfWeek(date = new Date()): DayOfWeek | null {
  const map: Record<number, DayOfWeek | null> = {
    0: null, // Sunday
    1: 'Mon',
    2: 'Tue',
    3: 'Wed',
    4: 'Thu',
    5: 'Fri',
    6: 'Sat',
  };
  return map[date.getDay()] ?? null;
}

export function parseTimeLabelToMinutes(label: string): number {
  const m = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return -1;
  let hh = Number(m[1]);
  const mm = Number(m[2]);
  const mer = m[3].toUpperCase();
  if (mer === 'PM' && hh !== 12) hh += 12;
  if (mer === 'AM' && hh === 12) hh = 0;
  return hh * 60 + mm;
}

export function classifyDaySlots(
  daySlots: TimetableSlot[],
  isToday: boolean,
  now = new Date(),
): {
  ongoingSlot: TimetableSlot | null;
  nextSlot: TimetableSlot | null;
  statusById: Record<string, 'ongoing' | 'upcoming' | 'done' | 'scheduled'>;
} {
  const sorted = [...daySlots].sort((a, b) => a.sortOrder - b.sortOrder);
  const statusById: Record<string, 'ongoing' | 'upcoming' | 'done' | 'scheduled'> = {};

  if (!isToday) {
    for (const s of sorted) statusById[s.id] = 'scheduled';
    return { ongoingSlot: null, nextSlot: null, statusById };
  }

  const nowMins = now.getHours() * 60 + now.getMinutes();
  let ongoingSlot: TimetableSlot | null = null;
  let nextSlot: TimetableSlot | null = null;

  for (const s of sorted) {
    const start = parseTimeLabelToMinutes(s.startTime);
    const end = parseTimeLabelToMinutes(s.endTime);
    if (start < 0 || end < 0) {
      statusById[s.id] = 'scheduled';
      continue;
    }
    if (nowMins >= start && nowMins < end) {
      statusById[s.id] = 'ongoing';
      if (!ongoingSlot) ongoingSlot = s;
    } else if (start > nowMins) {
      statusById[s.id] = 'upcoming';
      if (!nextSlot) nextSlot = s;
    } else {
      statusById[s.id] = 'done';
    }
  }

  return { ongoingSlot, nextSlot, statusById };
}

function buildIndex(
  students: StudentDirectoryRecord[],
  sections: SectionOffering[],
  calendar: AcademicCalendarData,
  timetables: TimetablesDataset,
): KluDatabase {
  const studentByRegNo = new Map<string, StudentDirectoryRecord>();
  const branchCountMap = new Map<string, { program: ProgramType; branch: string; count: number }>();

  for (const st of students) {
    studentByRegNo.set(st.regNo.toUpperCase(), st);
    const key = `${st.program}|${st.branch}`;
    const prev = branchCountMap.get(key);
    if (prev) prev.count += 1;
    else branchCountMap.set(key, { program: st.program, branch: st.branch, count: 1 });
  }

  const sectionById = new Map<string, SectionOffering>();
  const facultyMap = new Map<string, FacultyDirectoryEntry>();

  for (const sec of sections) {
    sectionById.set(sec.id, sec);
    for (const c of sec.courses) {
      const facs = [c.faculty, c.secondaryFaculty].filter(Boolean);
      for (const f of facs) {
        if (!f) continue;
        const facKey = f.empId ? `emp-${f.empId}` : `name-${f.name.toLowerCase().replace(/\s+/g, '')}`;
        let entry = facultyMap.get(facKey);
        if (!entry) {
          entry = {
            key: facKey,
            name: f.name,
            empId: f.empId,
            courses: [],
            sections: [],
            languages: [],
          };
          facultyMap.set(facKey, entry);
        }
        if (
          !entry.courses.some(
            (ec) => ec.courseCode === c.courseCode && ec.courseName === c.courseName,
          )
        ) {
          entry.courses.push({
            courseCode: c.courseCode,
            courseName: c.courseName,
            shortName: c.shortName,
          });
        }
        if (!entry.sections.some((es) => es.sectionId === sec.id)) {
          entry.sections.push({
            sectionId: sec.id,
            section: sec.section,
            program: sec.program,
            branchLabel: sec.branchLabel,
            studentType: sec.studentType,
          });
        }
        if (f.language && !entry.languages.includes(f.language)) {
          entry.languages.push(f.language);
        }
      }
    }
  }

  const facultyList = Array.from(facultyMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const branchStats = Array.from(branchCountMap.values()).sort(
    (a, b) => a.program.localeCompare(b.program) || b.count - a.count,
  );

  return {
    students,
    sections,
    calendar,
    timetables,
    studentByRegNo,
    sectionById,
    facultyList,
    branchStats,
  };
}

const IDB_NAME = 'klu_buddy_offline_db';
const IDB_STORE = 'datasets';
const IDB_KEY = 'klu_v1_bundle';

interface CachedDatasetBundle {
  students: StudentDirectoryRecord[];
  sections: SectionOffering[];
  calendar: AcademicCalendarData;
  timetables: TimetablesDataset;
}

function readOfflineBundle(): Promise<CachedDatasetBundle | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction(IDB_STORE, 'readonly');
          const getReq = tx.objectStore(IDB_STORE).get(IDB_KEY);
          getReq.onsuccess = () => {
            resolve((getReq.result as CachedDatasetBundle) ?? null);
          };
          getReq.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function writeOfflineBundle(bundle: CachedDatasetBundle): void {
  if (typeof indexedDB === 'undefined') return;
  try {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) {
        req.result.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => {
      try {
        const tx = req.result.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(bundle, IDB_KEY);
      } catch {
        // Ignore IndexedDB quota errors
      }
    };
  } catch {
    // Ignore
  }
}

async function fetchNetworkBundle(): Promise<CachedDatasetBundle> {
  const [students, sections, calendar, timetables] = await Promise.all([
    fetch('/data/students.json').then((r) => {
      if (!r.ok) throw new Error('Failed to load students.json');
      return r.json() as Promise<StudentDirectoryRecord[]>;
    }),
    fetch('/data/sections.json').then((r) => {
      if (!r.ok) throw new Error('Failed to load sections.json');
      return r.json() as Promise<SectionOffering[]>;
    }),
    fetch('/data/calendar.json').then((r) => {
      if (!r.ok) throw new Error('Failed to load calendar.json');
      return r.json() as Promise<AcademicCalendarData>;
    }),
    fetch('/data/timetables.json').then((r) => {
      if (!r.ok) throw new Error('Failed to load timetables.json');
      return r.json() as Promise<TimetablesDataset>;
    }),
  ]);
  const bundle = { students, sections, calendar, timetables };
  writeOfflineBundle(bundle);
  return bundle;
}

export async function loadKluDatabase(): Promise<KluDatabase> {
  if (cachedDb) return cachedDb;
  if (!cachedPromise) {
    cachedPromise = (async () => {
      try {
        const bundle = await fetchNetworkBundle();
        cachedDb = buildIndex(
          bundle.students,
          bundle.sections,
          bundle.calendar,
          bundle.timetables,
        );
        return cachedDb;
      } catch (networkErr) {
        const offline = await readOfflineBundle();
        if (offline) {
          cachedDb = buildIndex(
            offline.students,
            offline.sections,
            offline.calendar,
            offline.timetables,
          );
          return cachedDb;
        }
        cachedPromise = null;
        throw networkErr;
      }
    })();
  }
  return cachedPromise;
}

export function getCachedKluDatabase(): KluDatabase | null {
  return cachedDb;
}

export function findStudentByRegNo(
  db: KluDatabase,
  regNo: string,
): StudentDirectoryRecord | null {
  const clean = regNo.trim().toUpperCase();
  return db.studentByRegNo.get(clean) ?? null;
}

export function findStudentsByToken(
  db: KluDatabase,
  tokenNumber: number,
  program?: ProgramType,
): StudentDirectoryRecord[] {
  return db.students.filter(
    (s) => s.tokenNumber === tokenNumber && (!program || s.program === program),
  );
}

export function searchStudents(
  db: KluDatabase,
  queryText: string,
  filters?: { branch?: string; program?: ProgramType | 'All'; limit?: number },
): StudentDirectoryRecord[] {
  const q = queryText.trim().toLowerCase();
  const limit = filters?.limit ?? 60;
  const branch = filters?.branch && filters.branch !== 'All' ? filters.branch : null;
  const program = filters?.program && filters.program !== 'All' ? filters.program : null;

  const out: StudentDirectoryRecord[] = [];
  for (const st of db.students) {
    if (branch && st.branch !== branch) continue;
    if (program && st.program !== program) continue;
    if (q) {
      const match =
        st.regNo.toLowerCase().includes(q) ||
        st.name.toLowerCase().includes(q) ||
        st.branch.toLowerCase().includes(q) ||
        (st.tokenNumber !== null && String(st.tokenNumber) === q);
      if (!match) continue;
    }
    out.push(st);
    if (out.length >= limit) break;
  }
  return out;
}

export function getEligibleSectionsForStudent(
  db: KluDatabase,
  branch: string,
  program: ProgramType,
): SectionOffering[] {
  return db.sections.filter(
    (sec) => sec.program === program && sec.applicableBranches.includes(branch),
  );
}

export function resolveFacultyForCourseSection(
  db: KluDatabase,
  branch: string,
  program: ProgramType,
  sectionCode: string | null | undefined,
  courseCode: string | null | undefined,
): { facultyLabel: string; empId: string | null } | null {
  if (!sectionCode || !courseCode) return null;
  const targetSecNorm = normalizeSectionCode(sectionCode);
  const targetCourseNorm = courseCode.trim().toUpperCase();

  const matchingSection = db.sections.find(
    (sec) =>
      sec.program === program &&
      sec.applicableBranches.includes(branch) &&
      normalizeSectionCode(sec.section) === targetSecNorm,
  );
  if (!matchingSection) return null;

  const course =
    matchingSection.courses.find(
      (c) => (c.courseCode || '').trim().toUpperCase() === targetCourseNorm,
    ) ??
    (targetCourseNorm.startsWith('26FL')
      ? matchingSection.courses.find((c) =>
          c.courseName.toLowerCase().includes('foreign language'),
        )
      : undefined);
  if (!course || !course.faculty) return null;

  const primary = course.faculty.empId
    ? `${course.faculty.name} (${course.faculty.empId})`
    : course.faculty.name;
  const secondary = course.secondaryFaculty
    ? ` & ${course.secondaryFaculty.name}`
    : '';
  return {
    facultyLabel: `${primary}${secondary}`,
    empId: course.faculty.empId ?? null,
  };
}

export function getStudentTimetableRecord(
  db: KluDatabase,
  student: Pick<StudentDirectoryRecord, 'regNo' | 'branch' | 'program'>,
): StudentTimetableRecord | null {
  const raw = db.timetables.studentTimetables[student.regNo.trim().toUpperCase()];
  if (!raw) return null;

  const resolvedSlots: TimetableSlot[] = raw.slots.map((slot) => {
    const fac = resolveFacultyForCourseSection(
      db,
      student.branch,
      student.program,
      slot.section,
      slot.subjectCode,
    );
    return {
      ...slot,
      faculty: fac?.facultyLabel ?? slot.faculty ?? null,
    };
  });

  return {
    ...raw,
    slots: deduplicateTimetableSlots(resolvedSlots),
  };
}

export function hasSectionTimetable(db: KluDatabase, sectionCode: string): boolean {
  const canon = normalizeSectionCode(sectionCode);
  if (db.timetables.sectionTimetables?.[canon]?.slots.length) return true;
  for (const rec of Object.values(db.timetables.studentTimetables)) {
    if (rec.slots.some((s) => s.section && normalizeSectionCode(s.section) === canon)) {
      return true;
    }
  }
  return false;
}

export function getSectionTimetableSlots(
  db: KluDatabase,
  section: SectionOffering,
  branchOverride?: string,
): TimetableSlot[] {
  const canon = normalizeSectionCode(section.section);
  const central = db.timetables.sectionTimetables?.[canon];
  let rawSlots: TimetableSlot[] = central ? [...central.slots] : [];

  if (rawSlots.length === 0) {
    for (const rec of Object.values(db.timetables.studentTimetables)) {
      for (const s of rec.slots) {
        if (s.section && normalizeSectionCode(s.section) === canon) {
          rawSlots.push(s);
        }
      }
    }
  }

  const branchForLookup = branchOverride || section.applicableBranches[0] || 'CSE';
  const enriched = rawSlots.map((slot) => {
    const resolved = resolveFacultyForCourseSection(
      db,
      branchForLookup,
      section.program,
      canon,
      slot.subjectCode,
    );
    const matchingCourse =
      section.courses.find(
        (c) => (c.courseCode || '').trim().toUpperCase() === slot.subjectCode.trim().toUpperCase(),
      ) ??
      (slot.subjectCode.trim().toUpperCase().startsWith('26FL')
        ? section.courses.find((c) => c.courseName.toLowerCase().includes('foreign language'))
        : undefined);

    const directFaculty = matchingCourse?.faculty
      ? matchingCourse.faculty.empId
        ? `${matchingCourse.faculty.name} (${matchingCourse.faculty.empId})`
        : matchingCourse.faculty.name
      : null;

    return {
      ...slot,
      section: canon,
      faculty: resolved?.facultyLabel ?? directFaculty ?? slot.faculty ?? null,
    };
  });

  return deduplicateTimetableSlots(enriched);
}

export function buildClusterGroups(
  sections: SectionOffering[],
  db?: KluDatabase,
): ClusterGroup[] {
  const bucketMap = new Map<string, ClusterGroup>();

  const sortedSections = [...sections].sort((a, b) => {
    const na = extractSectionNumber(a.section) ?? 999;
    const nb = extractSectionNumber(b.section) ?? 999;
    return (
      a.program.localeCompare(b.program) ||
      a.studentType.localeCompare(b.studentType) ||
      na - nb
    );
  });

  for (const sec of sortedSections) {
    const rangeLabel = deriveClusterFromSection(sec.section) ?? 'Other Sections';
    const clusterId = `${sec.program}|${sec.studentType}|${rangeLabel}`;
    let grp = bucketMap.get(clusterId);
    if (!grp) {
      const typeTag = sec.studentType === 'All' ? sec.branchLabel : sec.studentType;
      grp = {
        id: clusterId,
        rangeLabel,
        label: `${rangeLabel} (${typeTag})`,
        program: sec.program,
        studentType: sec.studentType,
        sections: [],
        timetableCount: 0,
      };
      bucketMap.set(clusterId, grp);
    }
    grp.sections.push(sec);
    if (db && hasSectionTimetable(db, sec.section)) {
      grp.timetableCount += 1;
    }
  }

  return Array.from(bucketMap.values());
}

export function getTimetablePeriods(db: KluDatabase): PeriodSlotDefinition[] {
  return db.timetables.periods;
}

export function getDistinctCoursesForProgramBranch(
  db: KluDatabase,
  branch: string,
  program: ProgramType,
): SectionCourseOffering[] {
  const secs = getEligibleSectionsForStudent(db, branch, program);
  const seen = new Map<string, SectionCourseOffering>();
  for (const sec of secs) {
    for (const c of sec.courses) {
      const k = `${c.courseCode || 'NONE'}|${c.courseName}`;
      if (!seen.has(k)) {
        seen.set(k, {
          courseCode: c.courseCode,
          courseName: c.courseName,
          shortName: c.shortName,
          faculty: null,
        });
      }
    }
  }
  return Array.from(seen.values());
}

export function deriveSubjectsForStudent(
  db: KluDatabase,
  branch: string,
  program: ProgramType,
  selectedSectionId: string | null,
  existingSubjects?: Subject[],
  mappedTimetable?: StudentTimetableRecord | null,
): Subject[] {
  const prevByKey = new Map<string, Subject>();
  for (const s of existingSubjects || []) {
    prevByKey.set(`${s.code}|${s.name}`, s);
    prevByKey.set(s.code, s);
  }

  // If a student has an official per-course timetable mapping (e.g., 2600033510),
  // preserve every exact course code, name, room set, and section-matched faculty.
  if (mappedTimetable && mappedTimetable.slots.length > 0 && !selectedSectionId) {
    const courseMap = new Map<
      string,
      {
        code: string;
        name: string;
        section: string | null;
        faculty: string;
        empId: string | null;
        rooms: Set<string>;
      }
    >();

    for (const slot of mappedTimetable.slots) {
      const key = slot.subjectCode;
      let entry = courseMap.get(key);
      if (!entry) {
        const resolved = resolveFacultyForCourseSection(
          db,
          branch,
          program,
          slot.section,
          slot.subjectCode,
        );
        entry = {
          code: slot.subjectCode,
          name: slot.subjectName,
          section: slot.section ?? null,
          faculty: resolved?.facultyLabel ?? slot.faculty ?? 'Data Not Available',
          empId: resolved?.empId ?? null,
          rooms: new Set<string>(),
        };
        courseMap.set(key, entry);
      }
      if (slot.room) entry.rooms.add(slot.room);
    }

    return Array.from(courseMap.values()).map((c, idx) => {
      const prev = prevByKey.get(`${c.code}|${c.name}`) ?? prevByKey.get(c.code);
      const roomList = Array.from(c.rooms).join(', ');
      return {
        id: `${c.code.toLowerCase()}-${idx}`,
        code: c.code,
        name: c.name,
        shortName: c.section ? `${c.section}` : undefined,
        faculty: c.faculty,
        facultyEmpId: c.empId,
        room: roomList || prev?.room || null,
        credits: prev?.credits ?? null,
        presentCount: prev?.presentCount ?? 0,
        absentCount: prev?.absentCount ?? 0,
      };
    });
  }

  const chosenSection = selectedSectionId ? db.sectionById.get(selectedSectionId) ?? null : null;
  const sourceCourses = chosenSection
    ? chosenSection.courses
    : getDistinctCoursesForProgramBranch(db, branch, program);

  return sourceCourses.map((c, idx) => {
    const code = c.courseCode || 'FLP';
    const prev = prevByKey.get(`${code}|${c.courseName}`);
    const primaryFac = c.faculty
      ? c.faculty.language
        ? `${c.faculty.name} (${c.faculty.language})`
        : c.faculty.name
      : null;
    const secondaryFac = c.secondaryFaculty ? c.secondaryFaculty.name : null;
    const facultyLabel = chosenSection
      ? primaryFac
        ? secondaryFac
          ? `${primaryFac} & ${secondaryFac}`
          : primaryFac
        : 'Data Not Available'
      : 'Data Not Available (Select Section)';

    return {
      id: `${code.toLowerCase()}-${idx}`,
      code,
      name: c.courseName,
      shortName: c.shortName,
      faculty: facultyLabel,
      facultyEmpId: chosenSection ? c.faculty?.empId ?? null : null,
      room: prev?.room ?? null,
      credits: prev?.credits ?? null,
      presentCount: prev?.presentCount ?? 0,
      absentCount: prev?.absentCount ?? 0,
    };
  });
}

export function deriveNotificationsFromCalendar(
  calendar: AcademicCalendarData,
): NotificationItem[] {
  const items: NotificationItem[] = [];

  for (const term of calendar.terms) {
    for (const ev of term.academicEvents) {
      const category: NotificationItem['category'] =
        ev.category === 'Academic' ? 'Academic' : 'Exam';
      const dateRange =
        ev.startLabel === ev.endLabel ? ev.startLabel : `${ev.startLabel} to ${ev.endLabel}`;
      items.push({
        id: `cal-${term.id}-ev-${ev.start}-${ev.description.slice(0, 12).replace(/\s+/g, '')}`,
        title: `${term.shortName}: ${ev.description}`,
        subtitle: dateRange,
        category,
        timeLabel: ev.startLabel,
        unread: term.id === 'trimester-2',
        detail: `${term.name} (${ev.category}) scheduled from ${dateRange}. Source: Y26 B.Tech Academic Calendar.`,
        termName: term.name,
      });
    }

    for (const kd of term.keyDates) {
      items.push({
        id: `cal-${term.id}-kd-${kd.date}-${kd.description.slice(0, 10).replace(/\s+/g, '')}`,
        title: `${term.shortName}: ${kd.description}`,
        subtitle: `Key Date: ${kd.dateLabel}`,
        category: kd.description.toLowerCase().includes('detention') ||
          kd.description.toLowerCase().includes('exam')
          ? 'Circular'
          : 'Academic',
        timeLabel: kd.dateLabel,
        unread: term.id === 'trimester-2',
        detail: `Official ${term.name} Key Date on ${kd.dateLabel}: ${kd.description}.`,
        termName: term.name,
      });
    }
  }

  return items;
}
