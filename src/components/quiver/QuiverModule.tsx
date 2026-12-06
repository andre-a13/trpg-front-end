import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { QuiverActionRequest, QuiverResponse } from "../../api/generated/types.gen";
import quiverService from "../../services/quiver.service";
import "./quiver.scss";

type Arrow = QuiverResponse["arrows"][number];
type Action = QuiverActionRequest["action"];

function ArrowIcon({ arrow }: { arrow: Arrow }) {
  return <img src={`/assets/quiver/${arrow}.svg`} alt="" aria-hidden="true" width="36" height="36" />;
}

function ArrowEffect({ arrow }: { arrow: Arrow }) {
  const { t } = useTranslation();
  return (
    <div className="quiver__effect">
      <ArrowIcon arrow={arrow} />
      <div>
        <strong>{t(`quiver.arrows.${arrow}.name`)}</strong>
        <p>{t(`quiver.arrows.${arrow}.effect`)}</p>
      </div>
    </div>
  );
}

export default function QuiverModule({ slug, canPlay }: { slug: string; canPlay: boolean }) {
  const { t } = useTranslation();
  const [quiver, setQuiver] = useState<QuiverResponse | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    quiverService.get(slug, request.signal).then((state) => {
      if (!request.signal.aborted) setQuiver(state);
    }).catch(() => {
      if (!request.signal.aborted) setLoadError(true);
    });
    return () => request.abort();
  }, [slug, attempt]);

  async function play(action: Action) {
    if (!quiver || !canPlay || pending) return;
    setPending(true);
    setActionError(false);
    try {
      setQuiver(await quiverService.applyAction(slug, { action, revision: quiver.revision }));
    } catch {
      setActionError(true);
      try {
        setQuiver(await quiverService.get(slug));
      } catch {
        setQuiver(null);
        setLoadError(true);
      }
    } finally {
      setPending(false);
    }
  }

  if (!quiver) {
    return loadError ? (
      <div className="quiver">
        <p role="alert">{t("quiver.loadError")}</p>
        <button type="button" onClick={() => { setLoadError(false); setAttempt((value) => value + 1); }}>
          {t("quiver.retry")}
        </button>
      </div>
    ) : <p role="status">{t("common.loading")}</p>;
  }

  const [next] = quiver.arrows;

  return (
    <div className="quiver" aria-busy={pending}>
      <ol className="quiver__queue" role="list" aria-label={t("quiver.draw")}>
        {quiver.arrows.map((arrow, index) => (
          <li key={index} aria-current={index === 0 ? "true" : undefined} title={t(`quiver.arrows.${arrow}.name`)}>
            <ArrowIcon arrow={arrow} />
            <span className="quiver__arrow-name">{t(`quiver.arrows.${arrow}.name`)}</span>
          </li>
        ))}
      </ol>
      <div className="quiver__slots">
        <section>
          <h3>{t("quiver.next")}</h3>
          <ArrowEffect arrow={next} />
        </section>
        <section>
          <h3>{t("quiver.reserve")}</h3>
          {quiver.reserved ? <ArrowEffect arrow={quiver.reserved} /> : <p>{t("quiver.emptyReserve")}</p>}
        </section>
      </div>
      {canPlay && (
        <div className="quiver__actions">
          <button type="button" disabled={pending} onClick={() => void play("shoot_next")}>
            {t("quiver.shootNext")}
          </button>
          <button type="button" disabled={pending || quiver.reserved !== null} onClick={() => void play("reserve_next")}>
            {t("quiver.reserveNext")}
          </button>
          <button type="button" disabled={pending || quiver.reserved === null} onClick={() => void play("shoot_reserved")}>
            {t("quiver.shootReserved")}
          </button>
        </div>
      )}
      <div role="status" className="quiver__last">
        {quiver.lastShot && (
          <>
            <p><strong>{t("quiver.lastShot", { arrow: t(`quiver.arrows.${quiver.lastShot}.name`) })}</strong></p>
            <p>{t(`quiver.arrows.${quiver.lastShot}.effect`)}</p>
          </>
        )}
      </div>
      {actionError && <p role="alert">{t("quiver.actionError")}</p>}
    </div>
  );
}
