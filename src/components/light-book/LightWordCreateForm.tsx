import { useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { useTranslation } from "react-i18next";
import type { LightWordAdminResponse, LightWordPreset, LightWordResponse } from "../../api/generated/types.gen";
import lightBookService from "../../services/light-book.service";

type Props = {
  words: LightWordResponse[];
  onCreate: (word: LightWordAdminResponse) => void;
};

export default function LightWordCreateForm({ words, onCreate }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage?.startsWith("en") ? "en" : "fr";
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [translation, setTranslation] = useState("");
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState<{ key: string; error?: boolean } | null>(null);
  const [presetResult, setPresetResult] = useState<{ locale: string; entries: LightWordPreset[] | null } | null>(null);

  useEffect(() => {
    const request = new AbortController();
    lightBookService.listPresets(locale, request.signal).then((entries) => {
      if (!request.signal.aborted) setPresetResult({ locale, entries });
    }).catch(() => {
      if (!request.signal.aborted) setPresetResult({ locale, entries: null });
    });
    return () => request.abort();
  }, [locale]);

  const knownNames = new Set(words.map((word) => word.name.toLowerCase()));
  const presets = presetResult?.locale === locale ? presetResult.entries : undefined;
  const suggestions = presets?.filter((word) => !knownNames.has(word.name.toLowerCase())) ?? [];

  function prefillWord(wordName: string) {
    const word = suggestions.find((entry) => entry.name === wordName);
    if (!word) return;
    setName(word.name);
    setTranslation(word.translation);
    setDescription(word.description);
    setFeedback(null);
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || creating) return;
    setCreating(true);
    setFeedback(null);
    try {
      const word = await lightBookService.createWord(name, description, translation);
      onCreate(word);
      setName("");
      setDescription("");
      setTranslation("");
      setFeedback({ key: "lightBook.wordCreated" });
    } catch (error) {
      const duplicate = isAxiosError(error) && error.response?.status === 409;
      setFeedback({ key: duplicate ? "lightBook.errors.duplicate" : "lightBook.errors.create", error: true });
    } finally {
      setCreating(false);
    }
  }

  return (
    <form onSubmit={(event) => void create(event)}>
      {suggestions.length > 0 && (
        <label>
          {t("lightBook.starterWords.label")}
          <select value="" disabled={creating} onChange={(event) => prefillWord(event.target.value)}>
            <option value="">{t("lightBook.starterWords.choose")}</option>
            {suggestions.map((word) => (
              <option key={word.name} value={word.name}>{word.name} · {word.translation}</option>
            ))}
          </select>
        </label>
      )}
      {presets === null && <p role="status">{t("lightBook.starterWords.unavailable")}</p>}
      <label>{t("lightBook.wordName")}<input required maxLength={200} disabled={creating} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label>{t("lightBook.wordTranslation")}<input maxLength={120} disabled={creating} value={translation} onChange={(event) => setTranslation(event.target.value)} /></label>
      <label>{t("lightBook.wordDescription")}<textarea maxLength={2000} disabled={creating} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      <button type="submit" disabled={creating || !name.trim()}>{t("lightBook.createWord")}</button>
      {feedback && <p role={feedback.error ? "alert" : "status"}>{t(feedback.key)}</p>}
    </form>
  );
}
