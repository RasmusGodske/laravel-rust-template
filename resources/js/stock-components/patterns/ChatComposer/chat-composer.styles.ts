/**
 * ChatComposer styling contract — our own class strings, framework-neutral.
 *
 * Two axes:
 *   - `chatComposerSurfaceBase` — the bordered/rounded card the textarea and
 *     send button sit inside; owns the focus ring (via `focus-within`, since
 *     the interactive element is the child `<textarea>`, not this div).
 *   - `chatComposerTextareaBase` — passed as the composed `Textarea`'s
 *     `class` prop to blend it borderless into the surface above. `cn`
 *     (tailwind-merge) resolves every conflict against Textarea's own base
 *     classes (border/shadow/ring/background) — this file only needs to
 *     state the override, not repeat Textarea's non-conflicting classes
 *     (rounded corners, padding scale, `field-sizing-content` auto-grow,
 *     the `min-h-16` floor are all left as Textarea's own decision).
 *
 * Dark-mode variants are dropped (DESIGN.md: color_mode is light-only, dark
 * tokens unmaintained) — none of the resolved classes below carry any.
 */

export const chatComposerSurfaceBase =
    'flex items-end gap-2 rounded-lg border border-input bg-card p-2 shadow-sm transition-[color,box-shadow] duration-200 focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]';

export const chatComposerTextareaBase =
    'flex-1 resize-none border-0 bg-transparent px-1 py-1.5 shadow-none focus-visible:border-transparent focus-visible:ring-0';
