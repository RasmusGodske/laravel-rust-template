/**
 * TimelineLane pattern public surface.
 *
 * Internal sub-components and pure helpers (timelineLane.ts) are NOT exported
 * here — consumers use the component and its slot types only.
 */

/**
 * @public
 */
export { default as TimelineLane } from './TimelineLane.vue';

/**
 * @public
 */
export type { ClippedSegment, ChangeKind } from './TimelineLane.vue';

/**
 * Pure diff classifier — exposed so feature code (e.g. the bulk-edit change
 * summary) can categorise a before/after period pair without reimplementing the
 * lane's logic. Pure-TS only; does not affect component rendering.
 *
 * @public
 */
export { classifyChangeKind } from './timelineLane';
