import { useState } from 'react';

export function KluCapIcon({ className = 'w-6 h-6 text-white' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      {/* Mortarboard top diamond */}
      <path d="M32 10L4 23.5L32 37L60 23.5L32 10Z" />
      {/* Cap base */}
      <path d="M16 32.5V44.2C16 48.2 23.2 52.5 32 52.5C40.8 52.5 48 48.2 48 44.2V32.5L32 40.3L16 32.5Z" />
      {/* Tassel cord and knob */}
      <path
        d="M54 26.2V42.5"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="51.2" y="42" width="5.6" height="8.5" rx="2.6" />
    </svg>
  );
}

export const KLU_LOGO_SRC = '/assets/aistudio/image_bc138e33.png';

export function KluLogo({
  className = 'w-11 h-11',
  alt = 'KLU Buddy Logo',
  variant = 'badge',
}: {
  className?: string;
  alt?: string;
  variant?: 'badge' | 'bare';
}) {
  if (variant === 'bare') {
    return (
      <img
        src={KLU_LOGO_SRC}
        alt={alt}
        className={`rounded-full object-contain select-none ${className}`}
      />
    );
  }
  return (
    <div
      className={`rounded-full bg-white border border-black/[0.06] shadow-[0_3px_12px_rgba(0,0,0,0.08)] p-[2px] flex items-center justify-center overflow-hidden shrink-0 ${className}`}
    >
      <img
        src={KLU_LOGO_SRC}
        alt={alt}
        className="w-full h-full rounded-full object-contain select-none"
      />
    </div>
  );
}

export function KluWordmark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const textSize =
    size === 'xl'
      ? 'text-[34px]'
      : size === 'lg'
      ? 'text-[28px]'
      : size === 'sm'
      ? 'text-[17px]'
      : 'text-[20px]';
  return (
    <span className={`font-display font-extrabold tracking-tight leading-none ${textSize}`}>
      <span className="text-[#1A1A1E]">KLU</span>
      <span className="text-[#C40D1B]"> Buddy</span>
    </span>
  );
}

