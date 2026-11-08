import { useEffect } from "react";
import { createPortal } from "react-dom";

export default function ReadingLoadingOverlay() {
  useEffect(() => {
    const rootOverflow = document.documentElement.style.overflow;
    const bodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = rootOverflow;
      document.body.style.overflow = bodyOverflow;
    };
  }, []);

  return createPortal(
    <div aria-busy="true" aria-live="polite" className="fullscreen-overlay reading-loading-overlay" role="status">
      <div className="reading-loading-content">
        <div aria-hidden="true" className="reading-loading-orbit">
          <span className="reading-loading-card">✦</span>
        </div>
        <p className="section-kicker">占卜进行中</p>
        <h2 className="reading-loading-title">正在为你解牌</h2>
        <p className="reading-loading-copy">正在结合你的问题与牌面整理完整解读</p>
        <span aria-hidden="true" className="reading-loading-dots"><i /><i /><i /></span>
      </div>
    </div>,
    document.body,
  );
}
