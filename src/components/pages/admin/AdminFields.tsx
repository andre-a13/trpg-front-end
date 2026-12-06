import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { AdminFeedback } from "./useAdminAction";

export function AdminSearch({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="admin-search">
      <Search size={18} aria-hidden="true" />
      <input type="search" aria-label={label} placeholder={label} value={value}
        onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export function AdminFeedbackMessage({ feedback }: { feedback: AdminFeedback | null }) {
  const { t } = useTranslation();
  if (!feedback) return null;
  return (
    <p className={`admin-feedback${feedback.error ? " admin-feedback--error" : ""}`}
      role={feedback.error ? "alert" : "status"}>
      {feedback.message}
      {feedback.retry && <button type="button" className="admin-inline-action" onClick={feedback.retry}>{t("common.actions.retry")}</button>}
    </p>
  );
}
