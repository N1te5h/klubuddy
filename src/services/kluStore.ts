import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  deriveClusterFromSection,
  deriveNotificationsFromCalendar,
  deriveSubjectsForStudent,
  getSectionTimetableSlots,
  getStudentTimetableRecord,
  type KluDatabase,
} from './kluDatabase';
import type {
  ClassmatePermissions,
  FriendRecord,
  NotificationItem,
  StudentDirectoryRecord,
  Subject,
  TimetableSlot,
  UserProfile,
} from '../types/klu';

const SESSION_REGNO_KEY = 'klu_buddy_active_regno_v2';
const STUDENT_DATA_PREFIX = 'klu_buddy_student_v2_';
const PERMISSION_REGISTRY_KEY = 'klu_buddy_permissions_v2';

export interface KluAppData {
  profile: UserProfile;
  subjects: Subject[];
  timetable: TimetableSlot[];
  friends: FriendRecord[];
  notifications: NotificationItem[];
}

export const DEFAULT_PERMISSIONS: ClassmatePermissions = {
  allowProfileView: true,
  allowSectionView: true,
  allowTimetableView: true,
  allowAttendanceView: true,
};

export function createInitialDataFromStudent(
  kluDb: KluDatabase,
  student: StudentDirectoryRecord,
  overrides?: Partial<UserProfile>,
): KluAppData {
  const selectedSectionId = overrides?.selectedSectionId ?? null;
  const mappedTimetable = getStudentTimetableRecord(kluDb, student);

  const profile: UserProfile = {
    uid: overrides?.uid ?? `stu-${student.regNo}`,
    name: student.name,
    email: overrides?.email,
    regNo: student.regNo,
    branch: student.branch,
    program: student.program,
    tokenNumber: student.tokenNumber,
    yearBatch: student.batch,
    trimester: student.trimester,
    academicYear: student.academicYear,
    section: overrides?.section ?? mappedTimetable?.primarySection ?? null,
    cluster:
      overrides?.cluster ??
      deriveClusterFromSection(overrides?.section ?? mappedTimetable?.primarySection),
    selectedSectionId,
    studentType:
      overrides?.studentType ??
      (mappedTimetable ? 'Day Scholars' : 'Not Set'),
    erpConnected: overrides?.erpConnected ?? true,
    erpUsername: overrides?.erpUsername ?? student.regNo,
    photoUrl: overrides?.photoUrl,
    notificationsEnabled: overrides?.notificationsEnabled ?? true,
    attendanceGoal: overrides?.attendanceGoal ?? 75,
    permissions: overrides?.permissions ?? { ...DEFAULT_PERMISSIONS },
  };

  const subjects = deriveSubjectsForStudent(
    kluDb,
    student.branch,
    student.program,
    selectedSectionId,
    undefined,
    mappedTimetable,
  );
  const notifications = deriveNotificationsFromCalendar(kluDb.calendar);

  return {
    profile,
    subjects,
    timetable: mappedTimetable?.slots ?? [],
    friends: [],
    notifications,
  };
}

export function getActiveRegNoSession(): string | null {
  try {
    return localStorage.getItem(SESSION_REGNO_KEY);
  } catch {
    return null;
  }
}

export function setActiveRegNoSession(regNo: string): void {
  try {
    localStorage.setItem(SESSION_REGNO_KEY, regNo.trim().toUpperCase());
  } catch {
    // Ignore storage quota errors
  }
}

export function clearActiveRegNoSession(): void {
  try {
    localStorage.removeItem(SESSION_REGNO_KEY);
  } catch {
    // Ignore
  }
}

