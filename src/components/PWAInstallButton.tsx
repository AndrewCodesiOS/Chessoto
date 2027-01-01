import React, { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { sound } from '../game/audio';

interface PWAInstallButtonProps {
  variant?: 'title' | 'options';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'title' }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClass =
    variant === 'title'
      ? 'w-full rpg-btn px-3.5 sm:px-4 py-2 text-left flex items-center justify-between gap-2 cursor-pointer'
      : 'rpg-btn-primary px-3.5 py-2 font-display text-xs cursor-pointer';

  const handleClick = () => {
    sound.playDialogueBlip();
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClass}
      >
        {variant === 'title' ? (
          <>
            <span className="font-display text-[11px] sm:text-sm flex items-center gap-2">
              <span>▶</span>
              <span>INSTALL ON iOS / ANDROID</span>
            </span>
            <span className="text-[10px] sm:text-xs font-bold text-[#4a3019] shrink-0">
              {isInstallable ? 'INSTALL' : 'HOME SCREEN'}
            </span>
          </>
        ) : (
          '▶ INSTALL ON iOS / ANDROID'
        )}
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3">
          <div className="w-full max-w-sm rpg-parchment p-3.5 sm:p-4 space-y-2.5 text-left">
            <div className="flex items-center justify-between border-b-2 border-[#b59259] pb-1.5">
              <h3 className="font-display text-[11px] sm:text-xs text-[#2b1a0e]">
                INSTALL ON iOS / ANDROID
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer"
              >
                X
              </button>
            </div>

            <div className="space-y-2 text-xs text-[#3b2414] leading-snug">
              <div className="rpg-win95-inset p-2 space-y-1">
                <div className="font-display text-[10px] text-[#2b1a0e]">iOS (SAFARI)</div>
                <ol className="list-decimal pl-4 space-y-0.5">
                  <li>
                    Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                  </li>
                  <li>
                    Tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                  </li>
                </ol>
              </div>

              <div className="rpg-win95-inset p-2 space-y-1">
                <div className="font-display text-[10px] text-[#2b1a0e]">ANDROID (CHROME)</div>
                <ol className="list-decimal pl-4 space-y-0.5">
                  <li>
                    Tap the <strong>Menu (⋮)</strong> button in the top-right corner.
                  </li>
                  <li>
                    Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rpg-btn-primary py-2 font-display text-xs cursor-pointer"
            >
              GOT IT
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-2 left-2 z-[60] bg-[#7c4a12] border-2 border-[#f5d08a] text-[#fff8e6] px-2.5 py-1 font-display text-[10px] shadow-md pointer-events-none">
      OFFLINE MODE · PLAYING LOCALLY
    </div>
  );
};
