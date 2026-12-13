/**
 * ChatWindow styling contract — our own class strings, framework-neutral.
 *
 * ChatWindow is our own (no shadcn base), pure layout composition of
 * already-styled patterns (MessageScroller/ChatMessage/ChatComposer) — the
 * classes below only own the frame around them:
 *
 *   - `chatWindowRootBase` — the column: header (shrink), scroller (grows),
 *     composer (shrink). `min-h-0` on the root lets the scroller's own
 *     `min-h-0 flex-1` actually shrink below its content size instead of
 *     forcing the whole window to grow with the conversation.
 *   - `chatWindowHeaderBase` / `chatWindowComposerBase` — shrink-to-content
 *     frame slots; the header gets a bottom rule (title bar convention), the
 *     composer just gets breathing room (ChatComposer already owns its own
 *     bordered card surface, so no border here — a second border would double up).
 *   - `chatWindowScrollerBase` — passed to `MessageScroller` so it grows to
 *     fill the remaining column space.
 *   - `chatWindowEmptyBase` — centered placeholder, replaces the scroller
 *     entirely while `messages` is empty (DataTable's empty-row precedent).
 *   - `chatWindowLoadingOlderBase` — a small pill anchored to the scroller's
 *     top edge (absolute within `MessageScroller`'s own `relative` root, same
 *     positioning technique as `messageScrollerButtonBase`), so it overlays
 *     rather than participates in `MessageScrollerContent`'s child list (which
 *     the scroll engine walks to detect prepend/append).
 *
 * Dark-mode variants are dropped (DESIGN.md: color_mode is light-only, dark
 * tokens unmaintained) — none of the resolved classes below carry any.
 */

export const chatWindowRootBase = 'flex h-full min-h-0 flex-col';

export const chatWindowHeaderBase = 'shrink-0 border-b border-border';

export const chatWindowScrollerBase = 'min-h-0 flex-1';

export const chatWindowComposerBase = 'shrink-0 p-3';

export const chatWindowEmptyBase = 'flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground';

export const chatWindowLoadingOlderBase = 'absolute inset-x-0 top-2 z-10 flex items-center justify-center gap-2 text-xs text-muted-foreground';
