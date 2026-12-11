import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BedDouble,
  Building2,
  Bus,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  IdCard,
  Info,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { StudentAvatar } from '../components/BrandMark';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { PageHeader } from '../components/PageHeader';
import type { KluDatabase } from '../services/kluDatabase';
import { fetchCampusDatasets } from '../services/pyqService';
import type {
  CampusDatasetRecord,
  ScreenName,
  UserProfile,
} from '../types/klu';

interface CampusServicesScreensProps {
  kluDb: KluDatabase;
  screen: 'fees-hub' | 'assessment-hub' | 'student-services';
  profile: UserProfile;
  isAdmin: boolean;
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
}

type FeeCategory = 'All Fees' | 'Academic Fees' | 'Hostel Fees' | 'Transport Fees' | 'Miscellaneous Fees';
type AssessmentTab = 'Admit Card' | 'Exam Form' | 'Report Card' | 'Seating Plan';

const SERVICE_CARDS = [
  {
    id: 'convocation',
    title: 'Convocation',
    desc: 'Degree & convocation registration updates via KLEF Academic Office.',
    icon: GraduationCap,
  },
  {
    id: 'apply-id',
    title: 'Apply ID Card',
    desc: 'New student ID card issuance request & photo verification.',
    icon: IdCard,
  },
  {
    id: 'edit-id',
    title: 'Edit ID Card',
    desc: 'Request correction to name, blood group, or section details on ID card.',
    icon: FileText,
  },
  {
    id: 'device-id',
    title: 'App Device ID Update',
    desc: 'Reset bound mobile device ID for attendance & campus portal access.',
    icon: Smartphone,
  },
  {
    id: 'docs-cert',
    title: 'Documents & Certificate',
    desc: 'Bonafide certificate, fee structure letter & transcript requests.',
    icon: Award,
  },
] as const;

