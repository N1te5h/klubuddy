import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  BottomCornerWave,
  CampusIllustration,
  KluLogo,
  KluWordmark,
  SimplifiedUnderlineSwash,
  TopCornerWave,
} from '../components/BrandMark';

interface OnboardingScreenProps {
  onComplete: () => void;
}

const SLIDES = [
  {
    lead: 'Your College,',
    accent: 'Simplified',
    subtitle: 'Timetable • Attendance • Friends',
    caption: 'All in one place',
  },
  {
    lead: 'Track Every',
    accent: 'Class & Lab',
    subtitle: 'Subject Rings • Period View • Weekly Grid',
    caption: 'Stay ahead of every trimester',
  },
  {
    lead: 'Stay Synced',
    accent: 'With Friends',
    subtitle: 'Compare Schedules • Permissions • Batch Directory',
    caption: 'Built for KL University Y26',
  },
];

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [step, setStep] = useState(0);
  const current = SLIDES[step];

  const handleNext = () => {
    if (step < SLIDES.length - 1) {
      setStep((prev) => prev + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="min-h-dvh w-full bg-white flex flex-col lg:grid lg:grid-cols-2 relative overflow-hidden">
      {/* Left Desktop Showcase */}
      <div className="hidden lg:flex flex-col justify-between bg-[#F2F8FF] p-12 border-r border-black/[0.05] relative overflow-hidden">
        <div className="relative z-10 flex items-center gap-3">
          <KluLogo className="w-10 h-10" />
          <KluWordmark size="md" />
        </div>
        <div className="max-w-[440px] mx-auto w-full relative z-10">
          <CampusIllustration />
        </div>
        <p className="text-[13px] text-[#6B7280] font-medium relative z-10">
          KL University Student Hub • Timetable, Attendance &amp; Campus Sync
        </p>
      </div>

      {/* Right / Mobile Onboarding Flow */}
      <div className="relative flex-1 flex flex-col justify-between min-h-dvh">
        {/* Top Mobile Corner Wave + Skip */}
        <div className="relative w-full">
          <div className="lg:hidden">
            <TopCornerWave compact />
          </div>
          <div className="absolute top-3 right-4 lg:static lg:px-10 lg:pt-8 flex justify-end z-10">
            <button
              type="button"
              onClick={onComplete}
              className="min-h-[44px] px-3 text-[15px] font-bold text-[#236CA9] hover:opacity-80 active:scale-[0.97] transition-all"
            >
              Skip
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex flex-col items-center text-center my-auto px-5 py-2 max-w-[460px] mx-auto w-full z-10">
          <div className="w-full max-w-[325px] mb-6 lg:hidden">
            <CampusIllustration />
          </div>

          <h1 className="font-display text-[29px] lg:text-[36px] font-extrabold text-[#202A35] leading-[1.15] text-balance">
            {current.lead}
            <span className="block text-[#236CA9] mt-0.5">{current.accent}</span>
          </h1>
          <SimplifiedUnderlineSwash className="w-36 h-4 mt-1" />

          <p className="mt-4 text-[14.5px] lg:text-[16px] font-medium text-[#4B5563]">
            {current.subtitle}
          </p>
          <p className="mt-0.5 text-[13.5px] lg:text-[14.5px] text-[#6B7280]">{current.caption}</p>

          {/* Pagination Dots */}
          <div className="flex items-center justify-center gap-2.5 mt-6">
            {SLIDES.map((s, idx) => (
              <button
                key={s.accent}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setStep(idx)}
                className={`h-2.5 rounded-full transition-all duration-200 ${
                  idx === step ? 'w-6 bg-[#236CA9]' : 'w-2.5 bg-[#D8D4DA]'
                }`}
              />
            ))}
          </div>

          {/* Primary Pill CTA */}
          <button
            type="button"
            onClick={handleNext}
            className="mt-7 w-full h-12 rounded-full bg-[#236CA9] hover:bg-[#1B5587] text-white font-display font-bold text-[15.5px] flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(35,108,169,0.28)] active:scale-[0.98] transition-all"
          >
            <span>{step === SLIDES.length - 1 ? 'Get Started' : 'Next'}</span>
            <ArrowRight className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="lg:hidden mt-2">
          <BottomCornerWave />
        </div>
        <div className="hidden lg:block h-6" />
      </div>
    </div>
  );
}
