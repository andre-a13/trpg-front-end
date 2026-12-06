import { useEffect, useState } from "react";
import { BookOpen, ChevronRight, Shield, UserRound, Users } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import Character from "../../../models/character";
import accountService from "../../../services/account.service";
import characterService from "../../../services/character.service";
import type { AccountDto } from "../../../types/api";
import PageNavigation from "../../navigation/PageNavigation";
import { withOrigin } from "../../navigation/navigationPaths";
import AdminAccounts from "./AdminAccounts";
import AdminCatalogues from "./AdminCatalogues";
import AdminRoster from "./AdminRoster";
import { ADMIN_SECTIONS, dashboardPath, readDashboardParams, type AdminSection } from "./dashboardNavigation";
import "./dashboard.scss";

const sectionIcons = { characters: UserRound, accounts: Users, catalogues: BookOpen };

export default function Dashboard() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { section, catalogue } = readDashboardParams(params);
  const [accounts, setAccounts] = useState<AccountDto[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [request, setRequest] = useState<"loading" | "error" | "ready">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([accountService.list(), characterService.listAll()]).then(([users, roster]) => {
      if (!active) return;
      setAccounts(users);
      setCharacters(roster);
      setRequest("ready");
    }).catch(() => {
      if (active) setRequest("error");
    });
    return () => { active = false; };
  }, [attempt]);

  function patchCharacter(id: number, patch: Partial<Character>) {
    setCharacters((current) => current.map((character) => (
      character.id === id ? Object.assign(new Character(character), patch) : character
    )));
  }

  function moveOwner(previousId: number | null | undefined, nextId: number | null | undefined) {
    if (previousId === nextId) return;
    setAccounts((current) => current.map((account) => {
      if (account.id === previousId) return { ...account, owned_character_count: Math.max(0, account.owned_character_count - 1) };
      if (account.id === nextId) return { ...account, owned_character_count: account.owned_character_count + 1 };
      return account;
    }));
  }

  function updateAccount(updated: AccountDto) {
    setAccounts((current) => current.some((account) => account.id === updated.id)
      ? current.map((account) => account.id === updated.id ? updated : account)
      : [...current, updated]);
  }

  function sectionPath(next: AdminSection) {
    const target = new URLSearchParams(params);
    if (next === "characters") target.delete("section");
    else target.set("section", next);
    return dashboardPath(target);
  }

  const origin = dashboardPath(params);

  return (
    <>
      <PageNavigation to="/" label={t("navigation.home")}>
        <Link className="admin-companies-mobile" to={withOrigin("/teams", origin)}>
          <span className="trpg-page-nav__label">{t("teams.title")}</span>
        </Link>
      </PageNavigation>
      <main className="admin-dashboard" aria-label={t("dashboard.workspace.title")}>
        <aside className="admin-workspace__sidebar">
          <div className="admin-workspace__brand"><Shield size={22} aria-hidden="true" />{t("dashboard.workspace.title")}</div>
          <nav className="admin-workspace__nav" aria-label={t("dashboard.workspace.sections")}>
            {ADMIN_SECTIONS.map((item) => {
              const Icon = sectionIcons[item];
              return (
                <Link key={item} to={sectionPath(item)} aria-current={section === item ? "page" : undefined}
                  aria-label={t(`dashboard.workspace.sectionsLong.${item}`)}>
                  <Icon size={18} aria-hidden="true" />
                  <span className="admin-nav-long">{t(`dashboard.workspace.sectionsLong.${item}`)}</span>
                  <span className="admin-nav-short">{t(`dashboard.workspace.sectionsShort.${item}`)}</span>
                </Link>
              );
            })}
          </nav>
          <div className="admin-workspace__campaign">
            <Link to={withOrigin("/teams", origin)}>{t("teams.title")}<ChevronRight size={17} aria-hidden="true" /></Link>
            <Link to={withOrigin("/teams/create", origin)}>{t("navigation.newTeam")}</Link>
          </div>
        </aside>
        <div className="admin-workspace__main">
          {request === "loading" && <p className="admin-empty" role="status">{t("common.loading")}</p>}
          {request === "error" && (
            <div className="admin-empty" role="alert">
              <p>{t("dashboard.errors.loadFailed")}</p>
              <button type="button" onClick={() => { setRequest("loading"); setAttempt((value) => value + 1); }}>{t("common.actions.retry")}</button>
            </div>
          )}
          {request === "ready" && section === "characters" && (
            <AdminRoster characters={characters} accounts={accounts} params={params} setParams={setParams}
              onChange={patchCharacter} onOwnerChange={moveOwner} />
          )}
          {request === "ready" && section === "accounts" && <AdminAccounts accounts={accounts} characters={characters} onAccountChange={updateAccount} />}
          {request === "ready" && section === "catalogues" && (
            <AdminCatalogues characters={characters} catalogue={catalogue} setCatalogue={(next) => {
              const target = new URLSearchParams(params);
              if (next === "inventions") target.set("catalogue", next);
              else target.delete("catalogue");
              setParams(target);
            }} />
          )}
        </div>
      </main>
    </>
  );
}
