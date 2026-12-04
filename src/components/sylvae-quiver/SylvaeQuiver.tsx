import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import ours from "../../assets/sylvae-quiver/ours.svg";
import loup from "../../assets/sylvae-quiver/loup.svg";
import chouette from "../../assets/sylvae-quiver/chouette.svg";
import vipere from "../../assets/sylvae-quiver/vipere.svg";
import { ARROW_TYPES, drawArrows, readQuiver, applyArrowAction, type ArrowType, type QuiverAction } from "./quiver";
import "./sylvae-quiver.scss";

const icons: Record<ArrowType, string> = { ours, loup, chouette, vipere };

export default function SylvaeQuiver({ characterId, viewerId }: { characterId: number; viewerId: number }) {
  const { t } = useTranslation();
  const storageKey = `trpg-sylvae-quiver:v1:${viewerId}:${characterId}`;
  const [quiver, setQuiver] = useState(() => {
    try {
      const stored = readQuiver(window.localStorage.getItem(storageKey));
      if (stored) return stored;
    } catch { /* The module still works without local storage. */ }
    return { draw: drawArrows(), next: 0, reserve: null };
  });
  const [last, setLast] = useState<{ action: QuiverAction; arrow: ArrowType } | null>(null);
  const [storageFailed, setStorageFailed] = useState(false);
  const nextArrow = quiver.draw[quiver.next];
  const name = (arrow: ArrowType) => t(`sylvaeQuiver.arrows.${arrow}.name`);
  const effect = (arrow: ArrowType) => t(`sylvaeQuiver.arrows.${arrow}.effect`);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(quiver));
      setStorageFailed(false);
    } catch {
      setStorageFailed(true);
    }
  }, [storageKey, quiver]);

  function handle(action: QuiverAction) {
    const result = applyArrowAction(quiver, action);
    if (!result) return;
    setQuiver(result.state);
    setLast({ action, arrow: result.arrow });
  }

  return (
    <div className="sylvae-quiver">
      <p className="sylvae-quiver__caption">{t("sylvaeQuiver.rules")}</p>
      <ol className="sylvae-quiver__draw" aria-label={t("sylvaeQuiver.draw")}>
        {quiver.draw.map((arrow, index) => (
          <li
            key={index}
            aria-current={index === quiver.next ? "step" : undefined}
            className={index < quiver.next ? "sylvae-quiver__spent" : undefined}
            title={effect(arrow)}
          >
            <small>{index + 1}</small>
            <img src={icons[arrow]} alt="" />
            <strong>{name(arrow)}</strong>
          </li>
        ))}
      </ol>
      <div className="sylvae-quiver__summary">
        <p><strong>{t("sylvaeQuiver.nextArrow", { arrow: name(nextArrow) })}</strong><br />{effect(nextArrow)}</p>
        <p><strong>{t("sylvaeQuiver.reserve")}</strong><br />
          {quiver.reserve ? <span className="sylvae-quiver__reserve" title={effect(quiver.reserve)}><img src={icons[quiver.reserve]} alt="" />{name(quiver.reserve)}</span> : t("sylvaeQuiver.emptyReserve")}
        </p>
      </div>
      <div className="sylvae-quiver__actions">
        <button type="button" onClick={() => handle("shoot")}>{t("sylvaeQuiver.shoot")}</button>
        <button type="button" disabled={quiver.reserve !== null} onClick={() => handle("save")}>{t("sylvaeQuiver.save")}</button>
        <button type="button" disabled={quiver.reserve === null} onClick={() => handle("shootReserve")}>{t("sylvaeQuiver.shootReserve")}</button>
      </div>
      <p className="sylvae-quiver__status" role="status">
        {last && t(last.action === "save" ? "sylvaeQuiver.saved" : "sylvaeQuiver.shot", { arrow: name(last.arrow) })}
      </p>
      {storageFailed && <p role="alert">{t("sylvaeQuiver.storageError")}</p>}
      <details className="sylvae-quiver__legend">
        <summary>{t("sylvaeQuiver.legend")}</summary>
        <ul>
          {ARROW_TYPES.map(arrow => <li key={arrow}><img src={icons[arrow]} alt="" /><span><b>{name(arrow)}</b> · {effect(arrow)}</span></li>)}
        </ul>
      </details>
    </div>
  );
}
