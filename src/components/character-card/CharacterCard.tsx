import React from "react";
import { MoreVertical, Pencil, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import "./character-card.scss";
import "./identity/identity.scss";
import "./stats/stats.scss";
import "./portrait/portrait.scss";
import "./skills/skills.scss";
import "../mobile/mobile-character.scss";

import { Identity } from "./identity/Identity";
import { Stats } from "./stats/Stats";
import { Portrait } from "./portrait/Portrait";
import { Skills } from "./skills/Skills";
import Inventory from "./inventory/Inventory";
import type Character from "../../models/character";
import Notes from "./notes/Notes";
import HpBadge from "./hpbadge/HpBadge";
import InventoryCategorySheet from "./inventory-category/InventoryCategorySheet";
import SheetModule from "./layout/SheetModule";
import { createDefaultDynamicLayout, type ModuleId } from "./layout/characterSheetLayout";
import { useCharacterSheetLayout } from "./layout/useCharacterSheetLayout";
import { useCharacterCardState } from "./hooks/useCharacterCardState";
import { useSaveStatus } from "./hooks/useSaveStatus";
import Modal, { type ModalHandle } from "../ui/modal/Modal";
import inventoryTableService from "../../services/inventory-table.service";
import DeckModule from "../hearthstone-deck/DeckModule";
import InventionsModule from "../inventions/InventionsModule";
import LightBookModule from "../light-book/LightBookModule";
import QuiverModule from "../quiver/QuiverModule";
import type { LightBookResponse } from "../../api/generated/types.gen";

const mobileSections = ["combat", "skills", "inventory", "notes"] as const;
export type MobileSheetSection = typeof mobileSections[number];

interface CharacterCardProps {
    character: Character;
    sheetHref: string;
    lightBook: LightBookResponse | null;
    portraitUrl?: string;
    className?: string;
    refresh: () => void;
    canEdit?: boolean;
    designMode?: boolean;
    onToggleDesignMode?: () => void;
    mobileSection?: MobileSheetSection;
}

export const CharacterCard: React.FC<CharacterCardProps> = ({
    character,
    sheetHref,
    lightBook,
    className,
    portraitUrl,
    refresh,
    canEdit = false,
    designMode = false,
    onToggleDesignMode,
    mobileSection,
}) => {
    const { t } = useTranslation();
    const { search } = useLocation();
    const workbenchRef = React.useRef<HTMLDivElement | null>(null);
    const createCategoryModalRef = React.useRef<ModalHandle>(null);
    const backgroundUploadModalRef = React.useRef<ModalHandle>(null);
    const [actionMenuOpen, setActionMenuOpen] = React.useState(false);
    const [categoryName, setCategoryName] = React.useState("");
    const [categoryStatus, setCategoryStatus] = React.useState<string | null>(null);
    const [categorySubmitting, setCategorySubmitting] = React.useState(false);
    const [backgroundFile, setBackgroundFile] = React.useState<File | null>(null);
    const saveStatus = useSaveStatus();
    const inventoryCategories = React.useMemo(
        () => [...(character.inventoryCategories ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id),
        [character.inventoryCategories],
    );
    const categoryModuleIds = React.useMemo<ModuleId[]>(
        () => inventoryCategories.map((category) => `inventory-category:${category.id}` as ModuleId),
        [inventoryCategories],
    );
    const {
        layout,
        updateModuleLayout,
        bringModuleToFront,
        resetLayout,
    } = useCharacterSheetLayout(character.slug, categoryModuleIds);
    const lightBookLayout = layout["light-book"];
    const hasQuiver = character.quiverEnabled;
    const optionalModuleBottom = Math.max(
        lightBook ? lightBookLayout.y + lightBookLayout.height : 0,
        hasQuiver ? layout.quiver.y + layout.quiver.height : 0,
    );
    const workbenchStyle = { "--optional-module-bottom": `${optionalModuleBottom + 16}px` } as React.CSSProperties;
    const {
        stats,
        primarySkills,
        secondarySkills,
        currentHp,
        maxHp,
        localPortraitUrl,
        localBackgroundUrl,
        isPortraitUploading,
        isBackgroundUploading,
        portraitUploadError,
        backgroundUploadError,
        updateStat,
        addPrimarySkill,
        deletePrimarySkill,
        movePrimarySkill,
        addSecondarySkill,
        deleteSecondarySkill,
        moveSecondarySkill,
        increaseHp,
        decreaseHp,
        isHpUpdating,
        uploadPortrait,
        uploadBackground,
        removeBackground,
        clearBackgroundUploadError,
    } = useCharacterCardState({ character, portraitUrl, refresh, saveStatus });
    const hasCustomBackground = Boolean(localBackgroundUrl);
    const contentEditMode = canEdit && designMode;
    const sheetBackgroundStyle = hasCustomBackground
        ? { "--ccard-background-image": `url("${localBackgroundUrl.replace(/"/g, "%22")}")` } as React.CSSProperties
        : undefined;

    const moduleControls = {
        workbenchRef,
        onBringToFront: bringModuleToFront,
        onLayoutChange: updateModuleLayout,
        editable: !mobileSection,
        stacked: Boolean(mobileSection),
    };
    const hideSection = (section: MobileSheetSection) => Boolean(mobileSection && mobileSection !== section);

    const openCreateCategoryModal = () => {
        setActionMenuOpen(false);
        setCategoryStatus(null);
        createCategoryModalRef.current?.open();
    };

    const openBackgroundUploadModal = () => {
        setActionMenuOpen(false);
        setBackgroundFile(null);
        clearBackgroundUploadError();
        backgroundUploadModalRef.current?.open();
    };

    const submitBackgroundUpload: React.FormEventHandler<HTMLFormElement> = async (event) => {
        event.preventDefault();
        if (!backgroundFile) return;

        const uploaded = await uploadBackground(backgroundFile);
        if (uploaded) {
            setBackgroundFile(null);
            backgroundUploadModalRef.current?.close();
        }
    };

    const clearBackground = async () => {
        setActionMenuOpen(false);
        await removeBackground();
    };

    const createCategory: React.FormEventHandler<HTMLFormElement> = async (event) => {
        event.preventDefault();
        const trimmedName = categoryName.trim();
        if (!trimmedName) return;

        setCategorySubmitting(true);
        setCategoryStatus(null);
        saveStatus.markUnsaved();

        try {
            await saveStatus.runSave(() => inventoryTableService.createCategory(character.slug, trimmedName));
            setCategoryName("");
            createCategoryModalRef.current?.close();
            refresh();
        } catch (error) {
            console.error("Failed to create inventory category:", error);
            setCategoryStatus(t("characterCard.customInventory.createFailed"));
        } finally {
            setCategorySubmitting(false);
        }
    };

    return (
        <main
            className={`ccard-sheet ${contentEditMode ? "is-design-mode" : ""} ${hasCustomBackground ? "is-custom-background" : ""} ${className ?? ""}`}
            role="document"
            aria-label={t("characterCard.sheetLabel")}
            style={sheetBackgroundStyle}
        >
            <header className="ccard-topbar">
                <div className="ccard-heading">
                    <div className="ccard-titleGroup">
                        {mobileSection && localPortraitUrl && <img className="ccard-titlePortrait" src={localPortraitUrl} alt="" />}
                        {mobileSection && <p className="ccard-mobileEyebrow">{t("characterCard.sheetLabel")}</p>}
                        <h1 className="ccard-title">{character.name}</h1>
                        {mobileSection && <p className="ccard-mobileIdentity">
                            {character.race}
                            {character.teams[0] && <Link to={`/teams/${encodeURIComponent(character.teams[0].uuid)}`}>{character.teams[0].name}</Link>}
                        </p>}
                    </div>
                    <div className="ccard-statusDock" aria-label={t("characterCard.statusLabel")}>
                        <HpBadge
                            absolute={false}
                            showIcon
                            currentHp={currentHp}
                            maxHp={maxHp}
                            onIncreaseHp={canEdit ? increaseHp : undefined}
                            onDecreaseHp={canEdit ? decreaseHp : undefined}
                            label={t("characterCard.hp.label")}
                            inlineControls={Boolean(mobileSection)}
                            pending={isHpUpdating}
                        />
                    </div>
                </div>
                <div className="ccard-actions">
                    <div className="ccard-sessionState" aria-live="polite">
                        <span className={`ccard-modeLabel ${contentEditMode ? "is-arrange" : "is-play"}`}>
                            {contentEditMode ? t("characterCard.mode.arrange") : (canEdit ? t("characterCard.mode.play") : t("characterCard.mode.readOnly"))}
                        </span>
                        <span className={`ccard-saveStatus ccard-saveStatus--${saveStatus.status}`} aria-busy={saveStatus.status === "saving"}>
                            {saveStatus.status === "saving" && <span className="ccard-saveSpinner" aria-hidden="true" />}
                            {t(`characterCard.save.${saveStatus.status}`)}
                        </span>
                    </div>
                    {!mobileSection && <button
                        type="button"
                        className="ccard-iconButton"
                        aria-label={t("characterCard.actions.resetLayout")}
                        title={t("characterCard.actions.resetLayout")}
                        onClick={resetLayout}
                    >
                        <RotateCcw size={17} strokeWidth={2.2} aria-hidden="true" />
                    </button>}
                    {canEdit && (
                        <button
                            type="button"
                            className={`ccard-modeToggle ${contentEditMode ? "is-active" : ""}`}
                            aria-label={contentEditMode ? t("characterCard.actions.disableEditMode") : t("characterCard.actions.enableEditMode")}
                            aria-pressed={contentEditMode}
                            title={contentEditMode ? t("characterCard.actions.editModeActive") : t("characterCard.actions.enableEditMode")}
                            onClick={onToggleDesignMode}
                        >
                            <Pencil size={17} strokeWidth={2.2} aria-hidden="true" />
                        </button>
                    )}
                    {canEdit && (
                        <>
                            <div className="ccard-actionMenu">
                                <button
                                    type="button"
                                    className="ccard-iconButton"
                                    aria-label={t("characterCard.actions.openActionMenu")}
                                    aria-expanded={actionMenuOpen}
                                    aria-haspopup="menu"
                                    title={t("characterCard.actions.openActionMenu")}
                                    onClick={() => setActionMenuOpen((open) => !open)}
                                >
                                    <MoreVertical size={17} strokeWidth={2.2} aria-hidden="true" />
                                </button>
                                {actionMenuOpen && (
                                    <div className="ccard-actionMenuPanel" role="menu">
                                        <button type="button" role="menuitem" onClick={openBackgroundUploadModal}>
                                            {t("characterCard.background.upload")}
                                        </button>
                                        {hasCustomBackground && (
                                            <button type="button" role="menuitem" onClick={clearBackground}>
                                                {t("characterCard.background.remove")}
                                            </button>
                                        )}
                                        <button type="button" role="menuitem" onClick={openCreateCategoryModal}>
                                            {t("characterCard.customInventory.createTable")}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </header>

            {mobileSection && (
                <nav className="ccard-mobileSections" aria-label={t("mobile.sheet.sections")}>
                    {mobileSections.map((section) => (
                        <Link
                            key={section}
                            to={{ search, hash: section === "combat" ? "" : `#${section}` }}
                            preventScrollReset
                            aria-current={section === mobileSection ? "page" : undefined}
                        >
                            <span>{t(section === "combat" ? "mobile.sheet.combat" : `characterCard.modules.${section}`)}</span>
                        </Link>
                    ))}
                </nav>
            )}
            <div className="ccard-workbench" ref={workbenchRef} style={workbenchStyle}>
                <SheetModule id="identity" title={t("characterCard.modules.identity")} layout={layout.identity} hidden={Boolean(mobileSection)} {...moduleControls}>
                    <Identity race={character.race} firstTeam={character.teams[0]} />
                </SheetModule>

                <SheetModule id="portrait" title={t("characterCard.modules.portrait")} layout={layout.portrait} hidden={Boolean(mobileSection && (!contentEditMode || mobileSection !== "combat"))} {...moduleControls}>
                    <Portrait
                        src={localPortraitUrl}
                        editable={contentEditMode}
                        uploading={isPortraitUploading}
                        error={portraitUploadError}
                        onUpload={uploadPortrait}
                    />
                </SheetModule>

                <SheetModule id="notes" title={t("characterCard.modules.notes")} layout={layout.notes} hidden={hideSection("notes")} {...moduleControls}>
                    <Notes
                        slug={character.slug}
                        notes={character.notes}
                        noteTabs={character.noteTabs}
                        variant="panel"
                        saveStatus={saveStatus}
                        refresh={refresh}
                        editable={canEdit}
                    />
                </SheetModule>

                <SheetModule id="stats" title={t("characterCard.modules.stats")} layout={layout.stats} hidden={hideSection("combat")} {...moduleControls}>
                    <Stats values={stats} editable={contentEditMode} onChange={updateStat} />
                </SheetModule>

                <SheetModule id="skills" title={t("characterCard.modules.skills")} layout={layout.skills} hidden={hideSection("skills")} {...moduleControls}>
                    <Skills
                        primary={primarySkills}
                        secondary={secondarySkills}
                        editable={contentEditMode}
                        movable={contentEditMode}
                        onAddPrimarySkill={addPrimarySkill}
                        onDeletePrimarySkill={deletePrimarySkill}
                        onMovePrimarySkill={movePrimarySkill}
                        onAddSecondarySkill={addSecondarySkill}
                        onDeleteSecondarySkill={deleteSecondarySkill}
                        onMoveSecondarySkill={moveSecondarySkill}
                    />
                </SheetModule>

                <SheetModule id="inventory" title={t("characterCard.modules.inventory")} layout={layout.inventory} hidden={hideSection("inventory")} {...moduleControls}>
                    <Inventory slug={character.slug} items={character.inventory ?? []} gold={character.gold} refresh={refresh} saveStatus={saveStatus} editable={canEdit} />
                </SheetModule>

                {character.hearthstomancer.configured && (
                    <SheetModule id="deck" title={t("characterCard.modules.deck")} layout={layout.deck} hidden={hideSection("combat")} {...moduleControls}>
                        <DeckModule slug={character.slug} sheetHref={sheetHref} />
                    </SheetModule>
                )}

                {hasQuiver && (
                    <SheetModule id="quiver" title={t("quiver.title")} layout={layout.quiver} hidden={hideSection("combat")} {...moduleControls}>
                        <QuiverModule key={character.id} slug={character.slug} canPlay={canEdit} />
                    </SheetModule>
                )}

                {character.invengineerEnabled && (
                    <SheetModule id="inventions" title={t("characterCard.modules.inventions")} layout={layout.inventions} hidden={hideSection("combat")} {...moduleControls}>
                        <InventionsModule key={character.id} characterId={character.id} slug={character.slug} />
                    </SheetModule>
                )}

                {lightBook && (
                    <SheetModule id="light-book" title={t("lightBook.title")} layout={lightBookLayout} hidden={hideSection("combat")} {...moduleControls}>
                        <LightBookModule book={lightBook} sheetHref={sheetHref} />
                    </SheetModule>
                )}

                {inventoryCategories.map((category, index) => {
                    const moduleId = `inventory-category:${category.id}` as ModuleId;

                    return (
                        <SheetModule
                            key={category.id}
                            id={moduleId}
                            title={category.name}
                            layout={layout[moduleId] ?? createDefaultDynamicLayout(index)}
                            className="ccard-module--inventory-category"
                            hidden={hideSection("inventory")}
                            {...moduleControls}
                        >
                            <InventoryCategorySheet
                                slug={character.slug}
                                category={category}
                                saveStatus={saveStatus}
                                refresh={refresh}
                                editable={canEdit}
                            />
                        </SheetModule>
                    );
                })}
            </div>
            <Modal
                ref={createCategoryModalRef}
                title={t("characterCard.customInventory.createTable")}
                size="sm"
                align="center"
                panelClassName="notes-panel invAdd-panel"
                headerClassName="notes-header invAdd-header"
                titleClassName="notes-title invAdd-title"
                footerClassName="notes-actions"
                onClose={() => {
                    setActionMenuOpen(false);
                    setCategoryStatus(null);
                }}
            >
                <form className="ccard-createCategoryForm" onSubmit={createCategory}>
                    <label htmlFor={`inventory-category-name-${character.slug}`}>
                        {t("characterCard.customInventory.categoryName")}
                    </label>
                    <input
                        id={`inventory-category-name-${character.slug}`}
                        value={categoryName}
                        onChange={(event) => setCategoryName(event.target.value)}
                        placeholder={t("characterCard.customInventory.categoryPlaceholder")}
                        required
                        maxLength={100}
                        autoFocus
                    />
                    {categoryStatus && <p role="status">{categoryStatus}</p>}
                    <div className="ccard-createCategoryActions">
                        <button type="button" onClick={() => createCategoryModalRef.current?.close()}>
                            {t("common.actions.cancel")}
                        </button>
                        <button type="submit" disabled={categorySubmitting}>
                            {categorySubmitting ? t("characterCard.customInventory.creating") : t("common.actions.create")}
                        </button>
                    </div>
                </form>
            </Modal>
            <Modal
                ref={backgroundUploadModalRef}
                title={t("characterCard.background.upload")}
                subtitle={t("characterCard.background.modalSubtitle")}
                size="sm"
                align="center"
                panelClassName="notes-panel invAdd-panel"
                headerClassName="notes-header invAdd-header"
                titleClassName="notes-title invAdd-title"
                subtitleClassName="invAdd-subtitle"
                footerClassName="notes-actions"
                onClose={() => {
                    setActionMenuOpen(false);
                    setBackgroundFile(null);
                    clearBackgroundUploadError();
                }}
            >
                <form className="ccard-backgroundUploadForm" onSubmit={submitBackgroundUpload}>
                    <label htmlFor={`character-background-${character.slug}`}>
                        {t("characterCard.background.file")}
                    </label>
                    <input
                        id={`character-background-${character.slug}`}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => {
                            setBackgroundFile(event.target.files?.[0] ?? null);
                            clearBackgroundUploadError();
                        }}
                    />
                    <p className="ccard-backgroundUploadHint">{t("characterCard.background.help")}</p>
                    {backgroundUploadError && <p className="ccard-backgroundUploadError" role="alert">{backgroundUploadError}</p>}
                    <div className="ccard-createCategoryActions">
                        <button type="button" onClick={() => backgroundUploadModalRef.current?.close()}>
                            {t("common.actions.cancel")}
                        </button>
                        <button type="submit" disabled={!backgroundFile || isBackgroundUploading}>
                            {isBackgroundUploading ? t("characterCard.background.uploading") : t("common.actions.save")}
                        </button>
                    </div>
                </form>
            </Modal>
        </main>
    );
};

export default CharacterCard;
