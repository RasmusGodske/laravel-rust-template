/**
 * MessageScroller styling contract — our own class strings,
 * framework-neutral.
 *
 * The two custom utilities `scroll-fade-b` / `scrollbar-thin` /
 * `scrollbar-gutter-stable` / `scrollbar-none` referenced below are
 * our own additions to `tokens.css` — upstream
 * defines their equivalents in its Nuxt app's global CSS, outside the
 * vendored component files, so there was nothing to vendor; see
 * tokens.css's own header comment for what was simplified and why.
 *
 * Dark-mode variants are dropped (DESIGN.md: color_mode is light-only, dark
 * tokens unmaintained) — none of the resolved classes below carried any.
 */

/** `MessageScroller` (root) — owns `data-scrollable`/`data-autoscrolling`. */
export const messageScrollerBase = 'group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden';

/** `MessageScrollerViewport` — the native scroll region (`role="region"`). */
export const messageScrollerViewportBase =
    'size-full min-h-0 min-w-0 scroll-fade-b scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-autoscrolling:scrollbar-none';

/** `MessageScrollerContent` — the flex column holding items + the tail spacer. */
export const messageScrollerContentBase = 'flex h-max min-h-full flex-col gap-8';

/**
 * `MessageScrollerItem` — one row. `content-visibility:auto` defers offscreen
 * rendering cost; `contain-intrinsic-size` gives the browser a placeholder
 * size estimate so scrollbar length doesn't jump as items enter/leave view.
 */
export const messageScrollerItemBase = 'min-w-0 shrink-0 [contain-intrinsic-size:auto_10rem] [content-visibility:auto]';

/**
 * `MessageScrollerButton` — the jump-to-end/start control. Positioned
 * absolutely within `MessageScroller`'s relative container; `data-active`
 * drives the show/hide transition (translate + scale + opacity), `data-direction`
 * flips the docked edge (top for `start`, bottom for `end`) and mirrors the icon.
 */
export const messageScrollerButtonBase =
    'absolute inset-s-1/2 -translate-x-1/2 border-border bg-background text-foreground transition-[translate,scale,opacity] duration-200 hover:bg-muted hover:text-foreground data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-400 data-[active=false]:ease-[cubic-bezier(0.7,0,0.84,0)] data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-[cubic-bezier(0.23,1,0.32,1)] data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180';
