import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { searchStudents, type KluDatabase } from '../services/kluDatabase';
import type { ProgramType, StudentDirectoryRecord } from '../types/klu';

interface TokenVerifyScreenProps {
  kluDb: KluDatabase;
  onBack: () => void;
  onSelectForLogin?: (regNo: string) => void;
  onOpenClassmate?: (student: StudentDirectoryRecord) => void;
}

const BRANCH_OPTIONS = ['All', 'CSE', 'ECE', 'AI&DS', 'CS&IT', 'BT', 'ME', 'CE', 'EEE', 'IoT'];

export function TokenVerifyScreen({
  kluDb,
  onBack,
  onSelectForLogin,
  onOpenClassmate,
}: TokenVerifyScreenProps) {
  const [queryText, setQueryText] = useState('');
  const [programFilter, setProgramFilter] = useState<ProgramType | 'All'>('All');
  const [branchFilter, setBranchFilter] = useState('All');

  const matches = useMemo(
    () =>
      searchStudents(kluDb, queryText, {
        program: programFilter,
        branch: branchFilter,
        limit: 80,
      }),
    [kluDb, queryText, programFilter, branchFilter],
  );

  return (
    <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
      <PageHeader
        title="Token & ID Lookup"
        subtitle={`${kluDb.students.length.toLocaleString()} Y26 Trimester-02 registrations`}
        onBack={onBack}
      />

      <div className="px-4 lg:px-0 space-y-3.5">
        <div className="bg-white rounded-3xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.04)] border border-black/[0.03] space-y-3">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search by Name, Reg.No. (2600...), or Token #"
              className="w-full h-11 rounded-xl bg-[#EFF4F9] pl-10 pr-3.5 text-[13.5px] text-[#202A35] outline-none focus:ring-2 focus:ring-[#236CA9]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['All', 'Regular', 'Honors'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProgramFilter(p)}
                className={`h-8 px-3.5 rounded-full text-[12px] font-semibold transition-colors ${
                  programFilter === p
                    ? 'bg-[#236CA9] text-white'
                    : 'bg-[#F5F7FA] text-[#4B5563] border border-black/[0.06]'
                }`}
              >
                {p}
              </button>
            ))}

            <select
              aria-label="Filter by branch"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="h-8 px-3 rounded-full bg-[#F5F7FA] border border-black/[0.06] text-[12px] font-semibold text-[#202A35] outline-none"
            >
              {BRANCH_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b === 'All' ? 'All Branches' : b}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-[12px] text-[#6B7280] font-medium px-1 tabular-nums">
          Showing {matches.length} {matches.length === 80 ? '(first 80 matches — narrow search)' : 'records'}
        </p>

        {matches.length === 0 ? (
          <DataUnavailableCard
            title="No Matching Records"
            message="No student matched that Registration Number, Name, or Token Number."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 lg:gap-3.5">
            {matches.map((st) => (
              <div
                key={st.regNo}
                className="bg-white rounded-2xl p-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-black/[0.03] flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-[13.5px] font-bold text-[#202A35] truncate">
                      {st.name}
                    </p>
                    <p className="text-[12px] text-[#4B5563] tabular-nums mt-0.5">
                      {st.regNo} · {st.branch} ({st.program})
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-[#EAF5FF] text-[#236CA9] text-[11.5px] font-bold tabular-nums shrink-0">
                    Token #{st.tokenNumber ?? 'N/A'}
                  </span>
                </div>

                {onSelectForLogin ? (
                  <button
                    type="button"
                    onClick={() => onSelectForLogin(st.regNo)}
                    className="w-full h-9 rounded-xl bg-[#236CA9] text-white text-[12.5px] font-semibold flex items-center justify-center gap-1.5 active:scale-[0.98]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Sign In with This ID</span>
                  </button>
                ) : onOpenClassmate ? (
                  <button
                    type="button"
                    onClick={() => onOpenClassmate(st)}
                    className="w-full h-9 rounded-xl bg-[#F5F7FA] hover:bg-[#EAF5FF] text-[#236CA9] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>View Classmate</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
