import { CheckCircle2, Clock, GraduationCap, MapPin } from 'lucide-react';
import type { TimetableSlot } from '../types/klu';

export interface SubjectColorTheme {
  bar: string;
  cellSurface: string;
  codePill: string;
}

const SUBJECT_THEMES: SubjectColorTheme[] = [
  {
    bar: 'bg-[#E51926]',
    cellSurface: 'bg-[#FFF1F3] border-[#F9C6CE] hover:border-[#E51926]',
    codePill: 'bg-[#FFF0F2] text-[#C40D1B] border-[#F9C6CE]/70',
  },
  {
    bar: 'bg-[#2563EB]',
    cellSurface: 'bg-[#EFF6FF] border-[#BFDBFE] hover:border-[#3B82F6]',
    codePill: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]/80',
  },
  {
    bar: 'bg-[#7C3AED]',
    cellSurface: 'bg-[#F5F3FF] border-[#DDD6FE] hover:border-[#7C3AED]',
    codePill: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]/80',
  },
  {
    bar: 'bg-[#059669]',
    cellSurface: 'bg-[#ECFDF5] border-[#A7F3D0] hover:border-[#059669]',
    codePill: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]/80',
  },
  {
    bar: 'bg-[#D97706]',
    cellSurface: 'bg-[#FEFCE8] border-[#FDE68A] hover:border-[#D97706]',
    codePill: 'bg-[#FEFCE8] text-[#B45309] border-[#FDE68A]/80',
  },
  {
    bar: 'bg-[#0891B2]',
    cellSurface: 'bg-[#ECFEFF] border-[#A5F3FC] hover:border-[#0891B2]',
    codePill: 'bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]/80',
  },
];

export function getSubjectColorTheme(subjectCode: string): SubjectColorTheme {
  const c = (subjectCode || '').trim().toUpperCase();
  if (c.includes('EC1202')) return SUBJECT_THEMES[0];
  if (c.includes('MT1202')) return SUBJECT_THEMES[1];
  if (c.includes('SC1203')) return SUBJECT_THEMES[2];
  if (c.includes('UC1204')) return SUBJECT_THEMES[3];
  if (c.includes('FL1002')) return SUBJECT_THEMES[4];

  let hash = 0;
  for (let i = 0; i < c.length; i += 1) {
    hash = (hash * 31 + c.charCodeAt(i)) >>> 0;
  }
  return SUBJECT_THEMES[hash % SUBJECT_THEMES.length];
}

export function isPracticalOrLabSlot(slot: TimetableSlot): boolean {
  return (
    slot.slotType === 'lab' ||
    slot.componentType === 'P' ||
    slot.componentType === 'S'
  );
}

export function getSlotCategoryLabel(slot: TimetableSlot): string {
  if (slot.componentType === 'P') return 'Practical';
  if (slot.componentType === 'S') return 'Skill / Lab';
  if (slot.componentType === 'T') return 'Theory (Tutorial)';
  if (slot.slotType === 'lab') return 'Practical / Lab';
  return 'Theory';
}

interface TimetableClassCardProps {
  slot: TimetableSlot;
  status?: 'ongoing' | 'upcoming' | 'done' | 'scheduled';
  isNext?: boolean;
  compact?: boolean;
  extraBadge?: string | null;
  onClick?: () => void;
}

