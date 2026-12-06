import { useRef, useState } from "react";
import { isAxiosError } from "axios";
import { useTranslation } from "react-i18next";

export type AdminFeedback = { message: string; error?: boolean; retry?: () => void };

export default function useAdminAction() {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<AdminFeedback | null>(null);
  const pending = useRef(false);

  async function run(action: () => Promise<void>, success: string, failure: string, retryable = true) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setFeedback(null);
    try {
      await action();
      setFeedback({ message: t(success) });
    } catch (error) {
      const detail = isAxiosError<{ detail?: unknown }>(error) ? error.response?.data?.detail : null;
      setFeedback({
        message: typeof detail === "string" ? `${t(failure)} ${detail}` : t(failure),
        error: true,
        retry: retryable ? () => void run(action, success, failure) : undefined,
      });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return { busy, feedback, run, clearFeedback: () => setFeedback(null) };
}
