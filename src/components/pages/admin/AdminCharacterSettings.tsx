import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import type Character from "../../../models/character";
import characterService from "../../../services/character.service";
import hearthstoneDeckService from "../../../services/hearthstone-deck.service";
import inventionService from "../../../services/invention.service";
import quiverService from "../../../services/quiver.service";
import type { AccountDto } from "../../../types/api";
import { characterPath } from "../../navigation/navigationPaths";
import { AdminFeedbackMessage } from "./AdminFields";
import AdminCharacterLight from "./AdminCharacterLight";
import useAdminAction from "./useAdminAction";

type Props = {
  character: Character;
  accounts: AccountDto[];
  backTo: string;
  sheetOrigin: string;
  onChange: (patch: Partial<Character>) => void;
  onOwnerChange: (previousId: number | null | undefined, nextId: number | null | undefined) => void;
};

function ModuleSwitch({ title, enabled, accessibilityLabel, update, saved, failed }: {
  title: string;
  enabled: boolean;
  accessibilityLabel?: string;
  update: (next: boolean) => Promise<void>;
  saved: string;
  failed: string;
}) {
  const { t } = useTranslation();
  const action = useAdminAction();
  return (
    <div>
      <button className="admin-module-switch" type="button" aria-pressed={enabled} disabled={action.busy}
        aria-label={accessibilityLabel ?? title} onClick={() => void action.run(() => update(!enabled), saved, failed)}>
        <strong>{title}</strong>
        <span className="admin-module-switch__state">
          {t(action.busy ? "dashboard.workspace.saving" : enabled ? "dashboard.workspace.enabled" : "dashboard.workspace.disabled")}
        </span>
        <span className="admin-module-switch__track" aria-hidden="true" />
      </button>
      <AdminFeedbackMessage feedback={action.feedback} />
    </div>
  );
}

export default function AdminCharacterSettings({ character, accounts, backTo, sheetOrigin, onChange, onOwnerChange }: Props) {
  const { t } = useTranslation();
  const owner = useAdminAction();
  const { slug, name } = character;

  function setOwner(value: string) {
    const ownerUserId = value ? Number(value) : null;
    void owner.run(async () => {
      const { data } = await characterService.patch(slug, { ownerUserId });
      onOwnerChange(character.ownerUserId, data.ownerUserId);
      onChange({ ownerUserId: data.ownerUserId, ownerUsername: data.ownerUsername });
    }, "dashboard.characters.ownerUpdated", "dashboard.characters.ownerUpdateFailed");
  }

  return (
    <section className="admin-roster__settings" aria-labelledby="admin-character-heading">
      <Link className="admin-roster__back" to={backTo} replace>
        <ArrowLeft size={17} aria-hidden="true" />{t("dashboard.workspace.sectionsLong.characters")}
      </Link>
      <header className="admin-character-heading">
        <span className="admin-emblem" aria-hidden="true">{Array.from(name)[0]?.toLocaleUpperCase()}</span>
        <div><h2 id="admin-character-heading">{name}</h2><p>{character.race}</p></div>
      </header>
      <label className="admin-field">
        {t("dashboard.workspace.attachedAccount")}
        <select value={character.ownerUserId ?? ""} disabled={owner.busy}
          aria-label={t("dashboard.characters.ownerFor", { name })} onChange={(event) => setOwner(event.target.value)}>
          <option value="">{t("dashboard.characters.unassigned")}</option>
          {accounts.map((account) => <option key={account.id} value={account.id}>{account.username}</option>)}
        </select>
      </label>
      <AdminFeedbackMessage feedback={owner.feedback} />
      <h3>{t("dashboard.workspace.modules")}</h3>
      <div className="admin-character-modules">
        <ModuleSwitch title={t("quiver.title")} accessibilityLabel={t("quiver.settings.activationFor", { name })}
          enabled={character.quiverEnabled} saved="quiver.settings.updated" failed="quiver.settings.updateFailed"
          update={async (next) => {
            const result = await quiverService.setEnabled(slug, next);
            onChange({ quiverEnabled: result.enabled });
          }} />
        <ModuleSwitch title={t("dashboard.characters.hearthstomancer")} enabled={character.hearthstomancer.enabled}
          saved="dashboard.characters.hearthstomancerUpdated" failed="dashboard.characters.hearthstomancerUpdateFailed"
          update={async (next) => {
            const result = await hearthstoneDeckService.setEnabled(slug, next);
            onChange({ hearthstomancer: { configured: result.configured, enabled: result.enabled } });
          }} />
        <ModuleSwitch title={t("inventions.title")} enabled={character.invengineerEnabled}
          saved="inventions.activationUpdated" failed="inventions.errors.activation"
          update={async (next) => {
            const result = await inventionService.setEnabled(slug, next);
            onChange({ invengineerEnabled: result.enabled });
          }} />
        <AdminCharacterLight slug={slug} />
      </div>
      <div className="admin-sheet-actions">
        <Link className="admin-primary" to={characterPath(slug, sheetOrigin)}>{t("dashboard.workspace.openSheet")}</Link>
        <Link className="admin-secondary" to={characterPath(slug, sheetOrigin, undefined, true)}>{t("dashboard.workspace.editSheet")}</Link>
      </div>
    </section>
  );
}
