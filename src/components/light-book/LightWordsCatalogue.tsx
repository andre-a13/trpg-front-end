import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation, useSearchParams } from "react-router";
import type { LightWordResponse } from "../../api/generated/types.gen";
import { useAuth } from "../../auth/useAuth";
import lightBookService from "../../services/light-book.service";
import PageNavigation from "../navigation/PageNavigation";
import MobileSessionNav from "../mobile/MobileSessionNav";
import useMobileLayout from "../mobile/useMobileLayout";
import { characterToolReturn, dashboardOrigin } from "../navigation/navigationPaths";
import LightBookManagement from "./LightBookManagement";
import LightWordPage from "./LightWordPage";
import "./light-book.scss";

const WORDS_PER_PAGE = 4;

function Catalogue({ canManage, requestedWord, mobile }: { canManage: boolean; requestedWord: string | null; mobile: boolean }) {
  const { t } = useTranslation();
  const [words, setWords] = useState<(LightWordResponse | null)[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [browsedPage, setBrowsedPage] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    lightBookService.listWords(controller.signal).then((entries) => {
      if (!controller.signal.aborted) setWords(entries);
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    });
    return () => controller.abort();
  }, [attempt]);

  const entryCount = words?.length ?? 0;
  const pageCount = Math.ceil(entryCount / WORDS_PER_PAGE);
  const selectedIndex = requestedWord === null ? -1 : words?.findIndex((entry) => entry?.id.toString() === requestedWord) ?? -1;
  const selectedWordId = words?.[selectedIndex]?.id;
  const activePage = browsedPage ?? Math.floor(Math.max(0, selectedIndex) / WORDS_PER_PAGE);
  const pagesPerView = mobile ? 1 : 2;
  const start = Math.floor(activePage / pagesPerView) * pagesPerView;
  const firstPage = start + 1;
  const lastPage = Math.min(start + pagesPerView, pageCount);

  return (
    <main className={`light-catalogue${mobile ? " light-catalogue--mobile" : ""}`}>
      <header className="light-catalogue__header">
        {mobile && <p className="light-catalogue__eyebrow">{t("lightBook.title")}</p>}
        <h1>{t(mobile ? "mobile.light.title" : "lightBook.catalogue.title")}</h1>
      </header>
      {error && (
        <p role="alert">
          {t("lightBook.errors.catalogue")} <button type="button" onClick={() => { setError(false); setAttempt((count) => count + 1); }}>{t("lightBook.retry")}</button>
        </p>
      )}
      {!words && !error && <p role="status">{t("common.loading")}</p>}
      {words && (
        <>
          {mobile && entryCount === 0 ? <p>{t("lightBook.catalogue.empty")}</p> : (
            <div className="light-catalogue__book">
              {Array.from({ length: pagesPerView }, (_, index) => {
                const page = start + index;
                const offset = page * WORDS_PER_PAGE;
                return (
                  <LightWordPage
                    key={page}
                    pageNumber={page + 1}
                    words={words.slice(offset, offset + WORDS_PER_PAGE)}
                    selectedWordId={selectedWordId}
                    compact={mobile}
                  />
                );
              })}
              {entryCount === 0 && <p className="light-catalogue__empty">{t("lightBook.catalogue.empty")}</p>}
            </div>
          )}
          {pageCount > pagesPerView && (
            <nav className="light-catalogue__navigation" aria-label={t("lightBook.catalogue.navigation")}>
              <button type="button" aria-label={t("lightBook.catalogue.previous")} disabled={start === 0} onClick={() => setBrowsedPage(start - pagesPerView)}>
                <ChevronLeft size={18} aria-hidden="true" />{!mobile && t("lightBook.catalogue.previous")}
              </button>
              <p role="status">{mobile
                ? t("mobile.light.page", { number: firstPage, total: pageCount })
                : t(firstPage === lastPage ? "lightBook.catalogue.page" : "lightBook.catalogue.pageRange", { number: firstPage, start: firstPage, end: lastPage })}</p>
              <button type="button" aria-label={t("lightBook.catalogue.next")} disabled={lastPage >= pageCount} onClick={() => setBrowsedPage(start + pagesPerView)}>
                {!mobile && t("lightBook.catalogue.next")}<ChevronRight size={18} aria-hidden="true" />
              </button>
            </nav>
          )}
          {canManage && (
            <LightBookManagement words={words.filter((word) => word !== null)} onCreate={(word) => {
              setBrowsedPage(Math.floor(entryCount / WORDS_PER_PAGE));
              setWords((current) => [...(current ?? []), word]);
            }} />
          )}
        </>
      )}
    </main>
  );
}

export default function LightWordsCatalogue() {
  const { t } = useTranslation();
  const mobile = useMobileLayout();
  const { user } = useAuth();
  const { search } = useLocation();
  const [params] = useSearchParams();
  const requestedWord = params.get("word");
  const canManage = user?.role === "admin";
  const sheetReturn = characterToolReturn(search, canManage, "light-book");
  const dashboardReturn = canManage ? dashboardOrigin(search) : null;
  return (
    <div className="mobile-route mobile-route--light">
      <PageNavigation
        to={sheetReturn ?? dashboardReturn ?? "/"}
        label={t(sheetReturn ? "navigation.backToSheet" : dashboardReturn ? "navigation.backToDashboard" : "navigation.home")}
      />
      <Catalogue
        key={JSON.stringify([user?.id, user?.role, requestedWord])}
        canManage={canManage}
        requestedWord={requestedWord}
        mobile={mobile}
      />
      {mobile && <MobileSessionNav current="tools" sheetTo={sheetReturn ?? undefined} />}
    </div>
  );
}
