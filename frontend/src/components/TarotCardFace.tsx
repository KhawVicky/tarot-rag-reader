import { useState } from "react";

import type { CardCatalogItem, DrawnCard } from "../types";

const SUIT_SYMBOLS: Record<string, string> = {
  权杖: "♨",
  圣杯: "◖",
  宝剑: "⚔",
  星币: "✦",
};

const MAJOR_SYMBOLS: Record<string, string> = {
  愚人: "0",
  魔术师: "✧",
  女祭司: "☾",
  女皇: "♜",
  皇帝: "♛",
  教皇: "☥",
  恋人: "♢",
  战车: "☍",
  力量: "∞",
  隐士: "✦",
  命运之轮: "☼",
  正义: "⚖",
  倒吊人: "⟲",
  死神: "☠",
  节制: "☯",
  恶魔: "♆",
  高塔: "ϟ",
  星星: "✶",
  月亮: "☾",
  太阳: "☉",
  审判: "♩",
  世界: "◎",
};

const RIDER_WAITE_IMAGE_BASE = "https://raw.githubusercontent.com/sixseeds/tarot-api/main/cards";

const SUIT_IMAGE_CODES: Record<string, string> = {
  权杖: "wa",
  圣杯: "cu",
  宝剑: "sw",
  星币: "pe",
};

interface TarotCardFaceProps {
  card: DrawnCard;
  details?: CardCatalogItem;
}

export default function TarotCardFace({ card, details }: TarotCardFaceProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const symbol = details?.arcana === "major" ? MAJOR_SYMBOLS[card.card_name] : SUIT_SYMBOLS[details?.suit ?? ""];
  const arcanaLabel = details?.arcana === "major" ? `大阿卡那 · ${details.number ?? ""}` : `${details?.suit ?? "小阿卡那"} · ${details?.number ?? ""}`;
  const orientationLabel = card.orientation === "upright" ? "正位" : "逆位";
  const imageCode = details
    ? details.arcana === "major"
      ? `ar${String(details.number ?? 0).padStart(2, "0")}`
      : `${SUIT_IMAGE_CODES[details.suit ?? ""] ?? ""}${String(details.number ?? 0).padStart(2, "0")}`
    : "";
  const imageUrl = imageCode ? `${RIDER_WAITE_IMAGE_BASE}/${imageCode}.jpg` : "";

  if (imageUrl && !imageFailed) {
    return (
      <div className={`classic-card classic-card-image-card ${card.orientation === "reversed" ? "classic-card-reversed" : ""}`} role="img" aria-label={`${card.card_name} ${orientationLabel}`}>
        <img
          alt={`${card.card_name} ${orientationLabel}`}
          className="classic-card-image"
          decoding="async"
          loading="eager"
          onError={() => setImageFailed(true)}
          src={imageUrl}
        />
        <div className="classic-card-image-label">
          <span>{card.card_name}</span>
          <span>{orientationLabel}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`classic-card ${card.orientation === "reversed" ? "classic-card-reversed" : ""}`} role="img" aria-label={`${card.card_name} ${orientationLabel}`}>
      <div className="classic-card-frame">
        <div className="classic-card-corner">
          <span>{details?.number ?? "?"}</span>
          <span>{card.orientation === "upright" ? "↑" : "↓"}</span>
        </div>
        <div className="classic-card-art">
          <span className="classic-card-symbol">{symbol ?? "✦"}</span>
          <span className="classic-card-arcana">
            {details?.element ?? "神秘"} · {arcanaLabel}
          </span>
        </div>
        <div className="classic-card-name">{card.card_name}</div>
        <div className="classic-card-orientation">{orientationLabel}</div>
        <div className="classic-card-keywords">{details?.keywords?.slice(0, 3).join(" · ") ?? "牌义探索"}</div>
      </div>
    </div>
  );
}
