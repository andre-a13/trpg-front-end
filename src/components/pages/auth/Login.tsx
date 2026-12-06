import { type FormEvent, useEffect, useState } from "react";
import axios from "axios";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useAuth } from "../../../auth/useAuth";
import CampfireHomeButton from "../../navigation/CampfireHomeButton";
import { authDestination, authPath } from "../../navigation/navigationPaths";
import useMobileLayout from "../../mobile/useMobileLayout";
import "../../../auth/auth.scss";
import "../../mobile/mobile-login.scss";

export default function Login() {
  const { t } = useTranslation();
  const mobile = useMobileLayout();
  const { isAuthenticated, isInitializing, login } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const requested = searchParams.get("next");
  const next = authDestination(requested);

  useEffect(() => {
    if (!isInitializing && isAuthenticated) {
      navigate(next, { replace: true });
    }
  }, [isAuthenticated, isInitializing, navigate, next]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login({ username, password });
      navigate(next, { replace: true });
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        setError(t("auth.login.errors.invalidCredentials"));
      } else {
        setError(t("auth.login.errors.failed"));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page auth-page--login">
      <CampfireHomeButton />

      <section className="auth-page__hero" aria-labelledby="login-title">
        {mobile && <p className="mobile-login__eyebrow">{t("mobile.home.title")}</p>}
        <h1 id="login-title">{t(mobile ? "auth.login.heading" : "auth.login.title")}</h1>
        <p>{t(mobile ? "mobile.login.description" : "auth.login.description")}</p>
      </section>

      <section className="auth-panel" aria-label={t("auth.login.formLabel")}>
        {!mobile && <>
          <h2>{t("auth.login.heading")}</h2>
          <p className="auth-panel__intro">{t("auth.login.intro")}</p>
        </>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            {t("auth.fields.username")}
            <input
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </label>

          <div className="auth-form__password-field">
            <label htmlFor="login-password">{t("auth.fields.password")}</label>
            <div className="auth-form__password">
              <input
                id="login-password"
                autoComplete="current-password"
                type={passwordVisible ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                type="button"
                aria-controls="login-password"
                aria-label={t(passwordVisible ? "mobile.login.hidePassword" : "mobile.login.showPassword")}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                {passwordVisible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={isSubmitting}>
            <LogIn size={17} aria-hidden="true" />
            {isSubmitting ? t("auth.login.submitting") : t("auth.login.submit")}
          </button>
        </form>

        {error && <p className="auth-panel__message auth-panel__message--error" role="alert">{error}</p>}

        <p className="auth-panel__switch">
          {t("auth.login.switchPrefix")} <Link to={authPath("/register", requested)}>{t("auth.login.switchLink")}</Link>
        </p>
      </section>
    </main>
  );
}
