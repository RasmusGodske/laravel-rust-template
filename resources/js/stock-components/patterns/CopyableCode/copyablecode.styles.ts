/**
 * CopyableCode styling contract — our own class strings, framework-neutral.
 *
 * At rest the value reads as plain mono text: the -ml-1 pulls the button left
 * by exactly its own padding, so the text lines up with text above and below.
 * Hover and keyboard focus reveal a muted surface and the copy icon. The icon's
 * space is always reserved, so revealing it never shifts the layout.
 */
export type CopyableCodeSize = 'sm' | 'md';

/** The button itself — the value is the control. */
export const copyableCodeBase =
    'group -ml-1 inline-flex max-w-full cursor-pointer items-center gap-1 rounded-[4px] px-1 py-px font-mono text-body-strong outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1';

/** Font size per size: sm (11px) for table cells, md (12px) for headers and panels. */
export const copyableCodeSizeClasses: Record<CopyableCodeSize, string> = {
    sm: 'text-[11px] leading-4',
    md: 'text-xs leading-4',
};

/** The text; selectable so a failed copy can fall back to selecting it. */
export const copyableCodeText = 'min-w-0 truncate select-text';

/** The 12px icon, hidden until hover or focus; its space is always reserved. */
export const copyableCodeIcon =
    'size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-[120ms] group-hover:opacity-100 group-focus-visible:opacity-100';

/** The icon after a successful copy: a success-coloured check, always visible. */
export const copyableCodeIconCopied = 'size-3 shrink-0 text-success opacity-100';
