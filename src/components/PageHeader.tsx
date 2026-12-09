import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { KluCapIcon, KluWordmark, TopCornerWave } from './BrandMark';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightSlot?: ReactNode;
  hideMobileBack?: boolean;
  variant?: 'standard' | 'wave-brand';
  brandIcon?: ReactNode;
}

export function PageHeader({
  title,
  subtitle,
  onBack,
  rightSlot,
  hideMobileBack = false,
  variant = 'standard',
  brandIcon,
}: PageHeaderProps) {
  if (variant === 'wave-brand') {
    return (
      <div className="relative overflow-hidden lg:overflow-visible mb-2 lg:mb-4">
        {/* Mobile top-left layered crimson wave like Daily/Weekly Timetable, Class Details, Free Time & Details screenshots */}
        <div className="lg:hidden relative">
          <div className="absolute top-0 left-0 w-full pointer-events-none">
            <TopCornerWave compact />
          </div>
          <div className="relative z-10 px-3.5 pt-3 pb-2 flex items-center justify-between gap-2">
            {onBack && !hideMobileBack ? (
              <button
                type="button"
                aria-label="Back"
                onClick={onBack}
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-white hover:bg-white/15 active:scale-95 transition-all shrink-0"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2.4} />
              </button>
            ) : (
              <div className="w-10 shrink-0" />
            )}

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#C40D1B] flex items-center justify-center shadow-[0_3px_10px_rgba(196,13,27,0.28)] shrink-0">
                <KluCapIcon className="w-5 h-5 text-white" />
              </div>
              <div className="leading-tight">
                <KluWordmark size="sm" />
                <p className="text-[10.5px] font-medium text-[#6B7280] leading-none mt-0.5">
                  KL University
                </p>
              </div>
            </div>

            {rightSlot ? (
              <div className="shrink-0 flex items-center gap-1.5">{rightSlot}</div>
            ) : (
              <div className="w-10 shrink-0" />
            )}
          </div>

          <div className="relative z-10 px-4 pt-2 pb-1 text-center">
            <div className="inline-flex items-center justify-center gap-2">
              {brandIcon}
              <h1 className="font-display text-[22px] font-extrabold text-[#C40D1B] leading-tight">
                {title}
              </h1>
            </div>
            {subtitle && (
              <p className="text-[12.5px] text-[#4B5563] font-medium mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Clean Desktop Header */}
        <header className="hidden lg:flex items-center justify-between gap-3 py-2">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                aria-label="Back"
                onClick={onBack}
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#C40D1B] hover:bg-[#FDECEF] active:scale-95 transition-all shrink-0"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2.3} />
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {brandIcon}
                <h1 className="font-display text-[24px] font-extrabold text-[#C40D1B] truncate leading-tight">
                  {title}
                </h1>
              </div>
              {subtitle && (
                <p className="text-[13px] text-[#6B7280] font-medium truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {rightSlot && <div className="shrink-0 flex items-center gap-2">{rightSlot}</div>}
        </header>
      </div>
    );
  }

  return (
    <header className="sticky top-0 z-20 bg-[#FAF9FA]/95 backdrop-blur-md px-3 lg:px-0 py-2.5 lg:py-3 flex items-center justify-between gap-2 border-b border-black/[0.03] lg:border-none">
      <div className="flex items-center gap-1.5 min-w-0">
        {onBack && !hideMobileBack && (
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center text-[#C40D1B] hover:bg-[#FDECEF] active:scale-95 transition-all shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={2.3} />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="font-display text-[19px] lg:text-[24px] font-extrabold text-[#C40D1B] truncate leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[11.5px] lg:text-[12.5px] text-[#6B7280] font-medium truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {rightSlot && <div className="shrink-0 flex items-center gap-2">{rightSlot}</div>}
    </header>
  );
}
