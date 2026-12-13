/**
 * Separator styling contract — our own class strings, framework-neutral.
 *
 * A 1px divider line in the default border token. Orientation drives whether it
 * spans the full width (horizontal) or full height (vertical) of its container.
 */
export type SeparatorOrientation = 'horizontal' | 'vertical';

export const separatorBase = 'shrink-0 bg-border';

export const separatorOrientationClasses: Record<SeparatorOrientation, string> = {
    horizontal: 'h-px w-full',
    vertical: 'h-full w-px',
};
