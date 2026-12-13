/**
 * MessageScroller's public type surface — canonical-owned local names,
 * matching the Bubble/Marker/Message precedent (`export type { X } from
 * './X.vue'` / `'./x.styles.ts'`, never straight from `ui/`).
 *
 * These are plain re-exports of the vendored engine's shapes today
 * — MessageScroller has no cva-mapped variant types the way Bubble/Marker do,
 * so there's no remapping to do. But the LOCAL name is still the seam:
 * `ui/` is vendored and may be re-vendored from upstream, so it can
 * drift, and re-exporting from `ui/` directly (as this file did before
 * review) removes that seam — a shape change on re-vendor would need
 * updating every canonical file that imports the type, instead of one line
 * here.
 *
 * @public — some of these (e.g. `MessageScrollerVisibilityState`) are
 * exported API surface for a future consumer, unconsumed within this task —
 * matching the Badge/Bubble/Marker precedent.
 */
export type {
    MessageScrollerButtonDirection,
    MessageScrollerDefaultScrollPosition,
    MessageScrollerProviderProps,
    MessageScrollerScrollable,
    MessageScrollerScrollAlign,
    MessageScrollerScrollOptions,
    MessageScrollerVisibilityState,
} from '@/stock-components/ui/message-scroller';
