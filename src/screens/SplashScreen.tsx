import { useEffect, useState } from 'react';
import {
  BottomCornerWave,
  KluLogo,
  KluWordmark,
  TopCornerWave,
} from '../components/BrandMark';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [progress, setProgress] = useState(28);

  useEffect(() => {
    const step1 = window.setTimeout(() => setProgress(76), 250);
    const step2 = window.setTimeout(() => setProgress(100), 1000);
    const timer = window.setTimeout(() => {
      onFinish();
    }, 1500);
    return () => {
      window.clearTimeout(step1);
      window.clearTimeout(step2);
      window.clearTimeout(timer);
    };
  }, [onFinish]);

  return (
    <div
      onClick={onFinish}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onFinish();
      }}
      className="relative min-h-dvh w-full bg-white overflow-hidden flex flex-col items-center justify-between cursor-pointer select-none"
    >
      <div className="w-full max-w-[540px] lg:max-w-full mr-auto">
        <TopCornerWave />
      </div>

      {/* Centered branding */}
      <div className="flex flex-col items-center justify-center px-6 -mt-6 text-center z-10">
        <div className="mb-3 flex items-center justify-center">
          <KluLogo
            variant="bare"
            className="w-[108px] h-[108px] drop-shadow-[0_6px_16px_rgba(35,108,169,0.14)]"
          />
        </div>
        <KluWordmark size="xl" />
        <p className="mt-2 text-[15px] font-medium text-[#4B5563]">
          KL University Student Hub
        </p>

        {/* Centered red loading bar track */}
        <div className="mt-7 w-36 h-1.5 rounded-full bg-[#D7ECFF] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#236CA9] transition-[width] duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="w-full">
        <BottomCornerWave
          showCampus
          footerSubLabel="Powered for"
          footerLabel="KL University"
        />
      </div>
    </div>
  );
}
