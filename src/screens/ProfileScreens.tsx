import { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  GraduationCap,
  HelpCircle,
  IdCard,
  Layers,
  Link2,
  LogOut,
  Mail,
  Pencil,
  Shield,
  Sliders,
  User,
  Users,
} from 'lucide-react';
import {
  BottomCornerWave,
  CardWaveAccent,
  StudentAvatar,
} from '../components/BrandMark';
import { ClusterSectionPicker } from '../components/ClusterSectionPicker';
import { PageHeader } from '../components/PageHeader';
import { PWAInstallButton } from '../components/PWAInstallBanner';
import {
  deriveClusterFromSection,
  getSectionTimetableSlots,
  type KluDatabase,
} from '../services/kluDatabase';
import type {
  ClassmatePermissions,
  ScreenName,
  SectionOffering,
  UserProfile,
} from '../types/klu';

interface ProfileHubProps {
  kluDb: KluDatabase;
  screen: 'profile' | 'my-details' | 'section-picker' | 'privacy-permissions';
  profile: UserProfile;
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
  onUpdateProfile: (next: UserProfile) => void;
  onSelectSection: (section: SectionOffering) => void;
  onLogout: () => void;
}

export function ProfileScreens({
  kluDb,
  screen,
  profile,
  onNavigate,
  onBack,
  onUpdateProfile,
  onSelectSection,
  onLogout,
}: ProfileHubProps) {
  const [pendingConfirmSection, setPendingConfirmSection] = useState<SectionOffering | null>(null);
  const resolvedCluster = profile.cluster || deriveClusterFromSection(profile.section);

  // MY DETAILS matching image_bd53a301.png ("Complete / My Profile Details" form-card stack)
  if (screen === 'my-details') {
    const fields = [
      { label: 'Full Name', value: profile.name, icon: User },
      { label: 'Registration Number', value: profile.regNo, icon: IdCard },
      { label: 'Branch & Program', value: `B.Tech ${profile.branch} (${profile.program})`, icon: GraduationCap },
      { label: 'Batch & Academic Year', value: `${profile.yearBatch} (${profile.academicYear})`, icon: Calendar },
      { label: 'Cluster', value: resolvedCluster || 'Not Available', icon: Layers },
      { label: 'Section', value: profile.section || 'Not Available', icon: Users },
      {
        label: 'University Email',
        value: profile.email || 'Not Available',
        icon: Mail,
      },
    ];

    return (
      <div className="flex-1 bg-white lg:bg-[#F5F7FA] flex flex-col justify-between">
        <div>
          <PageHeader
            variant="wave-brand"
            title="My Profile Details"
            subtitle="Verified Y26 Trimester-02 student record"
            onBack={onBack}
          />

          <div className="px-4 lg:px-0 space-y-4 max-w-[680px] mx-auto pb-6">
            {/* Avatar with crimson edit pencil badge matching image_bd53a301.png */}
            <div className="flex justify-center pt-1">
              <div className="relative inline-flex">
                <StudentAvatar
                  photoUrl={profile.photoUrl}
                  name={profile.name}
                  sizeClass="w-24 h-24 ring-4 ring-[#EAF5FF]"
                />
                <button
                  type="button"
                  aria-label="Update Section"
                  onClick={() => onNavigate('section-picker')}
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#236CA9] text-white border-2 border-white flex items-center justify-center shadow-sm"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Stacked icon-prefixed detail cards matching image_bd53a301.png */}
            <div className="space-y-2.5">
              {fields.map(({ label, value, icon: Icon }) => (
                <div
                  key={label}
                  className="rounded-[18px] bg-[#F5F7FA] lg:bg-white border border-black/[0.06] shadow-[0_2px_10px_rgba(0,0,0,0.03)] px-4 py-2.5 flex items-center gap-3.5"
                >
                  <Icon className="w-5 h-5 text-[#4B5563] shrink-0" strokeWidth={1.9} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium text-[#6B7280] leading-tight">
                      {label}
                    </p>
                    <p className="font-display text-[14.5px] font-bold text-[#202A35] truncate tabular-nums mt-0.5">
                      {value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('section-picker')}
              className="w-full h-12 rounded-full bg-[#236CA9] hover:bg-[#1B5587] text-white font-display font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(35,108,169,0.28)] active:scale-[0.98] transition-all"
            >
              <span>{profile.section ? 'Update Section Selection' : 'Select My Section'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:hidden">
          <BottomCornerWave />
        </div>
      </div>
    );
  }

  if (screen === 'section-picker') {
    const confirmCluster = pendingConfirmSection
      ? deriveClusterFromSection(pendingConfirmSection.section)
      : null;
    const confirmSlotCount = pendingConfirmSection
      ? getSectionTimetableSlots(kluDb, pendingConfirmSection, profile.branch).length
      : 0;

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          title="Cluster & Section Selection"
          subtitle={`B.Tech ${profile.branch} (${profile.program}) · Dynamic Weekly Timetable`}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          <div className="rounded-2xl bg-[#EAF5FF]/75 border border-[#236CA9]/15 px-4 py-3 text-[12px] text-[#184F80]">
            First select your <strong>Cluster</strong> (e.g. S9–S16), then choose your <strong>Section</strong>. Your subjects, faculty, and Monday–Saturday weekly timetable update automatically.
          </div>

          <ClusterSectionPicker
            kluDb={kluDb}
            profile={profile}
            onSelectSection={(sec) => setPendingConfirmSection(sec)}
          />
        </div>

        {pendingConfirmSection && (
          <div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
            onClick={() => setPendingConfirmSection(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[440px] bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-xl space-y-3"
            >
              <div className="flex items-center gap-2">
                {confirmCluster && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[11px] font-extrabold">
                    Cluster {confirmCluster}
                  </span>
                )}
                <span className="px-2.5 py-0.5 rounded-full bg-[#F5F7FA] border border-black/[0.06] text-[11px] font-bold text-[#374151]">
                  {pendingConfirmSection.studentType}
                </span>
              </div>
              <h3 className="font-display text-[17px] font-bold text-[#202A35]">
                Switch to Section {pendingConfirmSection.section}?
              </h3>
              <p className="text-[12.5px] text-[#4B5563]">
                Assigning <strong>{pendingConfirmSection.section}</strong> for{' '}
                <strong className="tabular-nums">{profile.regNo}</strong> automatically updates your faculty list
                {confirmSlotCount > 0
                  ? ` and loads ${confirmSlotCount} verified Monday–Saturday timetable slots.`
                  : '. Note: hourly room & time schedule for this section is currently Not Available.'}
              </p>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingConfirmSection(null)}
                  className="h-10 rounded-full border border-black/10 text-[13px] font-semibold text-[#4B5563]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSection(pendingConfirmSection);
                    setPendingConfirmSection(null);
                    onBack();
                  }}
                  className="h-10 rounded-full bg-[#236CA9] text-white text-[13px] font-semibold"
                >
                  Confirm &amp; Load
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (screen === 'privacy-permissions') {
    const togglePerm = (key: keyof ClassmatePermissions) => {
      onUpdateProfile({
        ...profile,
        permissions: {
          ...profile.permissions,
          [key]: !profile.permissions[key],
        },
      });
    };

    const rows: { key: keyof ClassmatePermissions; title: string; desc: string }[] = [
      {
        key: 'allowProfileView',
        title: 'Allow Classmates to View My Profile',
        desc: 'Lets verified Y26 students look up your Name, Branch and Program.',
      },
      {
        key: 'allowSectionView',
        title: 'Share My Selected Section',
        desc: 'Shows your Trimester-02 Section and assigned courses to classmates.',
      },
      {
        key: 'allowTimetableView',
        title: 'Share My Timetable',
        desc: 'Allows classmates to see your class schedule (when available).',
      },
      {
        key: 'allowAttendanceView',
        title: 'Share My Attendance Percentage',
        desc: 'Shows your logged attendance % in the Classmates comparison tab.',
      },
    ];

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          title="Classmate Permissions"
          subtitle="Control what fellow KLU students can view"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-3 max-w-[680px]">
          <div className="bg-white rounded-3xl shadow-[0_2px_12px_rgba(0,0,0,0.04)] border border-black/[0.03] divide-y divide-black/[0.05] overflow-hidden">
            {rows.map((r) => {
              const enabled = profile.permissions[r.key];
              return (
                <div key={r.key} className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-display text-[14px] font-bold text-[#202A35]">
                      {r.title}
                    </p>
                    <p className="text-[12px] text-[#6B7280] mt-0.5">{r.desc}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={r.title}
                    onClick={() => togglePerm(r.key)}
                    className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                      enabled ? 'bg-[#236CA9]' : 'bg-[#D1D5DB]'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                        enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
          <p className="text-[11.5px] text-[#6B7280] px-1">
            Permissions are applied immediately to classmate views and synced when linked with Google Auth.
          </p>
        </div>
      </div>
    );
  }

  // PROFILE HUB matching image_1383fc5a.png
  return (
    <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
      <PageHeader
        title="Profile"
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            aria-label="Edit Details"
            onClick={() => onNavigate('my-details')}
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#236CA9] hover:bg-[#EAF5FF]"
          >
            <Pencil className="w-5 h-5" />
          </button>
        }
      />

      <div className="px-4 lg:px-0 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Hero Profile Card with Pink Gradient + Top-Left & Bottom-Right Waves matching image_1383fc5a.png */}
        <section className="lg:col-span-5 relative overflow-hidden bg-gradient-to-br from-[#EAF5FF] via-white to-[#F2F8FF] rounded-[26px] p-6 shadow-[0_6px_22px_rgba(0,0,0,0.05)] border border-black/[0.03] flex flex-col items-center text-center">
          {/* Top-left subtle pink wave */}
          <svg
            viewBox="0 0 180 80"
            className="absolute top-0 left-0 w-32 h-16 pointer-events-none select-none opacity-80"
            aria-hidden="true"
          >
            <path d="M0,0 L180,0 C115,15 70,55 0,72 Z" fill="#D7ECFF" />
          </svg>
          {/* Bottom-right crimson layered wave */}
          <CardWaveAccent
            tone="crimson"
            className="absolute right-0 bottom-0 w-[150px] h-[68px]"
          />

          <div className="relative z-10 flex flex-col items-center">
            <StudentAvatar
              photoUrl={profile.photoUrl}
              name={profile.name}
              sizeClass="w-24 h-24 ring-4 ring-white shadow-sm"
            />
            <h2 className="mt-3.5 font-display text-[19px] font-extrabold text-[#202A35]">
              {profile.name}
            </h2>
            <p className="text-[13px] font-medium text-[#4B5563] mt-0.5 tabular-nums">
              B.Tech {profile.branch} ({profile.program}) · {profile.yearBatch}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[11px] font-extrabold tabular-nums">
                Reg No: {profile.regNo}
              </span>
              {resolvedCluster && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#202A35] text-white text-[11px] font-bold">
                  Cluster {resolvedCluster}
                </span>
              )}
              {profile.section && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold">
                  Section: {profile.section}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Stacked Individual Action Cards matching image_1383fc5a.png */}
        <section className="lg:col-span-7 space-y-2.5">
          <PWAInstallButton variant="card" />

          <button
            type="button"
            onClick={() => onNavigate('my-details')}
            className="w-full bg-white rounded-[18px] px-4 py-3.5 shadow-[0_3px_12px_rgba(0,0,0,0.04)] border border-black/[0.03] flex items-center justify-between gap-3 text-left hover:bg-[#F5FAFF] transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <User className="w-5 h-5 text-[#4A9DE3] shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-[14.5px] font-extrabold text-[#202A35]">
                  My Details
                </p>
                <p className="text-[11.5px] text-[#6B7280] truncate">
                  View your official personal &amp; academic information
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('help-support')}
            className="w-full bg-white rounded-[18px] px-4 py-3.5 shadow-[0_3px_12px_rgba(0,0,0,0.04)] border border-black/[0.03] flex items-center justify-between gap-3 text-left hover:bg-[#F5FAFF] transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <Link2 className="w-5 h-5 text-[#4A9DE3] shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-[14.5px] font-extrabold text-[#202A35]">
                  KLU ERP Integration
                </p>
                <p className="text-[11.5px] text-[#6B7280] truncate">
                  Student ID verification &amp; 13 uploaded PDFs
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-[11.5px] font-bold shrink-0 ${
                profile.erpConnected ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-[#EAF5FF] text-[#236CA9]'
              }`}
            >
              {profile.erpConnected ? 'Connected' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('section-picker')}
            className="w-full bg-white rounded-[18px] px-4 py-3.5 shadow-[0_3px_12px_rgba(0,0,0,0.04)] border border-black/[0.03] flex items-center justify-between gap-3 text-left hover:bg-[#F5FAFF] transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <Sliders className="w-5 h-5 text-[#4A9DE3] shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-[14.5px] font-extrabold text-[#202A35]">
                  Cluster &amp; Section Selection
                </p>
                <p className="text-[11.5px] text-[#6B7280] truncate">
                  {resolvedCluster ? `Cluster ${resolvedCluster} · ` : ''}
                  Section: {profile.section || 'Not Set (Tap to select)'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('privacy-permissions')}
            className="w-full bg-white rounded-[18px] px-4 py-3.5 shadow-[0_3px_12px_rgba(0,0,0,0.04)] border border-black/[0.03] flex items-center justify-between gap-3 text-left hover:bg-[#F5FAFF] transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <Shield className="w-5 h-5 text-[#4A9DE3] shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-[14.5px] font-extrabold text-[#202A35]">
                  Classmate Privacy Permissions
                </p>
                <p className="text-[11.5px] text-[#6B7280] truncate">
                  Control profile, timetable &amp; attendance visibility
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('help-support')}
            className="w-full bg-white rounded-[18px] px-4 py-3.5 shadow-[0_3px_12px_rgba(0,0,0,0.04)] border border-black/[0.03] flex items-center justify-between gap-3 text-left hover:bg-[#F5FAFF] transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <HelpCircle className="w-5 h-5 text-[#4A9DE3] shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-[14.5px] font-extrabold text-[#202A35]">
                  App Settings &amp; Audit
                </p>
                <p className="text-[11.5px] text-[#6B7280] truncate">
                  Attendance goal, zero-dummy guarantee
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
          </button>

          {/* Soft-Pink Logout Card matching image_1383fc5a.png */}
          <button
            type="button"
            onClick={onLogout}
            className="w-full bg-[#EAF5FF] hover:bg-[#CFE7FD]/70 rounded-[18px] px-4 py-3.5 border border-[#D7ECFF] flex items-center justify-between gap-3 text-left transition-colors"
          >
            <span className="flex items-center gap-3.5 font-display text-[15px] font-extrabold text-[#236CA9]">
              <LogOut className="w-5 h-5 text-[#236CA9]" />
              Logout / Switch Student ID
            </span>
            <ChevronRight className="w-4 h-4 text-[#236CA9]" />
          </button>
        </section>
      </div>
    </div>
  );
}
