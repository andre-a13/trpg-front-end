import { useRef, type ReactNode } from "react";
import { Flame, Grid2X2, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import Modal, { type ModalHandle } from "../ui/modal/Modal";
import "./mobile-session.scss";

type Props = {
  sheetTo?: string;
  current?: "sheet" | "tools";
  catalogueTo?: string;
  children?: ReactNode;
};

export default function MobileSessionNav({ sheetTo = "/characters", current, catalogueTo, children }: Props) {
  const { t } = useTranslation();
  const toolsRef = useRef<ModalHandle>(null);

  return (
    <>
      <nav className="mobile-session-nav" aria-label={t("mobile.navigation.label")}>
        {current !== "sheet" && <Link to="/"><Flame size={20} aria-hidden="true" /><span>{t("mobile.navigation.camp")}</span></Link>}
        <Link to={sheetTo} aria-current={current === "sheet" ? "page" : undefined}>
          <UserRound size={20} aria-hidden="true" />
          <span>{t(sheetTo === "/characters" ? "navigation.characters" : "mobile.navigation.sheet")}</span>
        </Link>
        <button type="button" aria-haspopup="dialog" className={current === "tools" ? "is-current" : undefined} onClick={() => toolsRef.current?.open()}>
          <Grid2X2 size={20} aria-hidden="true" />
          <span>{t("mobile.navigation.tools")}</span>
        </button>
      </nav>
      <Modal ref={toolsRef} title={t("mobile.navigation.toolsTitle")} containerClassName="mobile-bottom-sheet" size="sm">
        <div className="mobile-tool-list" onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a")) toolsRef.current?.close();
        }}>
          {children}
          {catalogueTo && <Link to={catalogueTo}>{t("mobile.light.title")}</Link>}
          <Link to="/teams">{t("navigation.teams")}</Link>
          <Link to="/characters">{t("navigation.characters")}</Link>
        </div>
      </Modal>
    </>
  );
}
