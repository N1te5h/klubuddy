import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { BottomNav } from './components/BottomNav';
import { DesktopSidebar } from './components/DesktopSidebar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MobileDrawer } from './components/MobileDrawer';
import { OfflineIndicator } from './components/PWAInstallBanner';
import { auth, googleProvider, testConnection } from './lib/firebase';
import { AdminDashboardScreens } from './screens/AdminDashboardScreens';
import { AttendanceScreens } from './screens/AttendanceScreens';
import { CalendarAndAlertsScreens } from './screens/CalendarAndAlertsScreens';
import { CampusServicesScreens } from './screens/CampusServicesScreens';
import { FacultyScreens } from './screens/FacultyScreens';
import { FriendsAndSupportScreens } from './screens/FriendsAndSupportScreens';
import { HomeScreen } from './screens/HomeScreen';
import { LoginScreen } from './screens/LoginScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ProfileScreens } from './screens/ProfileScreens';
import { SplashScreen } from './screens/SplashScreen';
import { StudyHubScreens } from './screens/StudyHubScreens';
import { SubjectsAndCurriculumScreens } from './screens/SubjectsAndCurriculumScreens';
import { TimetableScreens } from './screens/TimetableScreens';
import { TokenVerifyScreen } from './screens/TokenVerifyScreen';
import {
  deriveClusterFromSection,
  deriveSubjectsForStudent,
  findStudentByRegNo,
  getCurrentDayOfWeek,
  getSectionTimetableSlots,
  getStudentTimetableRecord,
  loadKluDatabase,
  type KluDatabase,
} from './services/kluDatabase';
import {
  clearActiveRegNoSession,
  computeOverallAttendance,
  createInitialDataFromStudent,
  fetchLinkedFirebaseRegNo,
  getActiveRegNoSession,
  loadStudentLocalData,
  persistProfileAndPermissions,
  saveStudentLocalData,
  setActiveRegNoSession,
  type KluAppData,
} from './services/kluStore';
import { checkIsVerifiedAdmin } from './services/pyqService';
import type {
  FacultyDirectoryEntry,
  FriendRecord,
  PyqPaper,
  ScreenName,
  SectionOffering,
  StudentDirectoryRecord,
  Subject,
  UserProfile,
} from './types/klu';

const BOTTOM_NAV_SCREENS: ScreenName[] = [
  'home',
  'timetable',
  'attendance',
  'friends',
  'profile',
  'subjects',
  'academic-calendar',
  'faculty-directory',
  'notifications',
  'my-details',
  'section-picker',
  'privacy-permissions',
  'subject-detail',
  'course-materials',
  'syllabus-view',
  'reg-option-forms',
  'foreign-languages',
  'branch-curriculum',
  'faculty-detail',
  'department-faculty',
  'timetable-week',
  'section-timetable',
  'free-slots',
  'attendance-subjects',
  'attendance-weekly',
  'attendance-calculator',
  'term-schedule',
  'exam-schedule',
  'holidays-calendar',
  'classmate-profile',
  'help-support',
  'token-verify',
  'study-hub',
  'pyq-categories',
  'pyq-subject',
  'pyq-exam',
  'pyq-viewer',
  'pyq-search',
  'pyq-bookmarks',
  'study-materials',
  'admin-dashboard',
  'admin-upload',
  'admin-ocr-review',
  'admin-question-review',
  'admin-pyq-manage',
  'admin-subjects',
  'admin-data-import',
  'fees-hub',
  'assessment-hub',
  'student-services',
];

const ENTRY_SCREENS: ScreenName[] = ['splash', 'onboarding', 'login'];