export function TopCornerWave({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 390 128"
      className={`w-full ${compact ? 'h-[76px] sm:h-[92px]' : 'h-[110px] sm:h-[132px]'} shrink-0 pointer-events-none select-none`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0,0 L285,0 C215,38 158,48 92,82 C48,105 18,118 0,126 Z"
        fill="#FDE8EB"
      />
      <path
        d="M0,0 L236,0 C175,30 128,44 74,76 C38,97 14,108 0,114 Z"
        fill="#E51926"
        opacity="0.18"
      />
      <path
        d="M0,0 L195,0 C142,24 105,36 58,64 C28,82 10,92 0,98 Z"
        fill="#C40D1B"
      />
    </svg>
  );
}

export function BottomCornerWave({
  showCampus = false,
  footerLabel,
  footerSubLabel,
}: {
  showCampus?: boolean;
  footerLabel?: string;
  footerSubLabel?: string;
}) {
  return (
    <div className="relative w-full shrink-0 overflow-hidden select-none pointer-events-none">
      <svg
        viewBox="0 0 390 155"
        className="w-full h-[118px] sm:h-[146px] block"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M390,155 L28,155 C98,108 188,88 268,54 C322,31 360,12 390,0 Z"
          fill="#FDE8EB"
        />
        <path
          d="M390,155 L58,155 C124,110 212,92 292,58 C340,38 370,18 390,5 Z"
          fill="#F32C38"
          opacity="0.28"
        />
        <path
          d="M390,155 L82,155 C144,116 228,96 306,65 C348,48 374,30 390,16 Z"
          fill="#C40D1B"
        />
        {showCampus && (
          <g transform="translate(155, 64)" opacity="0.24" fill="#FFFFFF">
            {/* Central pediment + columns */}
            <polygon points="44,16 86,2 128,16" />
            <rect x="44" y="16" width="84" height="6" />
            <rect x="48" y="22" width="76" height="44" />
            <rect x="2" y="28" width="42" height="38" />
            <rect x="128" y="28" width="42" height="38" />
            {/* Dark crimson window cutouts via opacity contrast */}
            <rect x="58" y="30" width="9" height="12" fill="#9E0914" />
            <rect x="74" y="30" width="9" height="12" fill="#9E0914" />
            <rect x="90" y="30" width="9" height="12" fill="#9E0914" />
            <rect x="106" y="30" width="9" height="12" fill="#9E0914" />
            <rect x="76" y="47" width="20" height="19" fill="#9E0914" />
            <rect x="10" y="36" width="9" height="12" fill="#9E0914" />
            <rect x="25" y="36" width="9" height="12" fill="#9E0914" />
            <rect x="138" y="36" width="9" height="12" fill="#9E0914" />
            <rect x="153" y="36" width="9" height="12" fill="#9E0914" />
          </g>
        )}
      </svg>
      {(footerLabel || footerSubLabel) && (
        <div className="absolute inset-x-0 bottom-4 text-center text-white z-10">
          {footerSubLabel && (
            <p className="text-[11px] font-medium text-white/90 leading-tight">{footerSubLabel}</p>
          )}
          {footerLabel && (
            <p className="text-[14px] font-display font-bold tracking-tight leading-tight mt-0.5">
              {footerLabel}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function CardWaveAccent({
  tone = 'soft',
  className = '',
}: {
  tone?: 'soft' | 'crimson';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 220 90"
      className={`pointer-events-none select-none ${className}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0,90 C55,68 95,78 145,45 C178,24 202,12 220,0 L220,90 Z"
        fill={tone === 'crimson' ? '#FDECEF' : '#FDECEF'}
        opacity={tone === 'crimson' ? 0.95 : 0.9}
      />
      <path
        d="M35,90 C88,72 128,82 172,52 C196,35 210,24 220,16 L220,90 Z"
        fill={tone === 'crimson' ? '#E51926' : '#F9C4CC'}
        opacity={tone === 'crimson' ? 0.85 : 0.75}
      />
    </svg>
  );
}

export function SimplifiedUnderlineSwash({ className = 'w-36 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 20"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6 12C48 5.5 112 3.5 174 8.5"
        stroke="#C40D1B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M28 15.5C68 10.5 116 9.5 154 12"
        stroke="#E51926"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

export function AttendanceRing({
  percentage,
  hasData = true,
  size = 92,
  strokeWidth = 9,
  centerLabel,
  subLabel,
  textClassName = 'text-[22px] text-[#8B0A14]',
  subLabelClassName = 'text-[9.5px] font-semibold text-[#4B5563] max-w-[78px]',
}: {
  percentage: number;
  hasData?: boolean;
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  subLabel?: string;
  textClassName?: string;
  subLabelClassName?: string;
}) {
  const clamped = hasData ? Math.max(0, Math.min(100, percentage)) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#FBE3E6"
          strokeWidth={strokeWidth}
        />
        {hasData && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E51926"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-[stroke-dashoffset] duration-300 ease-out"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight px-1">
        <span className={`font-display font-extrabold tabular-nums ${textClassName}`}>
          {centerLabel ?? (hasData ? `${clamped}%` : 'Data N/A')}
        </span>
        {subLabel && (
          <span className={`leading-[1.15] mt-0.5 ${subLabelClassName}`}>
            {subLabel}
          </span>
        )}
      </div>
    </div>
  );
}

export function StudentAvatar({
  photoUrl,
  name,
  sizeClass = 'w-11 h-11',
  statusTone,
  bordered = false,
  className = '',
}: {
  photoUrl?: string;
  name: string;
  sizeClass?: string;
  statusTone?: 'green' | 'olive' | 'amber' | 'neutral';
  bordered?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : (parts[0]?.slice(0, 2) || 'KL').toUpperCase();

  const dotColor =
    statusTone === 'amber'
      ? 'bg-[#EAB308]'
      : statusTone === 'olive'
      ? 'bg-[#65A30D]'
      : statusTone === 'green'
      ? 'bg-[#16A34A]'
      : 'bg-[#9CA3AF]';

  return (
    <div
      className={`relative inline-flex shrink-0 ${sizeClass} ${
        bordered ? 'rounded-full ring-2 ring-[#C40D1B] p-0.5 bg-white' : ''
      } ${className}`}
    >
      {photoUrl && !failed ? (
        <img
          src={photoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full rounded-full object-cover bg-[#F3F1F4]"
        />
      ) : (
        <div className="w-full h-full rounded-full bg-[#FDECEF] text-[#C40D1B] font-display font-bold text-sm flex items-center justify-center border border-[#C40D1B]/15">
          {initials}
        </div>
      )}
      {statusTone && (
        <span
          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${dotColor}`}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export function CampusIllustration() {
  return (
    <div className="w-full rounded-3xl bg-gradient-to-b from-[#EEF4FA] via-[#F7F9FC] to-[#F4EFE6] px-4 pt-5 pb-3 flex items-center justify-center overflow-hidden border border-black/[0.04] shadow-[0_6px_24px_rgba(0,0,0,0.03)]">
      <svg
        viewBox="0 0 320 184"
        className="w-full max-w-[275px] h-auto"
        role="img"
        aria-label="KL University Campus"
      >
        {/* Soft pink clouds like onboarding reference */}
        <path
          d="M52 28 C52 22 60 19 66 22 C70 16 82 17 85 24 C91 24 94 28 94 31 L50 31 Z"
          fill="#FADCE1"
          opacity="0.85"
        />
        <path
          d="M170 20 C170 12 182 9 189 13 C196 4 214 6 218 15 C226 15 231 20 231 24 L166 24 Z"
          fill="#FADCE1"
          opacity="0.85"
        />
        {/* Ground & Lawn */}
        <rect x="12" y="150" width="296" height="18" rx="9" fill="#E3D9C9" />
        <path d="M22 150 Q160 142 298 150 L298 154 L22 154 Z" fill="#82A953" />

        {/* Left & Right campus buildings */}
        <rect x="52" y="86" width="54" height="64" rx="2" fill="#E9E1CD" />
        <rect x="214" y="86" width="54" height="64" rx="2" fill="#E9E1CD" />
        <rect x="49" y="82" width="58" height="5" rx="1.5" fill="#CBBFA5" />
        <rect x="213" y="82" width="58" height="5" rx="1.5" fill="#CBBFA5" />
        {[62, 82].map((x) =>
          [96, 116].map((y) => (
            <rect key={`lw-${x}-${y}`} x={x} y={y} width="12" height="14" rx="1.5" fill="#5D7489" />
          )),
        )}
        {[226, 246].map((x) =>
          [96, 116].map((y) => (
            <rect key={`rw-${x}-${y}`} x={x} y={y} width="12" height="14" rx="1.5" fill="#5D7489" />
          )),
        )}

        {/* Center Main Block */}
        <rect x="98" y="64" width="124" height="86" rx="2" fill="#F2ECE0" />
        <rect x="94" y="59" width="132" height="6" rx="2" fill="#C9BCA1" />
        <polygon points="94,59 160,36 226,59" fill="#DDD2BC" />
        <polygon points="104,59 160,40 216,59" fill="#F2ECE0" />
        <text
          x="160"
          y="32"
          textAnchor="middle"
          fill="#C40D1B"
          fontSize="24"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          KL
        </text>
        {[110, 128, 184, 202].map((cx) => (
          <rect key={`col-${cx}`} x={cx} y="65" width="7" height="85" fill="#DDD3BE" />
        ))}
        <rect x="142" y="72" width="36" height="14" rx="2" fill="#5D7489" />
        <rect x="142" y="92" width="36" height="14" rx="2" fill="#5D7489" />
        <rect x="144" y="114" width="32" height="36" rx="2" fill="#463E3A" />
        <line x1="160" y1="114" x2="160" y2="150" stroke="#2D2724" strokeWidth="2" />
        <rect x="134" y="148" width="52" height="4" rx="1" fill="#C9BCA1" />

        {/* Trees */}
        <rect x="33" y="116" width="6" height="36" rx="2" fill="#8C6239" />
        <ellipse cx="36" cy="102" rx="22" ry="26" fill="#7CA34D" />
        <ellipse cx="44" cy="108" rx="15" ry="18" fill="#6B923E" />
        <rect x="281" y="116" width="6" height="36" rx="2" fill="#8C6239" />
        <ellipse cx="284" cy="102" rx="22" ry="26" fill="#7CA34D" />
        <ellipse cx="276" cy="108" rx="15" ry="18" fill="#6B923E" />
      </svg>
    </div>
  );
}
