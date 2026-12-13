import React, { useEffect, useRef, useState } from 'react';
import { INITIAL_PROGRESS, nextTrickleProgress } from '../utils/loadingProgress';

interface TopProgressBarProps {
  isLoading: boolean;
}

/**
 * YouTube-style razor-thin top progress bar.
 * Immediately jumps to ~22% on navigation/search start, smoothly trickles toward 92%,
 * and snaps cleanly to 100% then fades out upon completion using GPU-composited transforms.
 */
export const TopProgressBar: React.FC<TopProgressBarProps> = ({ isLoading }) => {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const wasLoadingRef = useRef(false);

  useEffect(() => {
    let trickleTimer: number | undefined;
    let hideTimer: number | undefined;

    if (isLoading) {
      wasLoadingRef.current = true;
      setVisible(true);
      setProgress((prev) => (prev < INITIAL_PROGRESS ? INITIAL_PROGRESS : prev));

      trickleTimer = window.setInterval(() => {
        setProgress((prev) => nextTrickleProgress(prev));
      }, 170);
    } else if (wasLoadingRef.current) {
      wasLoadingRef.current = false;
      setProgress(100);
      hideTimer = window.setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 280);
    }

    return () => {
      if (trickleTimer) window.clearInterval(trickleTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, [isLoading]);

  return (
    <div
      data-testid="top-loading-bar"
      data-loading={isLoading ? 'true' : 'false'}
      aria-hidden="true"
      className={`fixed top-0 left-0 right-0 z-50 h-[3px] pointer-events-none transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="w-full h-full bg-white/[0.04] overflow-hidden">
        <div
          className="h-full w-full origin-left bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#93C5FD] transition-transform duration-200 ease-out"
          style={{
            transform: `scaleX(${Math.max(0, Math.min(1, progress / 100))})`,
          }}
        />
      </div>
    </div>
  );
};