export function loadStudentLocalData(
  regNo: string,
  kluDb: KluDatabase,
): KluAppData | null {
  try {
    const raw = localStorage.getItem(`${STUDENT_DATA_PREFIX}${regNo.toUpperCase()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as KluAppData;
    if (!parsed || !parsed.profile) return null;

    const readMap = new Map<string, boolean>();
    for (const n of parsed.notifications || []) {
      readMap.set(n.id, n.unread);
    }
    const freshNotifications = deriveNotificationsFromCalendar(kluDb.calendar).map((n) => ({
      ...n,
      unread: readMap.has(n.id) ? Boolean(readMap.get(n.id)) : n.unread,
    }));

    const chosenSection = parsed.profile.selectedSectionId
      ? kluDb.sectionById.get(parsed.profile.selectedSectionId) ?? null
      : null;

    if (chosenSection) {
      const sectionSlots = getSectionTimetableSlots(
        kluDb,
        chosenSection,
        parsed.profile.branch,
      );
      const mergedProfile: UserProfile = {
        ...parsed.profile,
        section: chosenSection.section,
        cluster: parsed.profile.cluster ?? deriveClusterFromSection(chosenSection.section),
      };
      const mergedSubjects = deriveSubjectsForStudent(
        kluDb,
        mergedProfile.branch,
        mergedProfile.program,
        chosenSection.id,
        parsed.subjects,
      );
      return {
        ...parsed,
        profile: mergedProfile,
        subjects: mergedSubjects,
        timetable: sectionSlots,
        notifications: freshNotifications,
      };
    }

    // Hydrate newly added official timetable mapping if student previously logged in
    const mapped = getStudentTimetableRecord(kluDb, {
      regNo: parsed.profile.regNo,
      branch: parsed.profile.branch,
      program: parsed.profile.program,
    });

    if (mapped && (!parsed.timetable || parsed.timetable.length === 0)) {
      const mergedSection = parsed.profile.section || mapped.primarySection;
      const mergedProfile: UserProfile = {
        ...parsed.profile,
        section: mergedSection,
        cluster: parsed.profile.cluster ?? deriveClusterFromSection(mergedSection),
        studentType:
          parsed.profile.studentType === 'Not Set'
            ? 'Day Scholars'
            : parsed.profile.studentType,
      };
      const mergedSubjects = deriveSubjectsForStudent(
        kluDb,
        mergedProfile.branch,
        mergedProfile.program,
        mergedProfile.selectedSectionId,
        parsed.subjects,
        mapped,
      );
      return {
        ...parsed,
        profile: mergedProfile,
        subjects: mergedSubjects,
        timetable: mapped.slots,
        notifications: freshNotifications,
      };
    }

    return {
      ...parsed,
      profile: {
        ...parsed.profile,
        cluster: parsed.profile.cluster ?? deriveClusterFromSection(parsed.profile.section),
      },
      timetable: mapped ? mapped.slots : parsed.timetable || [],
      notifications: freshNotifications,
    };
  } catch {
    return null;
  }
}

export function saveStudentLocalData(data: KluAppData): void {
  try {
    const regKey = data.profile.regNo.toUpperCase();
    localStorage.setItem(`${STUDENT_DATA_PREFIX}${regKey}`, JSON.stringify(data));
    savePermissionSnapshot(regKey, {
      permissions: data.profile.permissions,
      section: data.profile.section,
      overallAttendance: computeOverallAttendance(data.subjects),
    });
  } catch {
    // Ignore storage quota errors
  }
}

export function computeOverallAttendance(subjects: Subject[]): number | null {
  const present = subjects.reduce((a, s) => a + s.presentCount, 0);
  const absent = subjects.reduce((a, s) => a + s.absentCount, 0);
  const total = present + absent;
  if (total === 0) return null;
  return Math.round((present / total) * 100);
}

export interface ClassmatePermissionSnapshot {
  permissions: ClassmatePermissions;
  section: string | null;
  overallAttendance: number | null;
}

export function savePermissionSnapshot(
  regNo: string,
  snapshot: ClassmatePermissionSnapshot,
): void {
  try {
    const raw = localStorage.getItem(PERMISSION_REGISTRY_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, ClassmatePermissionSnapshot>) : {};
    map[regNo.toUpperCase()] = snapshot;
    localStorage.setItem(PERMISSION_REGISTRY_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export function getClassmatePermissionSnapshot(regNo: string): ClassmatePermissionSnapshot {
  try {
    const raw = localStorage.getItem(PERMISSION_REGISTRY_KEY);
    if (raw) {
      const map = JSON.parse(raw) as Record<string, ClassmatePermissionSnapshot>;
      const found = map[regNo.toUpperCase()];
      if (found) return found;
    }
  } catch {
    // Ignore
  }
  return {
    permissions: { ...DEFAULT_PERMISSIONS },
    section: null,
    overallAttendance: null,
  };
}

export function isFirebaseVerifiedUser(uid: string): boolean {
  const current = auth.currentUser;
  return Boolean(current && current.uid === uid && current.emailVerified);
}

function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function sanitizeId(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || `id_${Date.now()}`;
}

export async function fetchLinkedFirebaseRegNo(uid: string): Promise<string | null> {
  const userPath = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const raw = snap.data();
    return raw.regNo ? String(raw.regNo) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function persistTimetableSlotsToFirestore(
  uid: string,
  slots: TimetableSlot[],
): Promise<void> {
  if (!isFirebaseVerifiedUser(uid) || slots.length === 0) return;
  const colPath = `users/${uid}/timetable`;
  try {
    const existingSnap = await getDocs(collection(db, 'users', uid, 'timetable'));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    const batch = writeBatch(db);
    let pendingCount = 0;

    for (const slot of slots) {
      const slotId = sanitizeId(slot.id);
      if (existingIds.has(slotId)) continue;
      const slotRef = doc(db, 'users', uid, 'timetable', slotId);
      batch.set(slotRef, {
        ownerId: uid,
        dayOfWeek: slot.dayOfWeek,
        ...(slot.period ? { period: slot.period } : {}),
        subjectCode: clampString(slot.subjectCode, 20),
        subjectName: clampString(slot.subjectName, 120),
        ...(slot.componentType !== undefined ? { componentType: slot.componentType } : {}),
        ...(slot.section !== undefined ? { section: slot.section ? clampString(slot.section, 12) : null } : {}),
        ...(slot.faculty !== undefined ? { faculty: slot.faculty ? clampString(slot.faculty, 120) : null } : {}),
        startTime: clampString(slot.startTime, 20),
        endTime: clampString(slot.endTime, 20),
        room: clampString(slot.room, 32),
        slotType: slot.slotType,
        sortOrder: slot.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pendingCount += 1;
    }

    if (pendingCount > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, colPath);
  }
}

export async function persistProfileAndPermissions(
  profile: UserProfile,
  subjects: Subject[],
  timetableSlots?: TimetableSlot[],
): Promise<void> {
  if (!isFirebaseVerifiedUser(profile.uid)) return;
  const userPath = `users/${profile.uid}`;
  try {
    const existing = await getDoc(doc(db, 'users', profile.uid));
    const payload = {
      uid: profile.uid,
      name: clampString(profile.name, 120),
      ...(profile.email ? { email: clampString(profile.email, 120) } : {}),
      regNo: sanitizeId(profile.regNo).slice(0, 20),
      branch: clampString(profile.branch, 40),
      program: profile.program,
      tokenNumber: profile.tokenNumber,
      yearBatch: clampString(profile.yearBatch, 12),
      trimester: clampString(profile.trimester, 24),
      academicYear: clampString(profile.academicYear, 16),
      section: profile.section ? clampString(profile.section, 36) : null,
      selectedSectionId: profile.selectedSectionId ? clampString(profile.selectedSectionId, 48) : null,
      studentType: profile.studentType,
      erpConnected: profile.erpConnected,
      erpUsername: clampString(profile.erpUsername || profile.regNo, 60),
      notificationsEnabled: profile.notificationsEnabled,
      attendanceGoal: profile.attendanceGoal,
      allowProfileView: profile.permissions.allowProfileView,
      allowSectionView: profile.permissions.allowSectionView,
      allowTimetableView: profile.permissions.allowTimetableView,
      allowAttendanceView: profile.permissions.allowAttendanceView,
      updatedAt: serverTimestamp(),
    };

    if (!existing.exists()) {
      await setDoc(doc(db, 'users', profile.uid), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', profile.uid), payload);
    }

    // Wait: firestore rules restrict section to <= 12 chars; clamp cleanly if multi-section label
    const sharedSection =
      profile.permissions.allowSectionView && profile.section
        ? clampString(profile.section, 36)
        : null;

    const overallAtt = computeOverallAttendance(subjects);
    await setDoc(doc(db, 'sharedStudentProfiles', sanitizeId(profile.regNo)), {
      ownerId: profile.uid,
      regNo: sanitizeId(profile.regNo).slice(0, 20),
      name: clampString(profile.name, 120),
      branch: clampString(profile.branch, 40),
      program: profile.program,
      section: sharedSection,
      overallAttendance: profile.permissions.allowAttendanceView ? overallAtt : null,
      allowProfileView: profile.permissions.allowProfileView,
      allowSectionView: profile.permissions.allowSectionView,
      allowTimetableView: profile.permissions.allowTimetableView,
      allowAttendanceView: profile.permissions.allowAttendanceView,
      updatedAt: serverTimestamp(),
    });

    if (timetableSlots && timetableSlots.length > 0) {
      await persistTimetableSlotsToFirestore(profile.uid, timetableSlots);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function fetchRemoteSharedClassmate(
  regNo: string,
): Promise<ClassmatePermissionSnapshot | null> {
  if (!auth.currentUser) return null;
  const clean = sanitizeId(regNo);
  try {
    const snap = await getDoc(doc(db, 'sharedStudentProfiles', clean));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      permissions: {
        allowProfileView: Boolean(d.allowProfileView),
        allowSectionView: Boolean(d.allowSectionView),
        allowTimetableView: Boolean(d.allowTimetableView),
        allowAttendanceView: Boolean(d.allowAttendanceView),
      },
      section: d.section ? String(d.section) : null,
      overallAttendance:
        typeof d.overallAttendance === 'number' ? d.overallAttendance : null,
    };
  } catch {
    return null;
  }
}