function AppShell() {
  const [kluDb, setKluDb] = useState<KluDatabase | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);
  const [screen, setScreen] = useState<ScreenName>('splash');
  const [, setHistory] = useState<ScreenName[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingGoogleUser, setPendingGoogleUser] = useState<{
    uid: string;
    email?: string | null;
    displayName?: string | null;
    photoUrl?: string | null;
  } | null>(null);

  const [appData, setAppData] = useState<KluAppData | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [selectedFaculty, setSelectedFaculty] = useState<FacultyDirectoryEntry | null>(null);
  const [selectedClassmate, setSelectedClassmate] = useState<StudentDirectoryRecord | null>(null);
  const [selectedPaper, setSelectedPaper] = useState<PyqPaper | null>(null);

  const hydrateStudentSession = useCallback(
    (
      db: KluDatabase,
      student: StudentDirectoryRecord,
      googleMeta?: {
        uid: string;
        email?: string | null;
        photoUrl?: string | null;
      } | null,
    ) => {
      const existing = loadStudentLocalData(student.regNo, db);
      const base =
        existing ??
        createInitialDataFromStudent(db, student, {
          ...(googleMeta
            ? {
                uid: googleMeta.uid,
                email: googleMeta.email ?? undefined,
                photoUrl: googleMeta.photoUrl ?? undefined,
              }
            : {}),
        });

      const merged: KluAppData = googleMeta
        ? {
            ...base,
            profile: {
              ...base.profile,
              uid: googleMeta.uid,
              email: googleMeta.email ?? base.profile.email,
              photoUrl: googleMeta.photoUrl ?? base.profile.photoUrl,
            },
          }
        : base;

      setAppData(merged);
      saveStudentLocalData(merged);
      setActiveRegNoSession(student.regNo);
      setPendingGoogleUser(null);

      if (googleMeta) {
        void persistProfileAndPermissions(
          merged.profile,
          merged.subjects,
          merged.timetable,
        ).catch(() => {
          // Non-fatal offline/rule sync fallback
        });
      }
      return merged;
    },
    [],
  );

  useEffect(() => {
    let active = true;
    if (typeof navigator === 'undefined' || navigator.onLine) {
      void testConnection();
    }

    loadKluDatabase()
      .then((db) => {
        if (!active) return;
        setKluDb(db);
        const savedReg = getActiveRegNoSession();
        if (savedReg) {
          const found = findStudentByRegNo(db, savedReg);
          if (found) {
            hydrateStudentSession(db, found);
          } else {
            clearActiveRegNoSession();
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setDbError(err instanceof Error ? err.message : 'Unable to load KLU Buddy database.');
      });

    return () => {
      active = false;
    };
  }, [hydrateStudentSession]);

  useEffect(() => {
    if (!kluDb) return;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const verifiedAdmin = await checkIsVerifiedAdmin(firebaseUser);
        setIsAdmin(verifiedAdmin);
        try {
          const linkedReg = await fetchLinkedFirebaseRegNo(firebaseUser.uid);
          const sessionReg = linkedReg || getActiveRegNoSession();
          if (sessionReg) {
            const student = findStudentByRegNo(kluDb, sessionReg);
            if (student) {
              hydrateStudentSession(kluDb, student, {
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                photoUrl: firebaseUser.photoURL,
              });
              setScreen((curr) =>
                ENTRY_SCREENS.includes(curr) ? 'home' : curr,
              );
              setAuthReady(true);
              return;
            }
          }

          setPendingGoogleUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoUrl: firebaseUser.photoURL,
          });
        } catch {
          const sessionReg = getActiveRegNoSession();
          if (sessionReg) {
            const student = findStudentByRegNo(kluDb, sessionReg);
            if (student) {
              hydrateStudentSession(kluDb, student, {
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                photoUrl: firebaseUser.photoURL,
              });
            }
          } else {
            setPendingGoogleUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
              photoUrl: firebaseUser.photoURL,
            });
          }
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [kluDb, hydrateStudentSession]);

  useEffect(() => {
    const handleOnlineSync = () => {
      if (!appData) return;
      void persistProfileAndPermissions(
        appData.profile,
        appData.subjects,
        appData.timetable,
      ).catch(() => {
        // Non-fatal retry
      });
    };
    window.addEventListener('online', handleOnlineSync);
    return () => window.removeEventListener('online', handleOnlineSync);
  }, [appData]);

  const handleSplashFinish = useCallback(() => {
    if (!kluDb) return;
    const activeReg = getActiveRegNoSession();
    const validStudent = activeReg ? findStudentByRegNo(kluDb, activeReg) : null;
    if (appData || validStudent) {
      if (!appData && validStudent) {
        hydrateStudentSession(kluDb, validStudent);
      }
      setScreen('home');
    } else if (pendingGoogleUser) {
      setScreen('login');
    } else {
      setScreen('onboarding');
    }
  }, [appData, hydrateStudentSession, kluDb, pendingGoogleUser]);

  const navigate = useCallback(
    (next: ScreenName) => {
      if (next !== screen) {
        setHistory((prev) => [...prev.slice(-14), screen]);
        setScreen(next);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    },
    [screen],
  );

  const goBack = useCallback(() => {
    if (!appData) {
      setScreen('login');
      return;
    }
    setHistory((prev) => {
      const nextHist = [...prev];
      while (nextHist.length > 0) {
        const candidate = nextHist.pop()!;
        if (candidate !== screen && !ENTRY_SCREENS.includes(candidate)) {
          setScreen(candidate);
          return nextHist;
        }
      }
      setScreen('home');
      return [];
    });
  }, [appData, screen]);

  const handleRegNoLogin = useCallback(
    (regNo: string) => {
      if (!kluDb) return;
      setAuthError(null);
      const student = findStudentByRegNo(kluDb, regNo);
      if (!student) {
        setAuthError(`Student ID "${regNo}" was not found in the official Y26 database.`);
        return;
      }

      const googleMeta = pendingGoogleUser
        ? {
            uid: pendingGoogleUser.uid,
            email: pendingGoogleUser.email,
            photoUrl: pendingGoogleUser.photoUrl,
          }
        : auth.currentUser
        ? {
            uid: auth.currentUser.uid,
            email: auth.currentUser.email,
            photoUrl: auth.currentUser.photoURL,
          }
        : null;

      hydrateStudentSession(kluDb, student, googleMeta);
      setHistory([]);
      setScreen('home');
    },
    [hydrateStudentSession, kluDb, pendingGoogleUser],
  );

  const handleGoogleLogin = async () => {
    if (!kluDb) return;
    setAuthError(null);
    setIsAuthenticating(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        const verifiedAdmin = await checkIsVerifiedAdmin(result.user);
        setIsAdmin(verifiedAdmin);
        let linkedReg: string | null = null;
        try {
          linkedReg = await fetchLinkedFirebaseRegNo(result.user.uid);
        } catch {
          linkedReg = null;
        }
        const candidateReg = linkedReg || getActiveRegNoSession();
        const student = candidateReg ? findStudentByRegNo(kluDb, candidateReg) : null;
        if (student) {
          hydrateStudentSession(kluDb, student, {
            uid: result.user.uid,
            email: result.user.email,
            photoUrl: result.user.photoURL,
          });
          setHistory([]);
          setScreen((curr) => (curr.startsWith('admin-') ? curr : 'home'));
        } else {
          setPendingGoogleUser({
            uid: result.user.uid,
            email: result.user.email,
            displayName: result.user.displayName,
            photoUrl: result.user.photoURL,
          });
        }
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to complete Google sign-in.';
      if (message.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed before completing.');
      } else {
        setAuthError(
          'Google popup could not open here. Please sign in directly using your Student ID (Reg.No.) above.',
        );
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleCancelPendingGoogle = async () => {
    setPendingGoogleUser(null);
    setIsAdmin(false);
    if (auth.currentUser) {
      try {
        await signOut(auth);
      } catch {
        // Ignore
      }
    }
  };

  const handleLogout = async () => {
    clearActiveRegNoSession();
    setAppData(null);
    setSelectedSubject(null);
    setSelectedFaculty(null);
    setSelectedClassmate(null);
    setSelectedPaper(null);
    setPendingGoogleUser(null);
    setIsAdmin(false);
    setDrawerOpen(false);
    setHistory([]);
    if (auth.currentUser) {
      try {
        await signOut(auth);
      } catch {
        // Ignore
      }
    }
    setScreen('login');
  };

  const commitAppData = useCallback((next: KluAppData) => {
    setAppData(next);
    saveStudentLocalData(next);
    void persistProfileAndPermissions(
      next.profile,
      next.subjects,
      next.timetable,
    ).catch(() => {
      // Non-fatal offline/local fallback
    });
  }, []);

  const handleUpdateProfile = (nextProfile: UserProfile) => {
    if (!appData) return;
    commitAppData({ ...appData, profile: nextProfile });
  };

  const handleSelectSection = (section: SectionOffering) => {
    if (!appData || !kluDb) return;
    const nextProfile: UserProfile = {
      ...appData.profile,
      section: section.section,
      cluster: deriveClusterFromSection(section.section),
      selectedSectionId: section.id,
      studentType: section.studentType,
    };
    const nextSubjects = deriveSubjectsForStudent(
      kluDb,
      nextProfile.branch,
      nextProfile.program,
      section.id,
      appData.subjects,
    );
    const nextTimetable = getSectionTimetableSlots(kluDb, section, nextProfile.branch);
    commitAppData({
      ...appData,
      profile: nextProfile,
      subjects: nextSubjects,
      timetable: nextTimetable,
    });
  };

  const handleResetPersonalTimetable = () => {
    if (!appData || !kluDb) return;
    const mapped = getStudentTimetableRecord(kluDb, {
      regNo: appData.profile.regNo,
      branch: appData.profile.branch,
      program: appData.profile.program,
    });
    if (!mapped) return;
    const nextProfile: UserProfile = {
      ...appData.profile,
      section: mapped.primarySection,
      cluster: deriveClusterFromSection(mapped.primarySection),
      selectedSectionId: null,
      studentType: 'Day Scholars',
    };
    const nextSubjects = deriveSubjectsForStudent(
      kluDb,
      nextProfile.branch,
      nextProfile.program,
      null,
      appData.subjects,
      mapped,
    );
    commitAppData({
      ...appData,
      profile: nextProfile,
      subjects: nextSubjects,
      timetable: mapped.slots,
    });
  };

  const handleUpdateSubjectCounts = (
    subjectId: string,
    presentCount: number,
    absentCount: number,
  ) => {
    if (!appData) return;
    const nextSubjects = appData.subjects.map((s) =>
      s.id === subjectId ? { ...s, presentCount, absentCount } : s,
    );
    commitAppData({ ...appData, subjects: nextSubjects });
    if (selectedSubject?.id === subjectId) {
      setSelectedSubject({ ...selectedSubject, presentCount, absentCount });
    }
  };

  const handleAddFriend = (student: StudentDirectoryRecord) => {
    if (!appData || !kluDb) return;
    if (appData.friends.some((f) => f.friendRegNo === student.regNo)) return;
    const localFriend = loadStudentLocalData(student.regNo, kluDb);
    const friendTt = getStudentTimetableRecord(kluDb, student);
    const resolvedSection =
      localFriend?.profile.section ?? friendTt?.primarySection ?? null;
    const resolvedAttendance = localFriend
      ? computeOverallAttendance(localFriend.subjects)
      : null;

    const newFriend: FriendRecord = {
      id: `fr-${student.regNo}`,
      friendRegNo: student.regNo,
      name: student.name,
      branch: student.branch,
      program: student.program,
      tokenNumber: student.tokenNumber,
      yearBatch: student.batch,
      section: resolvedSection,
      overallAttendance: resolvedAttendance,
      statusTone:
        resolvedAttendance !== null
          ? resolvedAttendance >= 80
            ? 'green'
            : 'amber'
          : 'neutral',
    };
    commitAppData({
      ...appData,
      friends: [newFriend, ...appData.friends],
    });
  };

  const handleRemoveFriend = (friendRegNo: string) => {
    if (!appData) return;
    commitAppData({
      ...appData,
      friends: appData.friends.filter(
        (f) => f.friendRegNo.toUpperCase() !== friendRegNo.toUpperCase(),
      ),
    });
  };

  const handleMarkNotificationRead = (notifId: string) => {
    if (!appData) return;
    commitAppData({
      ...appData,
      notifications: appData.notifications.map((n) =>
        n.id === notifId ? { ...n, unread: false } : n,
      ),
    });
  };

  const handleMarkAllNotificationsRead = () => {
    if (!appData) return;
    commitAppData({
      ...appData,
      notifications: appData.notifications.map((n) => ({ ...n, unread: false })),
    });
  };

  if (dbError) {
    return (
      <div className="min-h-dvh w-full bg-[#F5F7FA] flex items-center justify-center p-6">
        <div className="max-w-[420px] bg-white rounded-3xl p-6 border border-[#236CA9]/15 text-center space-y-3">
          <h1 className="font-display text-[18px] font-bold text-[#236CA9]">
            Unable to Load KLEF Database
          </h1>
          <p className="text-[13px] text-[#5E6D7E]">{dbError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-10 px-6 rounded-full bg-[#236CA9] text-white text-[13px] font-semibold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!kluDb || !authReady || screen === 'splash') {
    return (
      <div className="min-h-dvh w-full bg-white overflow-x-hidden">
        <SplashScreen onFinish={handleSplashFinish} />
      </div>
    );
  }

  if (screen === 'onboarding') {
    return (
      <div className="min-h-dvh w-full bg-white overflow-x-hidden">
        <OnboardingScreen
          onComplete={() => setScreen(appData ? 'home' : 'login')}
        />
      </div>
    );
  }

  // Pre-login Token Verification lookup
  if (screen === 'token-verify' && !appData) {
    return (
      <div className="min-h-dvh w-full bg-[#F5F7FA] overflow-x-hidden">
        <div className="max-w-[1160px] mx-auto lg:px-8 lg:py-5">
          <TokenVerifyScreen
            kluDb={kluDb}
            onBack={() => setScreen('login')}
            onSelectForLogin={(regNo) => {
              handleRegNoLogin(regNo);
            }}
          />
        </div>
      </div>
    );
  }

  if (screen === 'login' || !appData) {
    return (
      <div className="min-h-dvh w-full bg-white overflow-x-hidden">
        <LoginScreen
          kluDb={kluDb}
          pendingGoogleUser={pendingGoogleUser}
          onRegNoLogin={handleRegNoLogin}
          onGoogleLogin={handleGoogleLogin}
          onCancelPendingGoogle={() => {
            void handleCancelPendingGoogle();
          }}
          isAuthenticating={isAuthenticating}
          authError={authError}
        />
      </div>
    );
  }

  const todayDay = getCurrentDayOfWeek();
  const todayClasses = todayDay
    ? appData.timetable
        .filter((t) => t.dayOfWeek === todayDay)
        .sort((a, b) => a.sortOrder - b.sortOrder)
    : [];

  const unreadCount = appData.notifications.filter((n) => n.unread).length;
  const showBottomNav = BOTTOM_NAV_SCREENS.includes(screen);

  return (
    <>
      <div className="min-h-dvh w-full bg-[#F5F7FA] flex flex-col lg:flex-row overflow-x-clip">
        <DesktopSidebar
          activeScreen={screen}
          profile={appData.profile}
          unreadCount={unreadCount}
          isAdmin={isAdmin}
          onNavigate={navigate}
          onLogout={() => {
            void handleLogout();
          }}
        />

        <MobileDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          profile={appData.profile}
          isAdmin={isAdmin}
          onNavigate={navigate}
          onLogout={() => {
            void handleLogout();
          }}
        />

        <main
          className={`flex-1 min-w-0 flex flex-col ${
            showBottomNav ? 'pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-0' : ''
          }`}
        >
          <div className="flex-1 w-full max-w-[1160px] mx-auto lg:px-8 lg:py-5 flex flex-col">
          {screen === 'home' && (
            <HomeScreen
              profile={appData.profile}
              subjects={appData.subjects}
              todayClasses={todayClasses}
              unreadCount={unreadCount}
              onOpenDrawer={() => setDrawerOpen(true)}
              onNavigate={navigate}
            />
          )}

          {(screen === 'study-hub' ||
            screen === 'pyq-categories' ||
            screen === 'pyq-subject' ||
            screen === 'pyq-exam' ||
            screen === 'pyq-viewer' ||
            screen === 'pyq-search' ||
            screen === 'pyq-bookmarks' ||
            screen === 'study-materials') && (
            <StudyHubScreens
              screen={screen}
              profile={appData.profile}
              isAdmin={isAdmin}
              selectedPaper={selectedPaper}
              onSelectPaper={setSelectedPaper}
              onNavigate={navigate}
              onBack={goBack}
            />
          )}

          {(screen === 'admin-dashboard' ||
            screen === 'admin-upload' ||
            screen === 'admin-ocr-review' ||
            screen === 'admin-question-review' ||
            screen === 'admin-pyq-manage' ||
            screen === 'admin-subjects' ||
            screen === 'admin-data-import') && (
            <AdminDashboardScreens
              kluDb={kluDb}
              screen={screen}
              isAdmin={isAdmin}
              onGoogleLogin={handleGoogleLogin}
              onNavigate={navigate}
              onBack={goBack}
            />
          )}

          {(screen === 'fees-hub' ||
            screen === 'assessment-hub' ||
            screen === 'student-services') && (
            <CampusServicesScreens
              kluDb={kluDb}
              screen={screen}
              profile={appData.profile}
              isAdmin={isAdmin}
              onNavigate={navigate}
              onBack={goBack}
            />
          )}

          {screen === 'token-verify' && (
            <TokenVerifyScreen
              kluDb={kluDb}
              onBack={goBack}
              onOpenClassmate={(student) => {
                setSelectedClassmate(student);
                navigate('classmate-profile');
              }}
            />
          )}

          {(screen === 'profile' ||
            screen === 'my-details' ||
            screen === 'section-picker' ||
            screen === 'privacy-permissions') && (
            <ProfileScreens
              kluDb={kluDb}
              screen={screen}
              profile={appData.profile}
              onNavigate={navigate}
              onBack={goBack}
              onUpdateProfile={handleUpdateProfile}
              onSelectSection={handleSelectSection}
              onLogout={() => {
                void handleLogout();
              }}
            />
          )}

          {(screen === 'subjects' ||
            screen === 'subject-detail' ||
            screen === 'course-materials' ||
            screen === 'syllabus-view' ||
            screen === 'reg-option-forms' ||
            screen === 'foreign-languages' ||
            screen === 'branch-curriculum') && (
            <SubjectsAndCurriculumScreens
              kluDb={kluDb}
              screen={screen}
              profile={appData.profile}
              subjects={appData.subjects}
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
              onUpdateSubjectCounts={handleUpdateSubjectCounts}
              onNavigate={navigate}
              onBack={goBack}
            />
          )}

          {(screen === 'faculty-directory' ||
            screen === 'faculty-detail' ||
            screen === 'department-faculty') && (
            <FacultyScreens
              kluDb={kluDb}
              screen={screen}
              selectedFaculty={selectedFaculty}
              onSelectFaculty={setSelectedFaculty}
              onNavigate={navigate}
              onBack={goBack}
            />
          )}

          {(screen === 'timetable' ||
            screen === 'timetable-week' ||
            screen === 'section-timetable' ||
            screen === 'free-slots') && (
            <TimetableScreens
              kluDb={kluDb}
              screen={screen}
              profile={appData.profile}
              subjects={appData.subjects}
              timetable={appData.timetable}
              onSelectSection={handleSelectSection}
              onResetPersonalTimetable={handleResetPersonalTimetable}
              onNavigate={navigate}
              onBack={goBack}
            />
          )}

          {(screen === 'attendance' ||
            screen === 'attendance-subjects' ||
            screen === 'attendance-weekly' ||
            screen === 'attendance-calculator') && (
            <AttendanceScreens
              kluDb={kluDb}
              screen={screen}
              profile={appData.profile}
              subjects={appData.subjects}
              friends={appData.friends}
              onUpdateSubjectCounts={handleUpdateSubjectCounts}
              onOpenClassmate={(student) => {
                setSelectedClassmate(student);
                navigate('classmate-profile');
              }}
              onNavigate={navigate}
              onBack={goBack}
            />
          )}

          {(screen === 'academic-calendar' ||
            screen === 'term-schedule' ||
            screen === 'exam-schedule' ||
            screen === 'holidays-calendar' ||
            screen === 'notifications') && (
            <CalendarAndAlertsScreens
              kluDb={kluDb}
              screen={screen}
              notifications={appData.notifications}
              onMarkRead={handleMarkNotificationRead}
              onMarkAllRead={handleMarkAllNotificationsRead}
              onNavigate={navigate}
              onBack={goBack}
            />
          )}

          {(screen === 'friends' ||
            screen === 'classmate-profile' ||
            screen === 'help-support') && (
            <FriendsAndSupportScreens
              kluDb={kluDb}
              screen={screen}
              profile={appData.profile}
              userTimetable={appData.timetable}
              friends={appData.friends}
              selectedClassmate={selectedClassmate}
              onSelectClassmate={setSelectedClassmate}
              onAddFriend={handleAddFriend}
              onRemoveFriend={handleRemoveFriend}
              onUpdateProfile={handleUpdateProfile}
              onNavigate={navigate}
              onBack={goBack}
            />
          )}
          </div>
        </main>
      </div>

      {showBottomNav && <BottomNav activeScreen={screen} onNavigate={navigate} />}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
      <OfflineIndicator />
    </ErrorBoundary>
  );
}
