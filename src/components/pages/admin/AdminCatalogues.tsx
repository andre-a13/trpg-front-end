import { useEffect, useRef, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Plus } from "lucide-react";
import { Link, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import type { LightWordAdminResponse, LightWordResponse } from "../../../api/generated/types.gen";
import type Character from "../../../models/character";
import lightBookService from "../../../services/light-book.service";
import InventionCatalog from "../../inventions/InventionCatalog";
import LightWordCreateForm from "../../light-book/LightWordCreateForm";
import { withOrigin } from "../../navigation/navigationPaths";
import { AdminFeedbackMessage, AdminSearch } from "./AdminFields";
import useAdminAction from "./useAdminAction";

type Catalogue = "light" | "inventions";

function UnlockWord({ word, characters }: { word: LightWordResponse; characters: Character[] }) {
  const { t } = useTranslation();
  const [character, setCharacter] = useState("");
  const action = useAdminAction();
  return (
    <form className="admin-inline-form" onSubmit={(event) => {
      event.preventDefault();
      if (!character) return;
      void action.run(() => lightBookService.unlockWord(character, word.id), "lightBook.wordUnlocked", "lightBook.errors.unlock");
    }}>
      <label className="admin-field">{t("lightBook.catalogue.character")}
        <select required disabled={action.busy || !characters.length} value={character}
          onChange={(event) => { setCharacter(event.target.value); action.clearFeedback(); }}>
          <option value="">{t("lightBook.catalogue.chooseCharacter")}</option>
          {characters.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
        </select>
      </label>
      <button type="submit" className="admin-primary" disabled={action.busy || !character}>{t("dashboard.workspace.unlock")}</button>
      <AdminFeedbackMessage feedback={action.feedback} />
    </form>
  );
}

function EditWord({ word, onSave, onCancel }: {
  word: LightWordAdminResponse;
  onSave: (updated: LightWordAdminResponse) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(word.name);
  const [description, setDescription] = useState(word.description);
  const [translation, setTranslation] = useState(word.translation ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const translationChanged = translation.trim() !== (word.translation ?? "");
  const changed = name.trim() !== word.name || description.trim() !== word.description || translationChanged;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !name.trim() || !changed) return;
    setSaving(true);
    setError(null);
    try {
      onSave(await lightBookService.updateWord(word.id, name, description, translationChanged ? translation : undefined));
    } catch (cause) {
      const duplicate = isAxiosError(cause) && cause.response?.status === 409;
      setError(duplicate ? "lightBook.errors.duplicate" : "lightBook.errors.update");
      setSaving(false);
    }
  }

  return (
    <form className="admin-stack-form admin-word-edit" aria-busy={saving} onSubmit={(event) => void save(event)}>
      <label>{t("lightBook.wordName")}
        <input autoFocus required maxLength={200} disabled={saving} value={name}
          onChange={(event) => { setName(event.target.value); setError(null); }} />
      </label>
      <label>{t("lightBook.wordTranslation")}
        <input maxLength={120} disabled={saving} value={translation}
          onChange={(event) => { setTranslation(event.target.value); setError(null); }} />
      </label>
      <label>{t("lightBook.wordDescription")}
        <textarea maxLength={2000} rows={3} disabled={saving} value={description}
          onChange={(event) => { setDescription(event.target.value); setError(null); }} />
      </label>
      <div className="admin-record__actions">
        <button type="submit" className="admin-primary" disabled={saving || !name.trim() || !changed}>
          {t(saving ? "lightBook.savingWord" : "common.actions.save")}
        </button>
        <button type="button" className="admin-secondary" disabled={saving} onClick={onCancel}>
          {t("common.actions.cancel")}
        </button>
      </div>
      {error && <AdminFeedbackMessage feedback={{ message: t(error), error: true }} />}
    </form>
  );
}

function AdminLightCatalogue({ characters }: { characters: Character[] }) {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const [words, setWords] = useState<LightWordAdminResponse[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [selectedWord, setSelectedWord] = useState<number | null>(null);
  const [editingWord, setEditingWord] = useState<number | null>(null);
  const [updatedWord, setUpdatedWord] = useState<string | null>(null);
  const editTrigger = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const request = new AbortController();
    lightBookService.listWords(request.signal).then((values) => {
      if (!request.signal.aborted) setWords(values.filter((word) => word !== null).map((word) => ({
        ...word,
        translation: "translation" in word ? word.translation : null,
      })));
    }).catch(() => {
      if (!request.signal.aborted) setError(true);
    });
    return () => request.abort();
  }, [attempt]);

  useEffect(() => {
    if (editingWord !== null || !editTrigger.current) return;
    editTrigger.current.focus();
    editTrigger.current = null;
  }, [editingWord]);

  if (error) return <AdminFeedbackMessage feedback={{
    message: t("lightBook.errors.catalogue"), error: true, retry: () => { setError(false); setAttempt((value) => value + 1); },
  }} />;
  if (!words) return <p className="admin-empty" role="status">{t("common.loading")}</p>;

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matches = words.filter((word) => word.id === editingWord
    || `${word.name} ${word.translation ?? ""} ${word.description}`.toLocaleLowerCase().includes(normalizedQuery));
  return (
    <>
      <div className="admin-sheet-actions">
        <button className="admin-primary" type="button" aria-expanded={showCreate} onClick={() => setShowCreate((open) => !open)}>
          <Plus size={18} aria-hidden="true" />{t("dashboard.workspace.newWord")}
        </button>
        <Link className="admin-secondary" to={withOrigin("/light-words", pathname + search)}>{t("dashboard.workspace.openLexicon")}</Link>
      </div>
      {showCreate && (
        <div className="admin-word-create">
          <LightWordCreateForm words={words} onCreate={(word) => {
            setWords((current) => [...(current ?? []), word]);
            setQuery("");
          }} />
        </div>
      )}
      <AdminSearch label={t("dashboard.workspace.findWord")} value={query} onChange={setQuery} />
      {updatedWord && <AdminFeedbackMessage feedback={{ message: t("lightBook.wordUpdated", { word: updatedWord }) }} />}
      {matches.length ? (
        <ul className="admin-records">
          {matches.map((word) => (
            <li key={word.id} className="admin-record">
              <div className="admin-record__header">
                <div>
                  <span className="admin-word-title">
                    <strong>{word.name}</strong>
                    {word.translation && <span className="admin-chip admin-word-translation" title={t("lightBook.wordTranslation")}>
                      {word.translation}
                    </span>}
                  </span>
                  {word.description && <small>{word.description}</small>}
                </div>
                <span className="admin-record__actions">
                  <button type="button" className="admin-secondary" aria-expanded={editingWord === word.id}
                    aria-label={t("dashboard.workspace.editWordNamed", { word: word.name })} disabled={editingWord !== null}
                    onClick={(event) => {
                      editTrigger.current = event.currentTarget;
                      setUpdatedWord(null);
                      setEditingWord(word.id);
                    }}>
                    {t("common.actions.edit")}
                  </button>
                  <button type="button" className="admin-secondary" aria-expanded={selectedWord === word.id}
                    aria-label={t("dashboard.workspace.unlockNamed", { word: word.name })}
                    onClick={() => setSelectedWord((id) => id === word.id ? null : word.id)}>
                    {t("dashboard.workspace.unlock")}
                  </button>
                </span>
              </div>
              {editingWord === word.id && <EditWord word={word} onCancel={() => setEditingWord(null)} onSave={(updated) => {
                setWords((current) => current?.map((entry) => entry.id === updated.id ? updated : entry) ?? null);
                setUpdatedWord(updated.name);
                setEditingWord(null);
              }} />}
              {selectedWord === word.id && <UnlockWord word={word} characters={characters} />}
            </li>
          ))}
        </ul>
      ) : <p className="admin-empty">{t("dashboard.workspace.noWords")}</p>}
    </>
  );
}

export default function AdminCatalogues({ characters, catalogue, setCatalogue }: {
  characters: Character[];
  catalogue: Catalogue;
  setCatalogue: (value: Catalogue) => void;
}) {
  const { t } = useTranslation();
  return (
    <section className="admin-subpage" aria-labelledby="admin-catalogues-heading">
      <div className="admin-section-heading">
        <h1 id="admin-catalogues-heading">{t("dashboard.workspace.sectionsLong.catalogues")}</h1>
      </div>
      <div className="admin-filters" role="group" aria-label={t("dashboard.workspace.sectionsLong.catalogues")}>
        <button type="button" aria-pressed={catalogue === "light"} onClick={() => setCatalogue("light")}>{t("mobile.light.title")}</button>
        <button type="button" aria-pressed={catalogue === "inventions"} onClick={() => setCatalogue("inventions")}>{t("inventions.catalog.title")}</button>
      </div>
      {catalogue === "light" ? <AdminLightCatalogue characters={characters} /> : <InventionCatalog />}
    </section>
  );
}
