import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { useTranslation } from "react-i18next";
import type { LightWordResponse } from "../../api/generated/types.gen";
import lightBookService from "../../services/light-book.service";

type Props = {
  words: LightWordResponse[];
  onCreate: (word: LightWordResponse) => void;
};

const STARTER_WORDS = ["Lumar", "Tuthel", "Vithar", "Verath", "Aurath", "Vinkhar", "Forthar"] as const;

export default function LightWordCreateForm({ words, onCreate }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState<{ key: string; error?: boolean } | null>(null);
  const knownNames = new Set(words.map((word) => word.name.toLowerCase()));
  const suggestions = STARTER_WORDS.filter((word) => !knownNames.has(word.toLowerCase()));

  function prefillWord(word: string) {
    if (!word) return;
    setName(word);
    const meaning = t(`lightBook.starterWords.${word}.meaning`);
    const definition = t(`lightBook.starterWords.${word}.description`);
    setDescription(`${meaning}. ${definition}`);
    setFeedback(null);
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || creating) return;
    setCreating(true);
    setFeedback(null);
    try {
      const word = await lightBookService.createWord(name, description);
      onCreate(word);
      setName("");
      setDescription("");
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
              <option key={word} value={word}>{word} · {t(`lightBook.starterWords.${word}.meaning`)}</option>
            ))}
          </select>
        </label>
      )}
      <label>{t("lightBook.wordName")}<input required maxLength={200} disabled={creating} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label>{t("lightBook.wordDescription")}<textarea maxLength={2000} disabled={creating} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      <button type="submit" disabled={creating || !name.trim()}>{t("lightBook.createWord")}</button>
      {feedback && <p role={feedback.error ? "alert" : "status"}>{t(feedback.key)}</p>}
    </form>
  );
}
