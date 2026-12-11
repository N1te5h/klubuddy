import { useState } from 'react';
import { Calendar, CalendarDays, ChevronRight, ClipboardList, Megaphone } from 'lucide-react';
import { DataUnavailableCard } from '../components/DataUnavailableCard';
import { PageHeader } from '../components/PageHeader';
import type { KluDatabase } from '../services/kluDatabase';
import type { NotificationItem, ScreenName } from '../types/klu';

interface CalendarAndAlertsProps {
  kluDb: KluDatabase;
  screen:
    | 'academic-calendar'
    | 'term-schedule'
    | 'exam-schedule'
    | 'holidays-calendar'
    | 'notifications';
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (screen: ScreenName) => void;
  onBack: () => void;
}

export function CalendarAndAlertsScreens({
  kluDb,
  screen,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
  onBack,
}: CalendarAndAlertsProps) {
  const [selectedTermId, setSelectedTermId] = useState('trimester-2');
  const [notifFilter, setNotifFilter] = useState<'All' | 'Academic' | 'Exam' | 'Circular'>('All');
  const [expandedNotif, setExpandedNotif] = useState<string | null>(null);

  const selectedTerm =
    kluDb.calendar.terms.find((t) => t.id === selectedTermId) ?? kluDb.calendar.terms[0];

  if (screen === 'term-schedule') {
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          title="Trimester Schedule"
          subtitle={kluDb.calendar.title}
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {kluDb.calendar.terms.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTermId(t.id)}
                className={`h-9 px-4 rounded-full text-[12.5px] font-semibold whitespace-nowrap ${
                  selectedTerm.id === t.id
                    ? 'bg-[#236CA9] text-white'
                    : 'bg-white text-[#4B5563] border border-black/[0.06]'
                }`}
              >
                {t.shortName}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-3xl p-4 border border-black/[0.04] space-y-2.5">
              <h2 className="font-display text-[15.5px] font-bold text-[#236CA9]">
                Academic Events &amp; Exams ({selectedTerm.shortName})
              </h2>
              {selectedTerm.academicEvents.map((ev) => (
                <div
                  key={`${ev.start}-${ev.description}`}
                  className="rounded-xl bg-[#F5F7FA] p-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="text-[10.5px] font-bold uppercase text-[#236CA9]">
                      {ev.category}
                    </span>
                    <p className="text-[13px] font-semibold text-[#202A35] mt-0.5">
                      {ev.description}
                    </p>
                  </div>
                  <span className="text-[11.5px] font-bold text-[#374151] tabular-nums shrink-0 text-right">
                    {ev.startLabel === ev.endLabel
                      ? ev.startLabel
                      : `${ev.startLabel} – ${ev.endLabel}`}
                  </span>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-3xl p-4 border border-black/[0.04] space-y-2.5">
              <h2 className="font-display text-[15.5px] font-bold text-[#236CA9]">
                Key Dates ({selectedTerm.shortName})
              </h2>
              {selectedTerm.keyDates.map((kd) => (
                <div
                  key={`${kd.date}-${kd.description}`}
                  className="rounded-xl bg-[#F5F7FA] p-3 flex items-center justify-between gap-3"
                >
                  <p className="text-[13px] font-medium text-[#202A35]">{kd.description}</p>
                  <span className="text-[12px] font-bold text-[#236CA9] tabular-nums shrink-0">
                    {kd.dateLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'exam-schedule') {
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          title="Examinations & Detention Dates"
          subtitle="MID Term, Lab, SEM-End Theory + Hackathon across 2026–27"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-4">
          {kluDb.calendar.terms.map((term) => {
            const exams = term.academicEvents.filter((e) => e.category !== 'Academic');
            const examKeyDates = term.keyDates.filter(
              (k) =>
                k.description.toLowerCase().includes('exam') ||
                k.description.toLowerCase().includes('detention'),
            );
            return (
              <div key={term.id} className="bg-white rounded-3xl p-4 border border-black/[0.04] space-y-2.5">
                <h2 className="font-display text-[15.5px] font-bold text-[#236CA9]">
                  {term.name}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {exams.map((ex) => (
                    <div
                      key={`${term.id}-${ex.start}-${ex.description}`}
                      className="rounded-xl bg-[#F5F7FA] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-bold text-[#236CA9]">{ex.category}</p>
                        <p className="text-[12.5px] font-semibold text-[#202A35]">
                          {ex.description}
                        </p>
                      </div>
                      <span className="text-[11.5px] font-bold tabular-nums shrink-0">
                        {ex.startLabel} – {ex.endLabel}
                      </span>
                    </div>
                  ))}
                  {examKeyDates.map((kd) => (
                    <div
                      key={`${term.id}-${kd.date}-${kd.description}`}
                      className="rounded-xl bg-[#EAF5FF]/50 p-3 flex items-center justify-between gap-2"
                    >
                      <p className="text-[12.5px] font-semibold text-[#184F80]">
                        {kd.description}
                      </p>
                      <span className="text-[11.5px] font-bold text-[#236CA9] tabular-nums shrink-0">
                        {kd.dateLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (screen === 'holidays-calendar') {
    const breaks = kluDb.calendar.terms.flatMap((t) =>
      t.highlightedBreaks.map((b) => ({ term: t.name, ...b })),
    );
    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          title="Break Weeks & Holidays"
          subtitle="Extracted from Y26 Academic Calendar grid"
          onBack={onBack}
        />
        <div className="px-4 lg:px-0 space-y-3.5 max-w-[760px]">
          <div className="bg-white rounded-3xl p-4 border border-black/[0.04] space-y-2.5">
            <h2 className="font-display text-[15px] font-bold text-[#236CA9]">
              Shaded Non-Instruction Break Weeks
            </h2>
            {breaks.map((b) => (
              <div
                key={b.start}
                className="rounded-2xl bg-[#F5F7FA] p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-[13px] text-[#202A35]">{b.term}</p>
                  <p className="text-[12px] text-[#6B7280] mt-0.5">{b.note}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#EAF5FF] text-[#236CA9] text-[11.5px] font-bold tabular-nums shrink-0">
                  {b.startLabel} – {b.endLabel}
                </span>
              </div>
            ))}
          </div>

          <DataUnavailableCard
            title="Named Public Holidays: Data Not Available"
            message="The uploaded Y26 Academic Calendar PDF marks non-instruction break weeks on the monthly grids, but does not list individual festival or public holiday names."
          />
        </div>
      </div>
    );
  }

  // Notifications matching image_96599bf9.png
  if (screen === 'notifications') {
    const filtered =
      notifFilter === 'All'
        ? notifications
        : notifications.filter((n) => n.category === notifFilter);
    const hasUnread = notifications.some((n) => n.unread);

    return (
      <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
        <PageHeader
          title="Notifications"
          subtitle="Official 2026–27 Academic Calendar Updates"
          onBack={onBack}
          rightSlot={
            hasUnread ? (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="text-[12px] font-bold text-[#236CA9] px-3 py-1.5 rounded-full hover:bg-[#EAF5FF]"
              >
                Mark all read
              </button>
            ) : undefined
          }
        />
        <div className="px-4 lg:px-0 space-y-3.5">
          {/* Category Pills matching image_96599bf9.png */}
          <div className="grid grid-cols-4 gap-2 max-w-[480px]">
            {(['All', 'Academic', 'Exam', 'Circular'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setNotifFilter(cat)}
                className={`h-9 px-3 rounded-full text-[12.5px] font-bold transition-all ${
                  notifFilter === cat
                    ? 'bg-[#236CA9] text-white shadow-xs'
                    : 'bg-white text-[#202A35] border border-black/[0.06]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {filtered.map((item) => {
              const Icon =
                item.category === 'Circular'
                  ? Megaphone
                  : item.category === 'Exam'
                  ? ClipboardList
                  : Calendar;
              const open = expandedNotif === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.unread) onMarkRead(item.id);
                    setExpandedNotif(open ? null : item.id);
                  }}
                  className="w-full text-left bg-white rounded-[20px] p-3.5 border border-black/[0.03] shadow-[0_4px_14px_rgba(0,0,0,0.04)] flex items-center gap-3.5 hover:bg-[#F5FAFF] transition-colors"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#EAF5FF] text-[#4A9DE3] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-[14.5px] font-extrabold text-[#202A35] truncate">
                      {item.title}
                    </p>
                    <p className="text-[12.5px] text-[#374151] mt-0.5 truncate">{item.subtitle}</p>
                    <p className="text-[11px] font-medium text-[#6B7280] mt-1">
                      {item.category} Circular
                    </p>
                    {open && item.detail && (
                      <p className="mt-2 pt-2 border-t border-black/[0.05] text-[12px] text-[#4B5563]">
                        {item.detail}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end justify-between self-stretch shrink-0 py-0.5">
                    {item.unread ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#4A9DE3]" />
                    ) : (
                      <span className="w-2.5 h-2.5" />
                    )}
                    <ChevronRight className="w-4 h-4 text-[#9CA3AF]" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Default: 'academic-calendar'
  return (
    <div className="flex-1 bg-[#F5F7FA] pb-6 lg:pb-8">
      <PageHeader
        title="Academic Calendar 2026–27"
        subtitle="Y26 I-B.Tech Trimester Program"
        onBack={onBack}
      />
      <div className="px-4 lg:px-0 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {kluDb.calendar.terms.map((term) => (
            <button
              key={term.id}
              type="button"
              onClick={() => {
                setSelectedTermId(term.id);
                onNavigate('term-schedule');
              }}
              className="bg-white rounded-3xl p-4 border border-black/[0.04] shadow-[0_2px_10px_rgba(0,0,0,0.03)] text-left hover:border-[#236CA9]/30 transition-all"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-2 font-display text-[16px] font-bold text-[#236CA9]">
                  <CalendarDays className="w-4.5 h-4.5" />
                  {term.name}
                </span>
                <ChevronRight className="w-4 h-4 text-[#236CA9]" />
              </div>
              <p className="text-[12px] text-[#6B7280] mb-2.5">
                {term.monthsCovered.join(' · ')}
              </p>
              <div className="space-y-1 text-[12px]">
                <p className="text-[#202A35]">
                  Events: <strong>{term.academicEvents.length}</strong> · Key Dates:{' '}
                  <strong>{term.keyDates.length}</strong>
                </p>
                {term.keyDates[0] && (
                  <p className="text-[#4B5563] truncate">
                    {term.keyDates[0].dateLabel}: {term.keyDates[0].description}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('exam-schedule')}
            className="h-11 rounded-2xl bg-white border border-black/[0.06] text-[13px] font-semibold text-[#236CA9]"
          >
            Exam &amp; Detention Schedule
          </button>
          <button
            type="button"
            onClick={() => onNavigate('holidays-calendar')}
            className="h-11 rounded-2xl bg-white border border-black/[0.06] text-[13px] font-semibold text-[#236CA9]"
          >
            Break Weeks &amp; Holidays
          </button>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-black/[0.04] space-y-1.5">
          <h3 className="font-display text-[14px] font-bold text-[#236CA9]">
            Official Signatories
          </h3>
          {kluDb.calendar.signatories.map((sig) => (
            <p key={sig.name} className="text-[12px] text-[#4B5563]">
              <strong className="text-[#202A35]">{sig.name}</strong> — {sig.role}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