export function TimetableClassCard({
  slot,
  status = 'scheduled',
  isNext = false,
  compact = false,
  extraBadge,
  onClick,
}: TimetableClassCardProps) {
  const theme = getSubjectColorTheme(slot.subjectCode);
  const isNow = status === 'ongoing';
  const isDone = status === 'done';
  const isLab = isPracticalOrLabSlot(slot);
  const categoryLabel = getSlotCategoryLabel(slot);
  const roomText = slot.room?.trim() ? slot.room.trim() : 'Not Available';
  const timeText =
    slot.startTime && slot.endTime
      ? `${slot.startTime} – ${slot.endTime}`
      : 'Not Available';
  const facultyText = slot.faculty?.trim() ? slot.faculty.trim() : 'Not Available';

  const containerClasses = `w-full text-left rounded-[22px] border transition-all flex items-stretch gap-3 shadow-[0_3px_14px_rgba(0,0,0,0.045)] ${
    compact ? 'p-3.5' : 'p-4'
  } ${
    isNow
      ? 'bg-[#FFF2F4] border-[#C40D1B]/50 ring-1 ring-[#C40D1B]/15'
      : isDone
      ? 'bg-[#FAFAFB] border-black/[0.06] opacity-85 hover:opacity-100'
      : 'bg-white border-black/[0.06] hover:border-[#C40D1B]/35'
  }`;

  const inner = (
    <>
      <span className={`w-1.5 rounded-full shrink-0 my-0.5 ${theme.bar}`} />

      <div className="min-w-0 flex-1 space-y-2.5">
        {/* Top Badges Row: Period + Theory/Lab + Section + Status */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {slot.period && (
              <span className="px-2 py-0.5 rounded-md bg-[#1A1A1E] text-white text-[11px] font-extrabold tabular-nums">
                {slot.period}
              </span>
            )}
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                isLab
                  ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                  : 'bg-[#F3F4F6] text-[#374151]'
              }`}
            >
              {categoryLabel}
            </span>
            {slot.section && (
              <span className="px-2 py-0.5 rounded-md bg-[#FAF9FA] border border-black/[0.08] text-[11px] font-bold text-[#1A1A1E]">
                {slot.section}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {extraBadge && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold">
                {extraBadge}
              </span>
            )}
            {isNow ? (
              <span className="px-3 py-0.5 rounded-full bg-[#C40D1B] text-white text-[11.5px] font-extrabold shadow-xs">
                Now
              </span>
            ) : isNext ? (
              <span className="px-2.5 py-0.5 rounded-full bg-[#FDECEF] text-[#C40D1B] border border-[#C40D1B]/25 text-[11px] font-extrabold">
                Up Next
              </span>
            ) : isDone ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E5F7E8] text-[#15803D] text-[11px] font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Done</span>
              </span>
            ) : null}
          </div>
        </div>

        {/* Subject Title (14-16px semibold) & Subject Code */}
        <div>
          <h3
            className={`font-display text-[15px] sm:text-[16px] font-semibold leading-snug break-words ${
              isDone ? 'text-[#374151]' : 'text-[#1A1A1E]'
            }`}
          >
            {slot.subjectName}
          </h3>
          <p className="mt-0.5 inline-flex items-center gap-1.5">
            <span
              className={`px-2 py-0.5 rounded-md border text-[11.5px] font-bold tabular-nums ${theme.codePill}`}
            >
              {slot.subjectCode || 'Not Available'}
            </span>
          </p>
        </div>

        {/* Prominent Class Time Range (16-18px Bold, Never Truncated) */}
        <div className="flex items-center gap-2 text-[#1A1A1E]">
          <Clock className="w-[18px] h-[18px] text-[#C40D1B] shrink-0" strokeWidth={2.4} />
          <span className="font-display text-[16px] sm:text-[17px] font-bold tracking-tight tabular-nums leading-tight break-words">
            {timeText}
          </span>
        </div>

        {/* Highlighted Room Number Badge (16-18px Bold, Separate Badge, Never Truncated) */}
        <div>
          <div
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 font-display text-[16px] sm:text-[18px] font-bold tracking-wide shadow-xs tabular-nums ${
              isNow
                ? 'bg-[#C40D1B] text-white'
                : 'bg-[#FFF0F2] text-[#C40D1B] border-2 border-[#C40D1B]/30'
            }`}
          >
            <MapPin
              className={`w-[18px] h-[18px] shrink-0 ${
                isNow ? 'text-white' : 'text-[#C40D1B]'
              }`}
              strokeWidth={2.5}
            />
            <span className="break-words">ROOM: {roomText}</span>
          </div>
        </div>

        {/* Faculty Row */}
        <div className="flex items-start gap-2 pt-0.5 text-[13px] text-[#4B5563]">
          <GraduationCap className="w-4 h-4 text-[#C40D1B] shrink-0 mt-0.5" />
          <span className="font-medium break-words leading-snug">
            <strong className="font-semibold text-[#1A1A1E]">{facultyText}</strong>
          </span>
        </div>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={containerClasses}>
        {inner}
      </button>
    );
  }

  return <div className={containerClasses}>{inner}</div>;
}
