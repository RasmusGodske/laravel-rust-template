/**
 * Menu styling contract — the single home for the panel + item class strings
 * shared by DropdownMenu and ContextMenu (ADR 002 R1.4).
 *
 * PURE DATA ONLY — no imports, not even `cn`, as every `*.styles.ts` in this package (badge.styles.ts,
 * switch.styles.ts, ...). Each CALLER (MenuItem.vue, DropdownMenu's Content, ...) does its own `cn()` merge.
 */

export type MenuItemIntent = 'default' | 'destructive';

/**
 * R1.1 — the fix that must exist in exactly one place. shadcn's own `destructive`
 * item variant paints the item `text-destructive-foreground` — a light,
 * on-SOLID token — which is invisible on the popover's light surface:
 * `--destructive-foreground` and `--popover` are both near-white in light mode
 * (verified in a real browser, see ADR 002 "the Delete item is invisible"). We
 * never set that variant; we apply `text-destructive` (a legible on-SURFACE
 * token) ourselves, on top of the plain item.
 */
export const menuItemDestructiveClass =
    'text-destructive focus:text-destructive focus:bg-destructive/10 data-[highlighted]:text-destructive data-[highlighted]:bg-destructive/10 [&_svg]:!text-destructive';

/** Base class string for a MenuItem. Combine with menuItemDestructiveClass via cn() when intent is 'destructive'. */
export const menuItemBaseClass =
    "focus:bg-accent focus:text-accent-foreground data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground relative flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[inset]:pl-8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground";

/** Class string for a MenuLabel (non-interactive group heading). */
export const menuLabelClass = 'px-2 py-1.5 text-sm font-medium data-[inset]:pl-8';

/** Class string for a MenuSeparator (hairline divider). */
export const menuSeparatorClass = 'bg-border -mx-1 my-1 h-px';

/**
 * Class string for a MenuSubTrigger. The vendored DropdownMenuSubTrigger and
 * ContextMenuSubTrigger disagree here — Dropdown's lacks the `[&_svg]:*` icon
 * sizing utilities that Context's has (registry drift between the two shadcn
 * templates, not an intentional difference) — this is the more complete of the
 * two, taken as the single answer now that there's one home for it.
 */
export const menuSubTriggerClass =
    "focus:bg-accent focus:text-accent-foreground data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground data-[open]:bg-accent data-[open]:text-accent-foreground flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-[inset]:pl-8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

/** Class for the trailing chevron MenuSubTrigger auto-renders. */
export const menuSubTriggerChevronClass = 'ml-auto size-4';

/**
 * The 17 classes byte-identical across all four floating-panel usages (root
 * Content + SubContent, both families) — verified by diffing the vendored
 * source directly, not estimated:
 *   bg-popover, text-popover-foreground, pointer-events-auto, z-popover (the named layer), min-w-[8rem], rounded-md,
 *   border, p-1, and the 10 open/close animation + slide-direction classes.
 */
export const menuPanelBaseClass =
    'bg-popover text-popover-foreground pointer-events-auto z-popover min-w-[8rem] rounded-md border p-1 ' +
    'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 ' +
    'data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 ' +
    'data-[open]:animate-in data-[closed]:animate-out data-[closed]:fade-out-0 data-[open]:fade-in-0 ' +
    'data-[closed]:zoom-out-95 data-[open]:zoom-in-95 ' +
    'data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 ' +
    'data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2';

/**
 * Root panels (DropdownMenuContent, ContextMenuContent) SCROLL and cap height
 * via a family CSS var (see menuPanelHeightClass). Add this alongside
 * menuPanelBaseClass for a root panel.
 */
export const menuPanelRootExtraClass = 'overflow-x-hidden overflow-y-auto shadow-md';

/**
 * Sub panels (MenuSubContent) CLIP and never cap height — verified against
 * the vendored source, neither family's *SubContent has a max-h at all. Add
 * this alongside menuPanelBaseClass for a sub panel.
 */
export const menuPanelSubExtraClass = 'overflow-hidden shadow-lg';

/**
 * ONLY the two ROOT panels cap height, via reka/radix's
 * `--<vendor>-<family>-content-available-height`. Pure string interpolation —
 * no merge, so no `cn` needed here either.
 */
export function menuPanelHeightClass(availableHeightVar: string): string {
    return `max-h-(${availableHeightVar})`;
}

/**
 * DropdownMenuContent and BOTH *SubContent panels set a transform-origin var;
 * ContextMenu's ROOT content does NOT (R2.4 — no side/align for a cursor
 * anchor, so no side to originate from). Menu/MenuSubContent.vue (the
 * vocabulary's OWN sub-content, family-agnostic per R1.3) omits calling this
 * too, rather than threading a family-specific var name through MenuFamily —
 * the one visual cost of that is the submenu open/close transition animates
 * from a default origin instead of the trigger edge. DropdownMenuContent /
 * ContextMenuContent (root-level, already family-aware) call this with their
 * own family's var.
 */
export function menuPanelOriginClass(originVar: string): string {
    return `origin-(${originVar})`;
}
