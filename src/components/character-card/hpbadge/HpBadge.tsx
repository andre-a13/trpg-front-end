import React from "react";
import { useTranslation } from "react-i18next";
import "./hpbadge.scss";

export interface HpBadgeProps {
  /** Current HP to display (required) */
  currentHp: number;

  /** Max HP to display (required) */
  maxHp: number;

  /** Label next to the value (e.g., "PV", "HP"). Default: "PV" */
  label?: string;

  /** Accessible label override (otherwise auto-generated) */
  ariaLabel?: string;

  /** If true, positions absolutely (top-left of the parent). Default: true */
  absolute?: boolean;

  /** Offset from the top when absolute-positioned (px). Default: 24 */
  offsetTop?: number;

  /** Offset from the left when absolute-positioned (px). Default: 24 */
  offsetLeft?: number;

  /** Show small heart icon before the value. Default: true */
  showIcon?: boolean;

  /** Optional className to extend styling */
  className?: string;

  /** Optional inline style override */
  style?: React.CSSProperties;

  /** Increase current HP (parent handles clamping) */
  onIncreaseHp?: () => void;

  /** Decrease current HP (parent handles clamping) */
  onDecreaseHp?: () => void;
  inlineControls?: boolean;
  pending?: boolean;
}

/**
 * Floating HP bubble for the Character Card.
 * Shows current / max HP and an optional small popup with +/- controls.
 * NOTE: Ensure the parent (card) has `position: relative` for absolute placement.
 */
const HpBadge: React.FC<HpBadgeProps> = ({
  currentHp,
  maxHp,
  label = "PV",
  ariaLabel,
  absolute = true,
  offsetTop = 24,
  offsetLeft = 24,
  showIcon = true,
  className,
  style,
  onIncreaseHp,
  onDecreaseHp,
  inlineControls = false,
  pending = false,
}) => {
  const { t } = useTranslation();
  const [isPopupOpen, setIsPopupOpen] = React.useState(false);

  const hasControls = Boolean(onIncreaseHp || onDecreaseHp);
  const a11y = ariaLabel ?? `${label} ${currentHp} / ${maxHp}`;
  const meterValue = maxHp > 0 ? Math.max(0, Math.min(currentHp / maxHp, 1)) : 0;
  const buttons = {
    minus: { onClick: onDecreaseHp, label: t("characterCard.hp.decrease"), text: "−" },
    plus: { onClick: onIncreaseHp, label: t("characterCard.hp.increase"), text: "+" },
  };
  const order = inlineControls ? ["minus", "plus"] as const : ["plus", "minus"] as const;

  // Inline style uniquement pour la position dynamique
  const containerStyle: React.CSSProperties = {
    position: absolute ? "absolute" : "static",
    top: absolute ? offsetTop : undefined,
    left: absolute ? offsetLeft : undefined,
    ...style,
  };

  const classes = ["hp-badge", className].filter(Boolean).join(" ");

  const togglePopup = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setIsPopupOpen((open) => !open);
  };

  return (
    <div
      className={classes}
      style={containerStyle}
      aria-label={a11y}
      role="status"
    >
      <div className="hp-badge__pill">
        {showIcon && (
          <span className="hp-badge__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="hp-badge__icon-svg">
              <path
                d="M12 21s-7.5-4.7-9.5-8.3C1 10 2.2 6.9 5 6.2 7 5.6 8.9 6.6 10 8c1.1-1.4 3-2.4 5-1.8 2.8.7 4 3.8 2.5 6.5C19.5 16.3 12 21 12 21z"
                fill="currentColor"
              />
            </svg>
          </span>
        )}

        <span className="hp-badge__value">
          <span className="hp-badge__label">{label}</span>
          <span className="hp-badge__number">
            {currentHp} / {maxHp}
          </span>
        </span>

        {inlineControls && (
          <progress className="hp-badge__meter" aria-hidden="true" value={meterValue} max={1} />
        )}

        {hasControls && (
          <>
            {!inlineControls && <button
              type="button"
              className="hp-badge__toggle"
              onClick={togglePopup}
              aria-label={isPopupOpen ? t("characterCard.hp.closeControls") : t("characterCard.hp.openControls")}
            >
              ±
            </button>}

            {(inlineControls || isPopupOpen) && (
              <div
                className={inlineControls ? "hp-badge__inline-controls" : "hp-badge__popup"}
                role="group"
                aria-label={t("characterCard.hp.controls")}
              >
                {order.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`hp-badge__popup-btn hp-badge__popup-btn--${key}`}
                    onClick={buttons[key].onClick}
                    disabled={pending || !buttons[key].onClick || (key === "minus" && currentHp <= 0)}
                    aria-label={buttons[key].label}
                  >
                    {buttons[key].text}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default HpBadge;
