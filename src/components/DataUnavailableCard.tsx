import { Info } from 'lucide-react';
import type { ReactNode } from 'react';

interface DataUnavailableCardProps {
  title?: string;
  message: string;
  sourceNote?: string;
  action?: ReactNode;
}

export function DataUnavailableCard({
  title = 'Data Not Available',
  message,
  sourceNote,
  action,
}: DataUnavailableCardProps) {
  return (
    <div className="bg-white rounded-3xl p-5 border border-black/[0.05] shadow-[0_2px_12px_rgba(0,0,0,0.04)] text-center flex flex-col items-center">
      <div className="w-11 h-11 rounded-2xl bg-[#FDECEF] text-[#C40D1B] flex items-center justify-center mb-2.5">
        <Info className="w-5 h-5" strokeWidth={2.2} />
      </div>
      <h3 className="font-display text-[15px] font-bold text-[#1A1A1E]">{title}</h3>
      <p className="mt-1 text-[12.5px] text-[#4B5563] max-w-[380px] leading-relaxed">
        {message}
      </p>
      {sourceNote && (
        <p className="mt-1.5 text-[11px] text-[#6B7280] max-w-[360px]">{sourceNote}</p>
      )}
      {action && <div className="mt-3.5">{action}</div>}
    </div>
  );
}
