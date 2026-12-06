import { useLayoutEffect, useRef } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { Link, type SetURLSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import type Character from "../../../models/character";
import type { AccountDto } from "../../../types/api";
import useMobileLayout from "../../mobile/useMobileLayout";
import { withOrigin } from "../../navigation/navigationPaths";
import { AdminSearch } from "./AdminFields";
import AdminCharacterSettings from "./AdminCharacterSettings";
import { dashboardPath, readDashboardParams, type CharacterFilter } from "./dashboardNavigation";

type Props = {
  characters: Character[];
  accounts: AccountDto[];
  params: URLSearchParams;
  setParams: SetURLSearchParams;
  onChange: (id: number, patch: Partial<Character>) => void;
  onOwnerChange: (previousId: number | null | undefined, nextId: number | null | undefined) => void;
};

const filters: CharacterFilter[] = ["all", "unassigned", "quiver"];

export default function AdminRoster({ characters, accounts, params, setParams, onChange, onOwnerChange }: Props) {
  const { t } = useTranslation();
  const mobile = useMobileLayout();
  const { query, filter, selectedSlug } = readDashboardParams(params);
  const matches = characters.filter((character) => {
    if (filter === "unassigned" && character.ownerUserId != null) return false;
    if (filter === "quiver" && !character.quiverEnabled) return false;
    const text = `${character.name} ${character.slug} ${character.ownerUsername ?? ""}`;
    return text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  });
  const selected = characters.find((character) => character.slug === selectedSlug) ?? (mobile ? undefined : matches[0]);
  const listRef = useRef<HTMLUListElement>(null);
  const showList = !mobile || !selected;
  const scrollKey = `trpg.admin.roster:${filter}:${query}`;

  useLayoutEffect(() => {
    if (showList && listRef.current) {
      listRef.current.scrollTop = Number(sessionStorage.getItem(scrollKey)) || 0;
    }
  }, [scrollKey, showList]);

  function applyFilter(key: "q" | "filter", value: string) {
    const next = new URLSearchParams(params);
    if (value && (key === "q" || value !== "all")) next.set(key, value);
    else next.delete(key);
    next.delete("character");
    setParams(next, { replace: true });
  }

  function selectPath(slug?: string) {
    const next = new URLSearchParams(params);
    if (slug) next.set("character", slug);
    else next.delete("character");
    return dashboardPath(next);
  }

  return (
    <div className="admin-roster">
      {showList && (
        <section className="admin-roster__list" aria-labelledby="admin-roster-heading">
          <div className="admin-section-heading">
            <h1 id="admin-roster-heading">{t("dashboard.workspace.sectionsLong.characters")}</h1>
            <Link className="admin-primary" to={withOrigin("/characters/new", dashboardPath(params))}
              aria-label={t("navigation.newCharacter")}>
              <Plus size={18} aria-hidden="true" />
              <span className="admin-nav-long">{t("navigation.newCharacter")}</span>
              <span className="admin-nav-short">{t("dashboard.workspace.newCharacterShort")}</span>
            </Link>
          </div>
          <AdminSearch label={t("dashboard.workspace.findCharacter")} value={query} onChange={(value) => applyFilter("q", value)} />
          <div className="admin-filters" role="group" aria-label={t("dashboard.workspace.characterFilters")}>
            {filters.map((item) => (
              <button type="button" key={item} aria-pressed={filter === item} onClick={() => applyFilter("filter", item)}>
                {t(`dashboard.workspace.filters.${item}`)}
              </button>
            ))}
          </div>
          <p className="admin-roster__count" role="status">{t("dashboard.workspace.characterCount", { count: matches.length })}</p>
          {matches.length ? (
            <ul className="admin-roster__results" ref={listRef} onScroll={(event) => {
              sessionStorage.setItem(scrollKey, String(event.currentTarget.scrollTop));
            }}>
              {matches.map((character) => (
                <li key={character.id}>
                  <Link className="admin-roster__row" to={selectPath(character.slug)}
                    aria-current={selected?.id === character.id ? "true" : undefined}>
                    <span className="admin-emblem" aria-hidden="true">{Array.from(character.name)[0]?.toLocaleUpperCase()}</span>
                    <span className="admin-roster__identity">
                      <strong>{character.name}</strong>
                      <small>{character.ownerUsername ?? t("dashboard.characters.unassigned")}</small>
                    </span>
                    {character.quiverEnabled && <span className="admin-chip">{t("quiver.title")}</span>}
                    <ChevronRight className="admin-roster__chevron" size={18} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="admin-empty">{t("dashboard.workspace.noCharacters")}</p>}
        </section>
      )}
      {selected && (
        <AdminCharacterSettings key={selected.id} character={selected} accounts={accounts} backTo={selectPath()}
          sheetOrigin={selectPath(selected.slug)} onChange={(patch) => onChange(selected.id, patch)} onOwnerChange={onOwnerChange} />
      )}
    </div>
  );
}
