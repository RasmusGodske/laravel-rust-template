/**
 * AvatarGroup styling contract — our own class strings, framework-neutral.
 *
 * AvatarGroup renders a row of overlapping Avatar tiles. Overlap scales with
 * `size`; the separation ring follows `surface` (the surface the group sits
 * on) so the halo matches the background behind it, not a hardcoded color.
 */
export type AvatarGroupSize = 'sm' | 'md' | 'lg';
export type AvatarGroupSurface = 'card' | 'background' | 'popover' | 'muted';

/** Negative horizontal spacing between avatars — tighter overlap at smaller sizes. */
export const avatarGroupOverlapClasses: Record<AvatarGroupSize, string> = {
    sm: '-space-x-1.5',
    md: '-space-x-2',
    lg: '-space-x-2.5',
};

/**
 * Separation ring per surface — matches the semantic surface token so the
 * halo blends into whatever background the group sits on (card, page
 * background, popover, or a muted panel). Applied to every avatar's wrapper
 * AND the overflow chip, so overlapping tiles stay visually separated.
 */
export const avatarGroupRingClasses: Record<AvatarGroupSurface, string> = {
    card: 'ring-2 ring-card',
    background: 'ring-2 ring-background',
    popover: 'ring-2 ring-popover',
    muted: 'ring-2 ring-muted',
};

/** Base classes for the default "+N" overflow chip (display-only, no tooltip/click). */
export const avatarGroupChipClasses = 'inline-flex items-center justify-center rounded-full bg-muted text-muted-foreground font-medium';

/**
 * Chip tile size — mirrors Avatar's own size-{n}/text-{size} scale so the
 * "+N" chip reads as the same tile size as its neighboring avatars. Kept as
 * an independent copy (not imported from Avatar) so this file stays a
 * self-contained, byte-mirrorable unit — see avatar.styles.ts for the source
 * scale this must stay in sync with.
 */
export const avatarGroupChipSizeClasses: Record<AvatarGroupSize, string> = {
    sm: 'size-8 text-xs',
    md: 'size-10 text-sm',
    lg: 'size-12 text-base',
};

/**
 * Best-effort display name for an avatar item, used to build the overflow
 * chip's aria-label. Mirrors Avatar's own alt-resolution order (alt, then
 * name), falling back to initials when neither is set.
 */
export function resolveItemLabel(item: { name?: string; alt?: string; initials?: string }): string {
    return item.alt || item.name || item.initials || '';
}

/**
 * Builds the "+N" chip's aria-label naming the hidden people, e.g.
 * "3 more: Dana Lee, Sam Ortiz, Priya N". Entries with no resolvable label
 * are counted but dropped from the name list rather than rendered blank.
 *
 * Pure and deterministic.
 */
export function overflowAriaLabel(hiddenNames: string[]): string {
    const named = hiddenNames.filter(name => name.length > 0);
    return `${hiddenNames.length} more: ${named.join(', ')}`;
}
