/**
 * Avatar styling contract — our own class strings, framework-neutral.
 *
 * Avatar renders as a circular element showing either a photo (`src`) or
 * derived initials. Sizes follow the design-system Avatar tile scale:
 *   sm  → size-8  (32 px)
 *   md  → size-10 (40 px)   [default]
 *   lg  → size-12 (48 px)
 */
export type AvatarSize = 'sm' | 'md' | 'lg';

/** Shared base — always applied, regardless of src vs initials. */
export const avatarBase = 'inline-flex shrink-0 rounded-full overflow-hidden';

export const avatarSizeClasses: Record<AvatarSize, string> = {
    sm: 'size-8 text-xs',
    md: 'size-10 text-sm',
    lg: 'size-12 text-base',
};

/** Applied to the `<img>` element when a `src` is provided. */
export const avatarImgClasses = 'w-full h-full object-cover';

/**
 * Applied to the initials `<span>` when no `src` is provided.
 * Callers may override the background/foreground via an inline `:style`
 * attribute (e.g. the `avatarColors(name)` utility) — the design-system
 * layer stays framework-neutral and app-free.
 */
export const avatarInitialsClasses = 'flex items-center justify-center w-full h-full bg-muted text-muted-foreground font-medium';

/**
 * Derive initials from a name string.
 *
 * Rules:
 *  - Multi-word: first letter of first word + first letter of last word, upper-cased.
 *  - Single word: first two letters, upper-cased.
 *  - Empty / whitespace: empty string.
 *
 * Pure and deterministic.
 */
export function deriveInitials(name: string): string {
    const trimmed = name.trim();
    if (!trimmed) return '';

    const parts = trimmed.split(/\s+/);
    if (parts.length >= 2) {
        return ((parts[0][0] ?? '') + (parts[parts.length - 1][0] ?? '')).toUpperCase();
    }

    return (parts[0]?.slice(0, 2) ?? '').toUpperCase();
}