export function CampusServicesScreens({
  kluDb,
  screen,
  profile,
  isAdmin,
  onNavigate,
  onBack,
}: CampusServicesScreensProps) {
  const [feeCategory, setFeeCategory] = useState<FeeCategory>('All Fees');
  const [assessmentTab, setAssessmentTab] = useState<AssessmentTab>('Admit Card');
  const [activeServiceId, setActiveServiceId] = useState<string | null>(null);
  const [serviceNote, setServiceNote] = useState('');
  const [submittedRequests, setSubmittedRequests] = useState<
    { id: string; title: string; note: string; createdAt: string }[]
  >([]);

  const [datasets, setDatasets] = useState<CampusDatasetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    const targetType =
      screen === 'fees-hub'
        ? 'fees'
        : screen === 'assessment-hub'
        ? undefined
        : undefined;

    fetchCampusDatasets(targetType, isAdmin)
      .then((rows) => {
        if (!active) return;
        setDatasets(rows);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : 'Could not fetch imported campus records.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [screen, isAdmin]);

  const studentFeeRecords = useMemo(() => {
    const regUpper = profile.regNo.trim().toUpperCase();
    return datasets.filter((d) => {
      if (d.datasetType !== 'fees') return false;
      const matchesReg = !d.regNo || d.regNo.trim().toUpperCase() === regUpper;
      if (!matchesReg) return false;
      if (feeCategory === 'All Fees') return true;
      return (
        d.category.toLowerCase().includes(feeCategory.replace(' Fees', '').toLowerCase()) ||
        d.title.toLowerCase().includes(feeCategory.replace(' Fees', '').toLowerCase())
      );
    });
  }, [datasets, feeCategory, profile.regNo]);

  const examRecords = useMemo(() => {
    const regUpper = profile.regNo.trim().toUpperCase();
    return datasets.filter((d) => {
      if (d.datasetType !== 'exams' && d.datasetType !== 'seating') return false;
      if (d.regNo && d.regNo.trim().toUpperCase() !== regUpper) return false;
      if (assessmentTab === 'Seating Plan') return d.datasetType === 'seating';
      if (assessmentTab === 'Admit Card') {
        return d.datasetType === 'exams' && d.category.toLowerCase().includes('admit');
      }
      if (assessmentTab === 'Exam Form') {
        return d.datasetType === 'exams' && d.category.toLowerCase().includes('form');
      }
      return d.datasetType === 'exams' && d.category.toLowerCase().includes('report');
    });
  }, [datasets, assessmentTab, profile.regNo]);

  const officialCalendarExamEvents = useMemo(() => {
    return kluDb.calendar.terms.flatMap((term) =>
      term.academicEvents
        .filter((ev) => ev.category === 'SEM-IN' || ev.category === 'LAB' || ev.category === 'SEM-END')
        .map((ev) => ({
          termName: term.shortName,
          ...ev,
        })),
    );
  }, [kluDb.calendar.terms]);

  // --- 1. FEES HUB ---
  if (screen === 'fees-hub') {
    const feeTiles: { label: FeeCategory; sub?: string; icon: typeof CreditCard; tint: string }[] = [
      { label: 'All Fees', sub: '(Incl. Misc)', icon: Receipt, tint: 'bg-[#FFF5E6] text-[#D97706]' },
      { label: 'Academic Fees', icon: Building2, tint: 'bg-[#EAF5FF] text-[#236CA9]' },
      { label: 'Hostel Fees', icon: BedDouble, tint: 'bg-[#FFEAEA] text-[#DC2626]' },
      { label: 'Transport Fees', icon: Bus, tint: 'bg-[#FEF3C7] text-[#B45309]' },
      { label: 'Miscellaneous Fees', icon: FileSpreadsheet, tint: 'bg-[#E6F9EF] text-[#15803D]' },
    ];

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="Fees"
          subtitle={`KLEF Student Ledger • ${profile.regNo}`}
          onBack={onBack}
          rightSlot={
            <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-white border border-[#236CA9]/15 text-[11.5px] font-bold text-[#236CA9] tabular-nums">
              {profile.regNo}
            </span>
          }
        />

        {/* Blue Header Student Card matching Fees screenshot */}
        <div className="bg-gradient-to-b from-[#236CA9] via-[#3A8AD1] to-transparent px-4 pt-3 pb-4 lg:rounded-3xl lg:mx-0">
          <div className="bg-white rounded-[24px] p-4 shadow-[0_6px_22px_rgba(35,108,169,0.12)] border border-[#236CA9]/10">
            <div className="flex items-start gap-3.5">
              <StudentAvatar
                photoUrl={profile.photoUrl}
                name={profile.name}
                sizeClass="w-16 h-16"
                bordered
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div>
                  <p className="text-[11px] font-medium text-[#778391]">Admission / Student ID</p>
                  <p className="text-[14px] font-bold text-[#202A35] tabular-nums">{profile.regNo}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#778391]">Class</p>
                  <p className="text-[13px] font-semibold text-[#202A35] truncate">
                    B.Tech {profile.branch} | {profile.academicYear} ({profile.trimester})
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-3.5 pt-3 border-t border-[#236CA9]/10 grid grid-cols-3 gap-2 text-[12px]">
              <div>
                <p className="text-[11px] text-[#778391]">Section</p>
                <p className="font-bold text-[#202A35] truncate">
                  {profile.section || 'Not Set'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#778391]">Program</p>
                <p className="font-bold text-[#202A35] truncate">{profile.program}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#778391]">Batch</p>
                <p className="font-bold text-[#202A35] tabular-nums">{profile.yearBatch}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 lg:px-0 space-y-4">
          {/* 5 Fee Category Tiles matching screenshot #2 */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
            {feeTiles.map(({ label, sub, icon: Icon, tint }) => {
              const active = feeCategory === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setFeeCategory(label)}
                  className={`rounded-2xl bg-white p-3 flex flex-col items-center justify-center text-center gap-1.5 transition-all shadow-[0_2px_10px_rgba(35,108,169,0.05)] ${
                    active
                      ? 'border-2 border-[#236CA9] ring-2 ring-[#236CA9]/10'
                      : 'border border-[#236CA9]/10 hover:border-[#4A9DE3]'
                  }`}
                >
                  <span className={`w-11 h-11 rounded-full flex items-center justify-center ${tint}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[12px] font-bold text-[#202A35] leading-tight">
                    {label}
                  </span>
                  {sub && <span className="text-[10px] text-[#778391] leading-none">{sub}</span>}
                </button>
              );
            })}
          </div>

          {/* Fee Ledger Records */}
          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/10 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[15px] font-extrabold text-[#202A35]">
                {feeCategory} Ledger
              </h2>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('admin-data-import')}
                  className="text-[12px] font-bold text-[#236CA9] hover:underline"
                >
                  Import CSV/XLSX
                </button>
              )}
            </div>

            {loading ? (
              <div className="py-8 text-center text-[13px] text-[#778391] flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-[#236CA9]" />
                <span>Checking verified fee records...</span>
              </div>
            ) : errorMsg ? (
              <DataUnavailableCard
                title="Unable to Load Fee Ledger"
                message={errorMsg}
              />
            ) : studentFeeRecords.length === 0 ? (
              <DataUnavailableCard
                title="No Official Fee Ledger Imported Yet"
                message={`Verified fee statements for ${profile.regNo} (${feeCategory}) have not been uploaded to the portal database. We never display placeholder balances.`}
                sourceNote="Admins can import official KLEF fee ledgers via CSV/XLSX in the Admin Data Import Center."
                action={
                  isAdmin ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('admin-data-import')}
                      className="h-9 px-4 rounded-xl bg-[#236CA9] text-white text-[12px] font-bold"
                    >
                      Open Admin Data Import
                    </button>
                  ) : undefined
                }
              />
            ) : (
              <div className="space-y-2.5">
                {studentFeeRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-2xl bg-[#F5F7FA] border border-[#236CA9]/10 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-[14px] font-bold text-[#202A35] truncate">
                        {rec.title}
                      </p>
                      <p className="text-[12px] text-[#5E6D7E] mt-0.5">
                        {rec.category || 'Academic'} {rec.dateLabel ? `• ${rec.dateLabel}` : ''}
                      </p>
                      {rec.details && (
                        <p className="text-[11.5px] text-[#778391] mt-1">{rec.details}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      {rec.amountLabel && (
                        <p className="font-display text-[15px] font-extrabold text-[#236CA9] tabular-nums">
                          {rec.amountLabel}
                        </p>
                      )}
                      {rec.statusLabel && (
                        <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[10.5px] font-bold">
                          {rec.statusLabel}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- 2. ASSESSMENT HUB ---
  if (screen === 'assessment-hub') {
    const tabs: { id: AssessmentTab; icon: typeof FileCheck2; tint: string }[] = [
      { id: 'Admit Card', icon: IdCard, tint: 'bg-[#FFEAEA] text-[#E11D48]' },
      { id: 'Exam Form', icon: FileCheck2, tint: 'bg-[#F3E8FF] text-[#7C3AED]' },
      { id: 'Report Card', icon: FileSpreadsheet, tint: 'bg-[#DCFCE7] text-[#15803D]' },
      { id: 'Seating Plan', icon: Users, tint: 'bg-[#EAF5FF] text-[#236CA9]' },
    ];

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-8">
        <PageHeader
          title="Assessment Hub"
          subtitle="Admit Card, Exam Form, Report Card, Seating Plan & Official Exam Calendar"
          onBack={onBack}
          rightSlot={
            <button
              type="button"
              onClick={() => onNavigate('study-hub')}
              className="h-9 px-3 rounded-xl bg-[#EAF5FF] text-[#236CA9] text-[12px] font-bold hover:bg-[#DCEEFF]"
            >
              PYQ Study Hub
            </button>
          }
        />

        <div className="px-4 lg:px-0 space-y-4">
          {/* 4 Hub Icons matching Assessment Hub strip */}
          <div className="bg-white rounded-3xl p-3 border border-[#236CA9]/10 shadow-xs grid grid-cols-4 gap-2">
            {tabs.map(({ id, icon: Icon, tint }) => {
              const active = assessmentTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAssessmentTab(id)}
                  className={`rounded-2xl py-2.5 px-1 flex flex-col items-center gap-1.5 transition-all ${
                    active ? 'bg-[#EAF5FF] ring-2 ring-[#236CA9]/25' : 'hover:bg-[#F5F7FA]'
                  }`}
                >
                  <span className={`w-10 h-10 rounded-full flex items-center justify-center ${tint}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-bold text-[#202A35] text-center leading-tight">
                    {id}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Tab Records */}
          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/10 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[15px] font-extrabold text-[#202A35]">
                {assessmentTab} ({profile.regNo})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('exam-schedule')}
                className="text-[12px] font-bold text-[#236CA9] hover:underline"
              >
                Detention &amp; Exam Dates
              </button>
            </div>

            {loading ? (
              <div className="py-6 text-center text-[13px] text-[#778391]">
                Checking verified examination records...
              </div>
            ) : errorMsg ? (
              <DataUnavailableCard title="Load Error" message={errorMsg} />
            ) : examRecords.length === 0 ? (
              <DataUnavailableCard
                title={`No ${assessmentTab} Published Yet`}
                message={`Official ${assessmentTab.toLowerCase()} records for ${profile.regNo} are not uploaded in Firestore yet.`}
                sourceNote="Use Admin Data Import Center (exams / seating CSV/XLSX) to publish verified exam hall tickets and room allocations."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('pyq-exam')}
                      className="h-9 px-4 rounded-xl bg-[#EAF5FF] text-[#236CA9] text-[12px] font-bold"
                    >
                      Practice Past Exam PYQs
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onNavigate('admin-data-import')}
                        className="h-9 px-4 rounded-xl bg-[#236CA9] text-white text-[12px] font-bold"
                      >
                        Import Records
                      </button>
                    )}
                  </div>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {examRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-2xl bg-[#F5F7FA] border border-[#236CA9]/10 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-[14px] font-bold text-[#202A35]">
                        {rec.title}
                      </p>
                      {rec.roomOrVenue && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#236CA9] text-white text-[11px] font-bold">
                          ROOM: {rec.roomOrVenue}
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-[#5E6D7E]">
                      {[rec.code, rec.dateLabel, rec.statusLabel].filter(Boolean).join(' • ')}
                    </p>
                    {rec.details && (
                      <p className="text-[12px] text-[#778391]">{rec.details}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Ground-truth Exam Windows from Official KLEF 2026-27 Academic Calendar */}
          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/10 shadow-xs space-y-2.5">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#236CA9]" />
              <h3 className="font-display text-[14.5px] font-extrabold text-[#202A35]">
                Verified KLEF Exam Schedule ({kluDb.calendar.title})
              </h3>
            </div>
            <div className="space-y-2">
              {officialCalendarExamEvents.map((ev, idx) => (
                <div
                  key={`${ev.termName}-${ev.start}-${idx}`}
                  className="rounded-2xl bg-[#F5F7FA] px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12.5px]"
                >
                  <div className="min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-[#EAF5FF] text-[#236CA9] text-[10.5px] font-bold mr-2">
                      {ev.termName} • {ev.category}
                    </span>
                    <span className="font-semibold text-[#202A35]">{ev.description}</span>
                  </div>
                  <span className="font-bold text-[#236CA9] tabular-nums shrink-0 text-[12px]">
                    {ev.startLabel === ev.endLabel
                      ? ev.startLabel
                      : `${ev.startLabel} – ${ev.endLabel}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- 3. STUDENT REQUEST SERVICES ---
  return (
    <div className="flex-1 bg-[#F5F7FA] pb-8">
      <PageHeader
        title="Student Request Service"
        subtitle={`KLEF Portal Services • ${profile.regNo}`}
        onBack={onBack}
      />

      {/* Blue Header Banner + Student Card matching screenshot #4 */}
      <div className="bg-[#3485CD] px-4 pt-3 pb-5 lg:rounded-3xl">
        <p className="text-[14px] font-bold text-white mb-2.5">Student Information</p>
        <div className="bg-white rounded-[22px] p-4 shadow-md border border-white/60 flex items-center gap-3.5">
          <StudentAvatar
            photoUrl={profile.photoUrl}
            name={profile.name}
            sizeClass="w-14 h-14"
            bordered
          />
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 flex-1 min-w-0 text-[12px]">
            <div className="min-w-0">
              <p className="text-[#202A35] font-bold">Student Name</p>
              <p className="text-[#5E6D7E] truncate">{profile.name}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[#202A35] font-bold">Academic Year</p>
              <p className="text-[#5E6D7E] tabular-nums truncate">{profile.academicYear}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[#202A35] font-bold">Division / Section</p>
              <p className="text-[#5E6D7E] truncate">{profile.section || 'Not Selected'}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[#202A35] font-bold">Student ID</p>
              <p className="text-[#5E6D7E] tabular-nums truncate">{profile.regNo}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 lg:px-0 pt-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[15px] font-extrabold text-[#202A35]">
            Request Services
          </h2>
          <span className="text-[11px] font-semibold text-[#778391]">
            KLEF Academic Helpdesk
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {SERVICE_CARDS.map(({ id, title, desc, icon: Icon }) => {
            const active = activeServiceId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveServiceId(active ? null : id)}
                className={`bg-white rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-2.5 shadow-[0_2px_10px_rgba(35,108,169,0.06)] transition-all ${
                  active
                    ? 'border-2 border-[#236CA9] bg-[#EAF5FF]/40'
                    : 'border border-[#236CA9]/10 hover:border-[#4A9DE3]'
                }`}
              >
                <span className="w-11 h-11 rounded-2xl bg-[#EAF5FF] text-[#3485CD] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[13px] font-bold text-[#202A35] leading-tight">
                  {title}
                </span>
                <span className="text-[11px] text-[#778391] line-clamp-2">{desc}</span>
              </button>
            );
          })}
        </div>

        {activeServiceId && (
          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/15 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[14.5px] font-extrabold text-[#236CA9]">
                Submit Request:{' '}
                {SERVICE_CARDS.find((s) => s.id === activeServiceId)?.title}
              </h3>
              <button
                type="button"
                onClick={() => setActiveServiceId(null)}
                className="text-[12px] font-semibold text-[#778391]"
              >
                Close
              </button>
            </div>
            <div className="rounded-xl bg-[#EAF5FF] px-3 py-2 text-[11.5px] text-[#236CA9] flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Note: Student Request drafts created here record your request details for reference. Official university processing requires submission through the KLEF ERP portal.
              </span>
            </div>
            <textarea
              value={serviceNote}
              onChange={(e) => setServiceNote(e.target.value)}
              rows={3}
              placeholder="Enter reason or details (e.g., lost ID card replacement, section change approval reference)..."
              className="w-full rounded-xl border border-[#236CA9]/20 px-3 py-2 text-[13px] text-[#202A35] outline-none focus:border-[#236CA9]"
            />
            <button
              type="button"
              onClick={() => {
                const serviceTitle =
                  SERVICE_CARDS.find((s) => s.id === activeServiceId)?.title || 'Service';
                setSubmittedRequests((prev) => [
                  {
                    id: `req_${Date.now()}`,
                    title: serviceTitle,
                    note: serviceNote.trim() || 'Requested from KLEF Buddy portal',
                    createdAt: new Date().toLocaleTimeString(),
                  },
                  ...prev,
                ]);
                setServiceNote('');
                setActiveServiceId(null);
              }}
              className="h-10 px-5 rounded-xl bg-[#236CA9] text-white text-[13px] font-bold hover:bg-[#1A5282]"
            >
              Save Request Draft
            </button>
          </div>
        )}

        {submittedRequests.length > 0 && (
          <div className="bg-white rounded-3xl p-4 border border-[#236CA9]/10 space-y-2">
            <h3 className="font-display text-[13.5px] font-bold text-[#202A35]">
              Saved Request Drafts
            </h3>
            {submittedRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl bg-[#F5F7FA] px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-[#202A35] truncate">{req.title}</p>
                  <p className="text-[11.5px] text-[#5E6D7E] truncate">{req.note}</p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10.5px] font-bold shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  Draft Saved • {req.createdAt}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white rounded-2xl p-3.5 border border-[#236CA9]/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#236CA9] shrink-0" />
            <p className="text-[12px] font-medium text-[#5E6D7E] truncate">
              Need question papers, syllabus, or unit notes? Open KLEF Study Hub.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('study-hub')}
            className="h-8 px-3 rounded-xl bg-[#EAF5FF] text-[#236CA9] text-[12px] font-bold shrink-0"
          >
            Study Hub
          </button>
        </div>
      </div>
    </div>
  );
}
