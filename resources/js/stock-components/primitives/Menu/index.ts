export { default as MenuItem } from './MenuItem.vue';
export { default as MenuSeparator } from './MenuSeparator.vue';
export { default as MenuLabel } from './MenuLabel.vue';
export { default as MenuGroup } from './MenuGroup.vue';
export { default as MenuSub } from './MenuSub.vue';
export { default as MenuSubTrigger } from './MenuSubTrigger.vue';
export { default as MenuSubContent } from './MenuSubContent.vue';

/** @public — intent type for MenuItem */
export type { MenuItemIntent } from './MenuItem.vue';

/** @public — the descriptor shape for descriptor-driven presets; ActionMenu is its only consumer today */
export type { MenuItemDescriptor } from './menuItemDescriptor';

/**
 * Panel + item class strings a root's own Content component applies — pure
 * data (no `cn` import); the caller does its own `cn()` merge. See menuStyles.ts's
 * docblock for the exact per-usage parameters.
 *
 * @public — DropdownMenu.vue/ContextMenu.vue consume menuPanelBaseClass/
 * menuPanelRootExtraClass/menuPanelHeightClass/menuPanelOriginClass directly
 * from menuStyles.ts, not via this barrel, so those four have an in-repo
 * importer already. The remaining seven (menuPanelSubExtraClass and the
 * MenuItem/Label/Separator/SubTrigger class strings) are consumed by their
 * own vocabulary component files the same way — direct import from
 * menuStyles.ts, not this barrel — so the barrel re-export itself has no
 * in-repo importer yet. It stays public regardless: a caller building a
 * custom root under R1.4's "single home for panel/item classes" needs these
 * exact strings, and re-deriving them at a call site is the failure this
 * barrel exists to prevent.
 */
export {
    menuPanelBaseClass,
    menuPanelRootExtraClass,
    menuPanelSubExtraClass,
    menuPanelHeightClass,
    menuPanelOriginClass,
    menuItemBaseClass,
    menuItemDestructiveClass,
    menuLabelClass,
    menuSeparatorClass,
    menuSubTriggerClass,
    menuSubTriggerChevronClass,
} from './menuStyles';
// Parts other components use, published here so nothing imports past this file.
export * from './menuVocabulary.render';
