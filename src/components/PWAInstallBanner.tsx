import { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({
  variant = 'pill',
}: {
  variant?: 'pill' | 'card' | 'sidebar';
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="w-full bg-white rounded-[18px] px-4 py-3.5 shadow-[0_3px_12px_rgba(35,108,169,0.06)] border border-black/[0.03] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <Smartphone className="w-5 h-5 text-[#16A34A] shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-[14.5px] font-extrabold text-[#202A35]">
                Installed App &amp; Offline Ready
              </p>
              <p className="text-[11.5px] text-[#778391] truncate">
                Your timetable &amp; student data work without internet
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold inline-flex items-center gap-1 shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Active
          </span>
        </div>
      );
    }
    return null;
  }

  const handlePress = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  if (variant === 'pill' && !isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={() => void handlePress()}
          className="w-full bg-white rounded-[18px] px-4 py-3.5 shadow-[0_3px_12px_rgba(35,108,169,0.06)] border border-[#236CA9]/15 flex items-center justify-between gap-3 text-left hover:bg-[#EAF5FF]/60 transition-colors"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <Download className="w-5 h-5 text-[#236CA9] shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-[14.5px] font-extrabold text-[#202A35]">
                Install KLEF Buddy App
              </p>
              <p className="text-[11.5px] text-[#778391] truncate">
                {isInstallable
                  ? 'Add to home screen for instant offline access'
                  : isIOS
                  ? 'Tap to install on iPhone / iPad home screen'
                  : 'Download as a mobile app for offline use'}
              </p>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-[#236CA9] text-white text-[11.5px] font-bold shrink-0">
            Install
          </span>
        </button>
      ) : variant === 'sidebar' ? (
        <button
          type="button"
          onClick={() => void handlePress()}
          className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-[13px] font-semibold bg-[#EAF5FF] text-[#236CA9] hover:bg-[#D7ECFF] transition-colors"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{isIOS && !isInstallable ? 'Install on iOS' : 'Install App'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handlePress()}
          className="h-8 px-3 rounded-full bg-[#EAF5FF] text-[#236CA9] hover:bg-[#D7ECFF] text-[11.5px] font-bold inline-flex items-center gap-1.5 active:scale-95 transition-all shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isIOS && !isInstallable ? 'Add App' : 'Install App'}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] bg-white rounded-3xl p-5 shadow-xl space-y-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center shrink-0">
                  {isIOS ? <Share className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-display text-[16px] font-extrabold text-[#202A35]">
                    {isIOS ? 'Install on iPhone / iPad' : 'Install KLEF Buddy App'}
                  </h3>
                  <p className="text-[11.5px] text-[#778391]">Works offline after login</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowGuide(false)}
                className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-[#778391] hover:bg-black/5"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-[13px] text-[#334155] space-y-2 rounded-2xl bg-[#F5F7FA] p-3.5">
                <li>
                  1. Tap the <strong>Share</strong> icon in the Safari toolbar.
                </li>
                <li>
                  2. Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  3. Open <strong>KLEF Buddy</strong> from your home screen — your logged-in timetable and profile work offline.
                </li>
              </ol>
            ) : (
              <ol className="text-[13px] text-[#334155] space-y-2 rounded-2xl bg-[#F5F7FA] p-3.5">
                <li>
                  1. Open your browser menu (<strong>⋮</strong> in Chrome or Edge).
                </li>
                <li>
                  2. Tap <strong>Install App</strong> or <strong>Add to Home screen</strong>.
                </li>
                <li>
                  3. Launch <strong>KLEF Buddy</strong> anytime — once logged in, it runs offline automatically.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full h-11 rounded-full bg-[#236CA9] text-white font-display font-bold text-[14px]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.9rem+env(safe-area-inset-bottom))] lg:bottom-5 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-full bg-[#202A35] text-white text-[12px] font-semibold shadow-lg flex items-center gap-2 whitespace-nowrap border border-white/10"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#BAE0FD] shrink-0" />
      <span>Offline Mode — Saved data active</span>
    </div>
  );
}
