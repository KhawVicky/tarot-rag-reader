import { Component, lazy, Suspense, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

const ShuffleScene = lazy(() => import("./ShuffleScene"));

function supportsWebGL() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function ShuffleFallback({ onComplete, reducedMotion = false }: { onComplete?: () => void; reducedMotion?: boolean }) {
  useEffect(() => {
    if (!onComplete) return;
    const timeout = window.setTimeout(onComplete, reducedMotion ? 350 : 3300);
    return () => window.clearTimeout(timeout);
  }, [onComplete, reducedMotion]);

  return (
    <div className="shuffle-fallback">
      {Array.from({ length: 9 }, (_, index) => (
        <span
          className="shuffle-fallback-card"
          key={index}
          style={{
            "--fallback-x": `${(index - 4) * 15}px`,
            "--fallback-angle": `${(index - 4) * -7}deg`,
            "--fallback-reverse-angle": `${(index - 4) * 7}deg`,
            "--card-delay": `${index * 30}ms`,
          } as CSSProperties}
        >
          <span>✦</span>
        </span>
      ))}
    </div>
  );
}

class SceneBoundary extends Component<{ children: ReactNode; onComplete: () => void }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? <ShuffleFallback onComplete={this.props.onComplete} /> : this.props.children;
  }
}

interface ShuffleOverlayProps {
  exiting: boolean;
  onComplete: () => void;
  reshuffling: boolean;
}

export default function ShuffleOverlay({ exiting, onComplete, reshuffling }: ShuffleOverlayProps) {
  const [reducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [canRender3d] = useState(() => !reducedMotion && supportsWebGL());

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

  return createPortal((
    <div aria-busy="true" aria-live="polite" className={`fullscreen-overlay shuffle-overlay ${exiting ? "shuffle-overlay-exiting" : ""}`} role="status">
      <div className="shuffle-overlay-content">
        <div aria-hidden="true" className="shuffle-stage">
          <div className="shuffle-stage-glow" />
          <div className="shuffle-stage-ring shuffle-stage-ring-outer" />
          <div className="shuffle-stage-ring shuffle-stage-ring-inner" />
          <span className="shuffle-stage-star shuffle-stage-star-one">✧</span>
          <span className="shuffle-stage-star shuffle-stage-star-two">✦</span>
          <span className="shuffle-stage-star shuffle-stage-star-three">✧</span>
          {!canRender3d ? (
            <ShuffleFallback onComplete={onComplete} reducedMotion={reducedMotion} />
          ) : (
            <SceneBoundary onComplete={onComplete}>
              <Suspense fallback={<ShuffleFallback />}>
                <ShuffleScene onComplete={onComplete} />
              </Suspense>
            </SceneBoundary>
          )}
        </div>
        <div className="shuffle-overlay-caption">
          <span className="shuffle-caption-ornament" aria-hidden="true">✦</span>
          <span className="shuffle-caption-title">{reshuffling ? "正在重新洗牌" : "正在洗牌"}</span>
          <span className="shuffle-caption-hint">静下心来，等待牌阵展开</span>
        </div>
      </div>
    </div>
  ), document.body);
}
