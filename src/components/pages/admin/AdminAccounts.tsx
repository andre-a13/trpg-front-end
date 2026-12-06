import { useState } from "react";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../auth/useAuth";
import type Character from "../../../models/character";
import accountService from "../../../services/account.service";
import type { AccountDto, UserRole } from "../../../types/api";
import { AdminFeedbackMessage, AdminSearch } from "./AdminFields";
import useAdminAction from "./useAdminAction";

type Props = {
  accounts: AccountDto[];
  characters: Character[];
  onAccountChange: (account: AccountDto) => void;
};

const roles: UserRole[] = ["player", "admin"];

function AccountCreateForm({ onCreated }: { onCreated: (account: AccountDto) => void }) {
  const { t } = useTranslation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("player");
  const action = useAdminAction();

  return (
    <form className="admin-stack-form" onSubmit={(event) => {
      event.preventDefault();
      void action.run(async () => {
        const account = await accountService.create({ username: username.trim(), password, role });
        onCreated(account);
        setUsername("");
        setPassword("");
        setRole("player");
      }, "dashboard.accounts.created", "dashboard.accounts.createFailed", false);
    }}>
      <label>{t("auth.fields.username")}<input autoComplete="off" value={username} required disabled={action.busy}
        onChange={(event) => setUsername(event.target.value)} /></label>
      <label>{t("auth.fields.password")}<input type="password" autoComplete="new-password" value={password}
        minLength={12} required disabled={action.busy} onChange={(event) => setPassword(event.target.value)} /></label>
      <label>{t("dashboard.accounts.role")}<select value={role} disabled={action.busy} onChange={(event) => setRole(event.target.value as UserRole)}>
        {roles.map((item) => <option key={item} value={item}>{t(`roles.${item}`)}</option>)}
      </select></label>
      <button className="admin-primary" type="submit" disabled={!username.trim() || action.busy}>
        {t(action.busy ? "dashboard.accounts.creating" : "common.actions.create")}
      </button>
      <AdminFeedbackMessage feedback={action.feedback} />
    </form>
  );
}

function AccountRoleForm({ account, owned, onChange, onClose }: {
  account: AccountDto;
  owned: Character[];
  onChange: (account: AccountDto) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [role, setRole] = useState(account.role);
  const action = useAdminAction();
  return (
    <div className="admin-account-detail">
      {owned.length > 0 && <p>{t("dashboard.workspace.ownedCharacters", { names: owned.map((character) => character.name).join(", ") })}</p>}
      <form className="admin-stack-form" onSubmit={(event) => {
        event.preventDefault();
        if (role === account.role) return;
        void action.run(async () => {
          const updated = await accountService.update(account.id, { role });
          onChange(updated);
          if (updated.id === user?.id && updated.role !== "admin") {
            await logout().catch(() => undefined);
          }
        }, "dashboard.accounts.updated", "dashboard.accounts.updateFailed", false);
      }}>
        <label>{t("dashboard.accounts.roleFor", { username: account.username })}
          <select value={role} disabled={action.busy} onChange={(event) => { setRole(event.target.value as UserRole); action.clearFeedback(); }}>
            {roles.map((item) => <option key={item} value={item}>{t(`roles.${item}`)}</option>)}
          </select>
        </label>
        {role !== account.role && <p>{t("dashboard.workspace.confirmRole", { username: account.username, role: t(`roles.${role}`) })}</p>}
        <div className="admin-sheet-actions">
          <button type="submit" className="admin-primary" disabled={role === account.role || action.busy}>{t("dashboard.workspace.confirm")}</button>
          <button type="button" className="admin-secondary" disabled={action.busy} onClick={onClose}>{t("dashboard.workspace.close")}</button>
        </div>
        <AdminFeedbackMessage feedback={action.feedback} />
      </form>
    </div>
  );
}

export default function AdminAccounts({ accounts, characters, onAccountChange }: Props) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<UserRole | "all">("all");
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const matches = accounts.filter((account) => (filter === "all" || account.role === filter)
    && account.username.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  return (
    <section className="admin-subpage" aria-labelledby="admin-accounts-heading">
      <div className="admin-section-heading">
        <h1 id="admin-accounts-heading">{t("dashboard.accounts.title")}</h1>
        <button className="admin-primary" type="button" aria-expanded={showCreate} onClick={() => setShowCreate((open) => !open)}>
          <Plus size={18} aria-hidden="true" />{t("dashboard.accounts.createTitle")}
        </button>
      </div>
      {showCreate && <AccountCreateForm onCreated={onAccountChange} />}
      <AdminSearch label={t("dashboard.workspace.findAccount")} value={query} onChange={setQuery} />
      <div className="admin-filters" role="group" aria-label={t("dashboard.accounts.role")}>
        {(["all", ...roles] as const).map((item) => (
          <button type="button" key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>
            {t(item === "all" ? "dashboard.workspace.filters.all" : `roles.${item}`)}
          </button>
        ))}
      </div>
      {matches.length ? (
        <ul className="admin-records">
          {matches.map((account) => (
            <li key={account.id} className="admin-record">
              <div className="admin-record__header">
                <div><strong>{account.username}</strong><small>{t("dashboard.workspace.characterCount", { count: account.owned_character_count })}</small></div>
                <span className="admin-chip">{t(`roles.${account.role}`)}</span>
                <button type="button" className="admin-secondary" aria-expanded={selectedId === account.id}
                  aria-label={t("dashboard.workspace.manageAccountFor", { username: account.username })}
                  onClick={() => setSelectedId((id) => id === account.id ? null : account.id)}>
                  {t("dashboard.workspace.manageAccount")}
                </button>
              </div>
              {selectedId === account.id && (
                <AccountRoleForm account={account} owned={characters.filter((character) => character.ownerUserId === account.id)}
                  onChange={onAccountChange} onClose={() => setSelectedId(null)} />
              )}
            </li>
          ))}
        </ul>
      ) : <p className="admin-empty">{t("dashboard.workspace.noAccounts")}</p>}
    </section>
  );
}
