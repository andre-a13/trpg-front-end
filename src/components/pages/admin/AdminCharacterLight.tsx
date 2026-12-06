import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { LightBookResponse, LightWordResponse } from "../../../api/generated/types.gen";
import lightBookService from "../../../services/light-book.service";
import { AdminFeedbackMessage } from "./AdminFields";
import useAdminAction from "./useAdminAction";

function CharacterWords({ slug, known, onUnlock }: { slug: string; known: LightWordResponse[]; onUnlock: (word: LightWordResponse) => void }) {
  const { t } = useTranslation();
  const [words, setWords] = useState<LightWordResponse[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState("");
  const action = useAdminAction();

  useEffect(() => {
    const controller = new AbortController();
    lightBookService.listWords(controller.signal).then((entries) => {
      if (!controller.signal.aborted) setWords(entries.filter((word) => word !== null));
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [attempt]);

  const knownIds = new Set(known.map((word) => word.id));
  const available = words?.filter((word) => !knownIds.has(word.id)) ?? [];
  const selected = available.find((word) => String(word.id) === selectedId);

  return (
    <div className="admin-known-words">
      {known.length ? (
        <ul className="admin-plain-list">{known.map((word) => <li key={word.id}><strong>{word.name}</strong> {word.description}</li>)}</ul>
      ) : <p>{t("lightBook.noKnownWords")}</p>}
      {failed && <AdminFeedbackMessage feedback={{ error: true, message: t("lightBook.errors.catalogue"), retry: () => { setFailed(false); setAttempt((value) => value + 1); } }} />}
      {!words && !failed && <p role="status">{t("common.loading")}</p>}
      {words && (
        <form className="admin-inline-form" onSubmit={(event) => {
          event.preventDefault();
          if (!selected) return;
          void action.run(async () => {
            await lightBookService.unlockWord(slug, selected.id);
            onUnlock(selected);
            setSelectedId("");
          }, "lightBook.wordUnlocked", "lightBook.errors.unlock");
        }}>
          <label className="admin-field">
            {t("lightBook.availableWord")}
            <select value={selectedId} disabled={action.busy || !available.length}
              onChange={(event) => { setSelectedId(event.target.value); action.clearFeedback(); }}>
              <option value="">{t(available.length ? "lightBook.chooseWord" : "lightBook.noAvailableWords")}</option>
              {available.map((word) => <option key={word.id} value={word.id}>{word.name}</option>)}
            </select>
          </label>
          <button className="admin-secondary" type="submit" disabled={!selected || action.busy}>{t("dashboard.workspace.unlock")}</button>
        </form>
      )}
      <AdminFeedbackMessage feedback={action.feedback} />
    </div>
  );
}

export default function AdminCharacterLight({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const [book, setBook] = useState<LightBookResponse | null>(null);
  const [value, setValue] = useState("");
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [showWords, setShowWords] = useState(false);
  const action = useAdminAction();
  const parsed = Number(value);
  const valid = value !== "" && Number.isSafeInteger(parsed) && parsed >= 0;

  useEffect(() => {
    const controller = new AbortController();
    lightBookService.get(slug, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      if (!result || result.slotCount === null) {
        setFailed(true);
        return;
      }
      setBook(result);
      setValue(String(result.slotCount));
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [slug, attempt]);

  function changeValue(next: string) {
    setValue(next);
    action.clearFeedback();
  }

  return (
    <section className="admin-light-settings" aria-label={t("mobile.light.title")}>
      <h4>{t("mobile.light.title")}</h4>
      {!book && !failed && <p role="status">{t("common.loading")}</p>}
      {failed && <AdminFeedbackMessage feedback={{ error: true, message: t("lightBook.settings.loadError"), retry: () => { setFailed(false); setAttempt((count) => count + 1); } }} />}
      {book && (
        <>
          <form onSubmit={(event) => {
            event.preventDefault();
            if (!valid || parsed === book.slotCount) return;
            void action.run(async () => {
              const { slotCount } = await lightBookService.setSlots(slug, parsed);
              setBook((current) => current && { ...current, slotCount });
              setValue(String(slotCount));
            }, "lightBook.settings.saved", "lightBook.settings.error");
          }}>
            <label className="admin-field" htmlFor="admin-light-slots">{t("lightBook.settings.slots")}</label>
            <div className="admin-light-settings__actions">
              <div className="admin-stepper">
                <button type="button" aria-label={t("dashboard.workspace.fewerSlots")} disabled={action.busy || !valid || parsed <= 0}
                  onClick={() => changeValue(String(parsed - 1))}>−</button>
                <input id="admin-light-slots" type="number" min={0} step={1} max={Number.MAX_SAFE_INTEGER}
                  required value={value} disabled={action.busy} onChange={(event) => changeValue(event.target.value)} />
                <button type="button" aria-label={t("dashboard.workspace.moreSlots")} disabled={action.busy || !valid || parsed >= Number.MAX_SAFE_INTEGER}
                  onClick={() => changeValue(String(parsed + 1))}>+</button>
              </div>
              <button type="submit" className="admin-secondary" disabled={!valid || parsed === book.slotCount || action.busy}>
                {t("lightBook.settings.save")}
              </button>
            </div>
          </form>
          <AdminFeedbackMessage feedback={action.feedback} />
          <details onToggle={(event) => setShowWords(event.currentTarget.open)}>
            <summary>{t("dashboard.workspace.showKnownWords")}</summary>
            {showWords && <CharacterWords slug={slug} known={book.words} onUnlock={(word) => {
              setBook((current) => current && (current.words.some((item) => item.id === word.id)
                ? current : { ...current, words: [...current.words, word] }));
            }} />}
          </details>
        </>
      )}
    </section>
  );
}
