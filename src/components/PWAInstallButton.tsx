import React, { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { sound } from '../game/audio';

interface PWAInstallButtonProps {
  variant?: 'title' | 'options';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'title' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClass =
    variant === 'title'
      ? 'w-full rpg-btn px-3.5 sm:px-4 py-2 text-left flex items-center justify-between gap-2 cursor-pointer'
      : 'rpg-btn-primary px-3.5 py-2 font-display text-xs cursor-pointer';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          sound.playDialogueBlip();
          void install();
        }}
        className={buttonClass}
      >
        {variant === 'title' ? (
          <>
            <span className="font-display text-xs sm:text-sm flex items-center gap-2">
              <span>▶</span>
              <span>INSTALL APP</span>
            </span>
            <span className="text-[10px] sm:text-xs font-bold text-[#4a3019]">PLAY OFFLINE</span>
          </>
        ) : (
          '▶ INSTALL APP'
        )}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            sound.playDialogueBlip();
            setShowIOSGuide(true);
          }}
          className={buttonClass}
        >
          {variant === 'title' ? (
            <>
              <span className="font-display text-xs sm:text-sm flex items-center gap-2">
                <span>▶</span>
                <span>INSTALL ON iOS</span>
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-[#4a3019]">HOME SCREEN</span>
            </>
          ) : (
            '▶ INSTALL ON iOS'
          )}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rpg-parchment p-4 space-y-3 text-left">
              <div className="flex items-center justify-between border-b-2 border-[#b59259] pb-1.5">
                <h3 className="font-display text-xs text-[#2b1a0e]">INSTALL CHESSOTO ON iOS</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="rpg-btn px-2 py-0.5 font-display text-[10px] cursor-pointer"
                >
                  X
                </button>
              </div>
              <ol className="space-y-1.5 text-xs sm:text-sm text-[#3b2414] leading-snug list-decimal pl-4">
                <li>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> to launch Chessoto full-screen with the chessboard icon.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rpg-btn-primary py-2 font-display text-xs cursor-pointer"
              >
                GOT IT
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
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
