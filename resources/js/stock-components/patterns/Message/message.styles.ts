/**
 * Message styling contract — our own class strings, framework-neutral.
 *
 * Two non-obvious mechanisms worth reading before touching this file:
 *
 * 1. **Alignment is decided ONCE, on `Message`, and everything downstream
 *    reacts to it** — no other sub-component needs its own align prop.
 *    `Message` sets `data-align` on itself (a `group/message`). Every
 *    sub-component's cross-selector then targets that one flag:
 *      - `message-content`: `group-data-[align=end]/message:*:data-slot:self-end`
 *        — "any direct child carrying a `data-slot` attribute" covers
 *        `message-header`, `Bubble`, and `message-footer` uniformly, so an
 *        end-aligned (sent) message right-aligns its header/bubble/footer as
 *        a group, with no per-component override needed.
 *      - `message-footer`: `group-data-[align=end]/message:justify-end` —
 *        belt-and-braces for footer's own internal row content (e.g. status
 *        + a retry Button laid out left-to-right).
 *      - A `Bubble` composed inside a `Message` also picks up
 *        `group-data-[align=end]/message:self-end` from ITS OWN base class
 *        (see bubble.styles.ts) — so composing `<Message align="end">` is
 *        sufficient; the caller does not additionally need `<Bubble align="end">`
 *        unless Bubble is used standalone, outside a Message.
 *
 * 2. **`message-avatar`'s bottom-anchor compensates for a footer.** `self-end`
 *    bottom-anchors the avatar within the whole message row's cross axis
 *    (header + bubble + footer stacked height). When a `message-footer` is
 *    present (`group-has-data-[slot=message-footer]/message`), the avatar
 *    shifts back up by `-translate-y-8` (32px, matching Avatar's `sm` size)
 *    so it re-aligns with the BUBBLE's bottom rather than the FOOTER's — a
 *    faithful port of upstream's compensation. Exact only when the slotted
 *    Avatar is `size="sm"`; other Avatar sizes are a close approximation
 *    (upstream's own behavior, not a our own gap).
 *
 * Dark-mode variants are dropped (DESIGN.md: color_mode is light-only, dark
 * tokens unmaintained) — none of the resolved classes below carried any.
 */

export type MessageAlign = 'start' | 'end';

/** `Message` (root) — owns `data-align`; see mechanism (1) above. */
export const messageBase = 'group/message relative flex w-full min-w-0 data-[align=end]:flex-row-reverse text-sm gap-2';

/** `MessageAvatar` — bottom-anchors, with the footer compensation from mechanism (2) above. */
export const messageAvatarBase =
    'flex w-fit shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-muted min-w-8 group-has-data-[slot=message-footer]/message:-translate-y-8';

/** `MessageContent` — the column holding header/bubble/footer; propagates end-align to its data-slot children. */
export const messageContentBase = 'flex w-full min-w-0 flex-col wrap-break-word gap-2.5 group-data-[align=end]/message:*:data-slot:self-end';

/**
 * `MessageHeader` — sender name / timestamp, above the bubble. Shares scale
 * and horizontal padding with `MessageFooter` (both align with `BubbleContent`'s
 * own `px-3.5`); zeroes that padding out when the composed `Bubble` is
 * `variant="ghost"` (unframed, flush-left) via `group-has-data-[variant=ghost]/message`
 * — `Bubble`'s own `data-variant` attribute is the flag this reacts to.
 */
export const messageHeaderBase =
    'flex max-w-full min-w-0 items-center text-xs font-medium text-muted-foreground px-3.5 group-has-data-[variant=ghost]/message:px-0';

/** `MessageFooter` — status / actions, below the bubble. Same scale/padding/ghost rule as `MessageHeader`. */
export const messageFooterBase =
    'flex max-w-full min-w-0 items-center group-data-[align=end]/message:justify-end text-xs font-medium text-muted-foreground px-3.5 group-has-data-[variant=ghost]/message:px-0';

/** `MessageGroup` — consecutive messages from one sender; tighter `gap-2` than a caller's own multi-message stack. */
export const messageGroupBase = 'flex min-w-0 flex-col gap-2';
