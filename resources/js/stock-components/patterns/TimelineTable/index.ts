/**
 * TimelineTable pattern public surface.
 *
 * Internal helpers (timelineTable.ts pure fns) are NOT exported here —
 * consumers use the component and its slot/prop types only.
 */

/**
 * @public
 * @deprecated use PeriodGrid (`@/stock-components/patterns/PeriodGrid`) — see resources/design-system/migrations/timelinetable-to-periodgrid.md.
 */
export { default as TimelineTable } from './TimelineTable.vue';

/**
 * @public
 * @deprecated use PeriodGrid (`@/stock-components/patterns/PeriodGrid`) — see resources/design-system/migrations/timelinetable-to-periodgrid.md.
 */
export type { TimelineTablePeriodEntry, SelectionRange } from './TimelineTable.vue';

/**
 * @public
 * @deprecated use PeriodGrid (`@/stock-components/patterns/PeriodGrid`) — see resources/design-system/migrations/timelinetable-to-periodgrid.md.
 */
export { removeRangeById } from './timelineTable';

/**
 * @public
 * @deprecated import `PeriodTone` from `@/stock-components/lib/timeline`.
 */
export type { PeriodTone } from '@/stock-components/lib/timeline';
