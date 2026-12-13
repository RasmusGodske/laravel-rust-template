/**
 * Internal composable — imperative scroll control: `scrollToMessage`,
 * `scrollToEnd`, `scrollToStart`. Pattern-internal (no separate mirror
 * entry), same precedent as DataTable's `useDataTableState`/`useDataTableRender`.
 * Thin re-export: the engine lives in the vendored, pristine
 * `ui/message-scroller/useMessageScroller.ts` (a faithful port of
 * shadcn-vue's composable — zero reka-ui imports, pure Vue 3 + browser APIs,
 * so nothing needed adapting beyond import paths in the surrounding `.vue`
 * files). Must be called within a
 * `MessageScrollerProvider` (throws otherwise).
 *
 * @internal
 */
export { useMessageScroller } from '@/stock-components/ui/message-scroller';
