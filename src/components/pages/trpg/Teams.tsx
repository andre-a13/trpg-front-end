import { useEffect, useState } from "react";
import axios from "axios";
import { UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { useAdminControls } from "../../../admin/useAdminControls";
import teamService from "../../../services/team.service";
import { characterPath, dashboardOrigin, withOrigin } from "../../navigation/navigationPaths";
import PageNavigation from "../../navigation/PageNavigation";
import LanguageSwitch from "../../language-switch/LanguageSwitch";
import type { TeamDto } from "../../../interface/IAddTeam";
import "./teams.scss";

export default function Teams() {
  const { t } = useTranslation();
  const { isAdmin, manageCharactersEnabled, setManageCharactersEnabled } = useAdminControls();
  const { search } = useLocation();
  const fromDashboard = isAdmin ? dashboardOrigin(search) : null;
  const [teams, setTeams] = useState<TeamDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [memberStatus, setMemberStatus] = useState<string | null>(null);
  const [removingMemberKey, setRemovingMemberKey] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTeams() {
      setLoading(true);
      setError(null);

      try {
        const data = await teamService.list();
        setTeams(data);
      } catch (err: unknown) {
        console.error("Error fetching teams:", err);
        if (axios.isAxiosError(err)) {
          setError(t("common.errors.status", { status: err.response?.status ?? "network", message: err.message }));
          return;
        }
        setError(t("teams.fetchListFailed"));
      } finally {
        setLoading(false);
      }
    }

    fetchTeams();
  }, [t]);

  async function removeCharacterFromTeam(teamUuid: string, characterSlug: string, characterName: string) {
    if (!window.confirm(t("teams.removeMemberConfirm", { name: characterName }))) return;

    const key = `${teamUuid}:${characterSlug}`;
    setRemovingMemberKey(key);
    setMemberStatus(null);

    try {
      const updatedTeam = await teamService.removeMember(teamUuid, characterSlug);
      setTeams((currentTeams) => (
        currentTeams.map((team) => (team.uuid === updatedTeam.uuid ? updatedTeam : team))
      ));
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setMemberStatus(t("common.errors.status", { status: err.response?.status ?? "network", message: err.message }));
        return;
      }
      setMemberStatus(t("teams.removeMemberFailed"));
    } finally {
      setRemovingMemberKey(null);
    }
  }

  return (
    <>
      <PageNavigation to={fromDashboard ?? "/"} label={t(fromDashboard ? "navigation.backToDashboard" : "navigation.home")} />
      <main className="page teams-page">
        <section className="teams-list">
          <header className="teams-list__header">
            <h1>{t("teams.title")}</h1>
            <div className="teams-list__actions">
              <Link className="teams-list__text-link" to="/characters">{t("navigation.characters")}</Link>
              {isAdmin && (
                <button className="teams-list__text-link teams-list__manage" type="button" aria-pressed={manageCharactersEnabled}
                  onClick={() => setManageCharactersEnabled(!manageCharactersEnabled)}>{t("dashboard.workspace.manageTeams")}</button>
              )}
              {isAdmin && manageCharactersEnabled && <Link className="teams-list__create" to={withOrigin("/teams/create", fromDashboard)}>{t("teams.create")}</Link>}
            </div>
          </header>

          {loading && (
            <div className="character-message loading">
              <div className="spinner" aria-hidden="true" />
              <p>{t("teams.loadingList")}</p>
            </div>
          )}

          {error && !loading && (
            <div className="character-message error" role="alert">
              <h2>{t("common.errors.wentWrong")}</h2>
              <p>{error}</p>
            </div>
          )}

          {!loading && !error && (teams.length === 0 ? (
            <p className="teams-list__empty">{t("teams.empty")}</p>
          ) : (
            <>
              {memberStatus && <p className="teams-list__status">{memberStatus}</p>}

              <div className="teams-list__grid">
                {teams.map((team) => (
                  <article className="team-card" key={team.uuid}>
                    {team.illustrationUrl && (
                      <img className="team-card__image" src={team.illustrationUrl} alt="" />
                    )}
                    <div className="team-card__body">
                      <div className="team-card__heading">
                        <h3>
                          <Link to={withOrigin(`/teams/${team.uuid}`, fromDashboard)}>{team.name}</Link>
                        </h3>
                        <span className="team-card__meta">{t("teams.memberCount", { count: team.characters?.length ?? 0 })}</span>
                      </div>

                      {team.characters && team.characters.length > 0 ? (
                        <div className="team-card__characters">
                          {team.characters.slice(0, 6).map((character) => {
                            const portraitUrl = character.portraitUrl || `/assets/${character.slug}_jdr.jpg`;
                            const removeKey = `${team.uuid}:${character.slug}`;

                            return (
                              <div className="team-card__character-row" key={character.id}>
                                <Link to={characterPath(character.slug, withOrigin("/teams", fromDashboard))}>
                                  <span className="team-card__portrait" aria-hidden="true">
                                    <UserRound size={16} />
                                    <img src={portraitUrl} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />
                                  </span>
                                  <span>
                                    <strong>{character.name}</strong>
                                    <span className="team-card__race">{character.race}</span>
                                  </span>
                                </Link>
                                {isAdmin && manageCharactersEnabled && (
                                  <button
                                    type="button"
                                    className="team-card__remove"
                                    onClick={() => void removeCharacterFromTeam(team.uuid, character.slug, character.name)}
                                    disabled={removingMemberKey === removeKey}
                                    aria-label={t("teams.removeMember", { name: character.name })}
                                  >
                                    {t("common.actions.delete")}
                                  </button>
                                )}
                              </div>
                            );
                          })}
                          {team.characters.length > 6 && (
                            <Link className="team-card__more" to={withOrigin(`/teams/${team.uuid}`, fromDashboard)}>
                              {t("teams.moreMembers", { count: team.characters.length - 6 })}
                            </Link>
                          )}
                        </div>
                      ) : (
                        <p className="team-card__empty">{t("teams.noCharacters")}</p>
                      )}

                      <Link className="team-card__open" to={withOrigin(`/teams/${team.uuid}`, fromDashboard)}>
                        {t("teams.openTeam")}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </>
          ))}

          <footer className="teams-list__footer">
            <LanguageSwitch />
          </footer>
        </section>
      </main>
    </>
  );
}
