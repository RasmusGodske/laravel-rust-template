export { default as NumberFilter } from './NumberFilter.vue';
/** @public — the numeric predicate shape (shared with MoneyFilter) */
export type { NumberPredicate, NumberOperator } from './number-filter.types';
// Parts other components use, published here so nothing imports past this file.
export { default as ScalarOperatorMenu } from './ScalarOperatorMenu.vue';
export * from './number-filter.styles';
export * from './number-filter.types';
