/**
 * Internal composable — `{ start, end }`: which edges remain scrollable.
 * Drives `MessageScrollerButton`'s visibility. Pattern-internal (no separate
 * mirror entry). Thin re-export of the vendored engine — see
 * `useMessageScroller.ts`'s header comment for why no adaptation was needed.
 *
 * @internal
 */
export { useMessageScrollerScrollable } from '@/stock-components/ui/message-scroller';
