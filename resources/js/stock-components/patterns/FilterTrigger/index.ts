export { default as FilterTrigger } from './FilterTrigger.vue';
export { filterBarContextKey } from './filter-trigger.context';
/** @public — the coordination contract a FilterBar provides to its triggers */
export type { FilterBarContext } from './filter-trigger.context';
// Parts other components use, published here so nothing imports past this file.
export { default as FilterAction } from './FilterAction.vue';
