import type { Spread, SpreadType } from "../types";

interface SpreadSelectorProps {
  spreads: Spread[];
  selected: SpreadType;
  description: string;
  disabled?: boolean;
  onChange: (spread: SpreadType) => void;
}

export default function SpreadSelector({ spreads, selected, description, disabled = false, onChange }: SpreadSelectorProps) {
  return (
    <section className="panel draw-spread-panel">
      <div>
        <p className="section-kicker">选择牌阵</p>
        <h2 className="font-display text-2xl text-paleGold">选择牌阵</h2>
        <p className="mt-2 text-sm leading-6 text-[#b8aa9a]">{description}</p>
      </div>
      <div className="draw-spread-list" aria-label="选择牌阵">
        {spreads.map((spread) => (
          <button
            aria-pressed={selected === spread.id}
            className={`choice-card draw-spread-option ${selected === spread.id ? "choice-card-active" : ""}`}
            disabled={disabled}
            key={spread.id}
            onClick={() => onChange(spread.id)}
            type="button"
          >
            <span className="spread-glyph" aria-hidden="true">
              {spread.positions.map((position) => <i key={position} />)}
            </span>
            <div className="flex items-center justify-between gap-3">
              <strong>{spread.name}</strong>
              <span className="draw-spread-count">{spread.positions.length} 张</span>
            </div>
            <span>{spread.description}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
