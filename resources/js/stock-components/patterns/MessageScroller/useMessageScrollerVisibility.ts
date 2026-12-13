/**
 * Internal composable — `{ currentAnchorId, visibleMessageIds }`, backed by
 * an `IntersectionObserver` acquired for the lifetime of the calling scope.
 * Pattern-internal (no separate mirror entry). Thin re-export of the
 * vendored engine — see `useMessageScroller.ts`'s header comment for why no
 * adaptation was needed. Not exercised by this task's behavioral test suite
 * (auto-scroll/jump-button/prepend-preserve/scrollTo all resolve through
 * `scrollable`, not `visibility`) — a future consumer (e.g. read receipts)
 * covers it when it lands.
 *
 * @public — exported API surface for a future consumer (read receipts);
 * unconsumed within this task, matching the Badge/Bubble/Marker precedent.
 * @internal
 */
export { useMessageScrollerVisibility } from '@/stock-components/ui/message-scroller';
