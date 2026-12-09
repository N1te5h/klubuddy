import { useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, IdCard, ShieldCheck } from 'lucide-react';
import {
  BottomCornerWave,
  KluCapIcon,
  KluWordmark,
  TopCornerWave,
} from '../components/BrandMark';
import { PWAInstallButton } from '../components/PWAInstallBanner';
import { findStudentByRegNo, type KluDatabase } from '../services/kluDatabase';

interface LoginScreenProps {
  kluDb: KluDatabase;
  pendingGoogleUser: { uid: string; email?: string | null; displayName?: string | null } | null;
  onRegNoLogin: (regNo: string) => void;
  onGoogleLogin: () => Promise<void>;
  onCancelPendingGoogle: () => void;
  isAuthenticating: boolean;
  authError: string | null;
}

export function LoginScreen({
  kluDb,
  pendingGoogleUser,
  onRegNoLogin,
  onGoogleLogin,
  onCancelPendingGoogle,
  isAuthenticating,
  authError,
}: LoginScreenProps) {
  const [regNoInput, setRegNoInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const matchedStudent = useMemo(() => {
    const clean = regNoInput.trim();
    if (clean.length < 8) return null;
    return findStudentByRegNo(kluDb, clean);
  }, [kluDb, regNoInput]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const clean = regNoInput.trim().toUpperCase();
    if (!clean) {
      setLocalError('Please enter your Student Registration Number.');
      return;
    }
    const found = findStudentByRegNo(kluDb, clean);
    if (!found) {
      setLocalError(
        `Student ID "${clean}" was not found in the Y26 Trimester-02 registration records.`,
      );
      return;
    }
    onRegNoLogin(found.regNo);
  };

  return (
    <div className="min-h-dvh w-full bg-white lg:grid lg:grid-cols-2 relative overflow-hidden">
      {/* Left Desktop Showcase */}
      <div className="hidden lg:flex flex-col justify-between bg-[#C40D1B] text-white p-12 relative overflow-hidden">
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
            <KluCapIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="font-display font-extrabold text-[20px] leading-none">KLU Buddy</p>
            <p className="text-[12px] text-white/80 mt-0.5">KL University • Y26 Student Hub</p>
          </div>
        </div>

        <div className="relative z-10 max-w-[440px]">
          <h2 className="font-display text-[36px] font-extrabold leading-[1.15]">
            Official Y26 Student &amp; Academic Portal.
          </h2>
          <p className="mt-4 text-[15px] text-white/85 leading-relaxed">
            Log in with your KL University Registration Number to access your official branch, program, registration token, eligible sections, faculty directory, and 2026–27 trimester calendar.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3 text-left">
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="font-display text-[20px] font-extrabold tabular-nums">
                {kluDb.students.length.toLocaleString()}
              </p>
              <p className="text-[11px] text-white/80">Y26 Students</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="font-display text-[20px] font-extrabold tabular-nums">
                {kluDb.sections.length}
              </p>
              <p className="text-[11px] text-white/80">Section Forms</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="font-display text-[20px] font-extrabold tabular-nums">
                {kluDb.facultyList.length}
              </p>
              <p className="text-[11px] text-white/80">Faculty Listed</p>
            </div>
          </div>
        </div>

        <p className="text-[12.5px] text-white/75 relative z-10">
          Koneru Lakshmaiah Education Foundation • Y26 Trimester-02 (2026–27)
        </p>

        <svg
          viewBox="0 0 400 400"
          className="absolute -bottom-24 -right-24 w-[420px] h-[420px] text-white/10 pointer-events-none"
          aria-hidden="true"
        >
          <circle cx="200" cy="200" r="180" fill="currentColor" />
        </svg>
      </div>

      {/* Right / Mobile Login Column matching screenshot waves + buttons */}
      <div className="min-h-dvh w-full flex flex-col justify-between bg-white relative">
        <div className="w-full lg:hidden">
          <TopCornerWave compact />
        </div>

        <div className="w-full max-w-[440px] mx-auto px-5 sm:px-6 py-4 lg:py-10 my-auto flex flex-col items-center z-10">
          <KluCapIcon className="w-[54px] h-[54px] text-[#C40D1B] mb-2" />
          <KluWordmark size="lg" />

          <h1 className="mt-5 font-display text-[23px] font-extrabold text-[#1A1A1E] text-center">
            {pendingGoogleUser ? 'Link Your Student ID' : 'Login to Your Account'}
          </h1>
          <p className="mt-1 text-[13.5px] text-[#4B5563] text-center max-w-[300px]">
            {pendingGoogleUser
              ? `Signed in as ${pendingGoogleUser.email || pendingGoogleUser.displayName}. Enter your Y26 Reg.No. to load your records.`
              : 'Access your timetable, attendance and Y26 records'}
          </p>

          <div className="w-full space-y-3.5 mt-6">
            {(authError || localError) && (
              <div className="rounded-2xl bg-[#FDECEF] border border-[#C40D1B]/20 px-3.5 py-2.5 text-[12.5px] text-[#C40D1B] font-medium">
                {localError || authError}
              </div>
            )}

            {/* Primary Student ID / Reg No Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label
                  htmlFor="klu-reg-input"
                  className="block text-[12px] font-semibold text-[#374151] mb-1.5"
                >
                  Student ID / Registration Number
                </label>
                <div className="relative">
                  <IdCard className="w-4.5 h-4.5 text-[#C40D1B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="klu-reg-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="username"
                    value={regNoInput}
                    onChange={(e) => {
                      setRegNoInput(e.target.value);
                      setLocalError(null);
                    }}
                    placeholder="Enter Student Registration Number"
                    className="w-full h-12 rounded-2xl bg-[#FAF9FA] border border-black/[0.08] shadow-[0_2px_10px_rgba(0,0,0,0.03)] pl-11 pr-4 text-[15px] font-medium text-[#1A1A1E] tabular-nums outline-none focus:border-[#C40D1B] focus:bg-white transition-colors"
                  />
                </div>
              </div>

              {matchedStudent && (
                <div className="rounded-2xl bg-[#F0FDF4] border border-[#16A34A]/25 p-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4.5 h-4.5 text-[#16A34A] shrink-0 mt-0.5" />
                  <div className="min-w-0 text-left">
                    <p className="font-display text-[13.5px] font-bold text-[#1A1A1E] truncate">
                      {matchedStudent.name}
                    </p>
                    <p className="text-[11.5px] text-[#374151] tabular-nums mt-0.5">
                      B.Tech {matchedStudent.branch} ({matchedStudent.program}) · Token #
                      {matchedStudent.tokenNumber ?? 'N/A'}
                    </p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full h-12 rounded-full bg-[#C40D1B] hover:bg-[#AD0B17] text-white font-display font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(196,13,27,0.28)] active:scale-[0.98] transition-all"
              >
                <KluCapIcon className="w-5 h-5 text-white" />
                <span>{pendingGoogleUser ? 'Verify & Sync Student ID' : 'Login with Student ID'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {!pendingGoogleUser && (
              <>
                <div className="flex items-center gap-3 py-0.5">
                  <div className="h-px flex-1 bg-black/[0.08]" />
                  <span className="text-[12.5px] text-[#6B7280] font-medium">or</span>
                  <div className="h-px flex-1 bg-black/[0.08]" />
                </div>

                {/* Google CTA matching screenshot pill with white rounded square badge */}
                <button
                  type="button"
                  disabled={isAuthenticating}
                  onClick={() => {
                    void onGoogleLogin();
                  }}
                  className="w-full h-12 rounded-full bg-white border border-black/[0.08] shadow-[0_3px_12px_rgba(0,0,0,0.05)] hover:bg-[#FAF9FA] disabled:opacity-60 text-[#1A1A1E] font-display font-bold text-[14.5px] flex items-center justify-center gap-3 active:scale-[0.98] transition-all"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#F8F8FA] border border-black/[0.04] flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 24 24" className="w-4.5 h-4.5" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 5.04c1.94 0 3.51.68 4.74 1.8l3.53-3.53C18.14 1.32 15.3 0 12 0 7.31 0 3.25 2.69 1.28 6.61l4.11 3.19C6.37 6.86 8.95 5.04 12 5.04z"
                      />
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.55-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.74-2.41 3.58l3.73 2.9c2.18-2.01 3.7-4.97 3.7-8.72z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.39 14.2a7.17 7.17 0 0 1 0-4.4L1.28 6.61A12 12 0 0 0 0 12c0 1.93.46 3.75 1.28 5.39l4.11-3.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.73-2.9c-1.07.72-2.44 1.15-4.22 1.15-3.05 0-5.63-1.82-6.61-4.76l-4.11 3.19C3.25 21.31 7.31 24 12 24z"
                      />
                    </svg>
                  </span>
                  <span>{isAuthenticating ? 'Connecting Google...' : 'Continue with Google'}</span>
                </button>
              </>
            )}

            {pendingGoogleUser && (
              <button
                type="button"
                onClick={onCancelPendingGoogle}
                className="w-full h-10 rounded-full text-[13px] font-semibold text-[#6B7280] hover:bg-black/5"
              >
                Use a different Google account
              </button>
            )}

            <div className="flex items-center justify-center gap-1.5 pt-1 text-[11.5px] text-[#6B7280] text-center">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C40D1B] shrink-0" />
              <span>Verified against {kluDb.students.length.toLocaleString()} official Y26 records</span>
            </div>

            <div className="flex justify-center">
              <PWAInstallButton variant="pill" />
            </div>
          </div>
        </div>

        <div className="w-full lg:hidden">
          <BottomCornerWave showCampus />
        </div>
        <div className="hidden lg:block h-4" />
      </div>
    </div>
  );
}
