/**
 * Avatar's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. The photo is
 * a small inline image, so nothing is fetched.
 */
import type { AvatarSize } from './Avatar.vue';

export interface AvatarStoryArgs {
    src?: string;
    name?: string;
    initials?: string;
    size?: AvatarSize;
    alt?: string;
    /** Inline style passthrough — e.g. a stand-in for `avatarColors(name)`. */
    style?: Record<string, string>;
}

interface AvatarStory {
    name: string;
    args: AvatarStoryArgs;
}

/** A small inline SVG standing in for a photo, the same every time and never fetched. */
const STABLE_IMAGE_SRC =
    'data:image/svg+xml,%3Csvg xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22 width%3D%2240%22 height%3D%2240%22%3E%3Crect width%3D%2240%22 height%3D%2240%22 fill%3D%22%234c3cb4%22%2F%3E%3C%2Fsvg%3E';

/**
 * A small deterministic per-person color pair, standing in for the app's
 * `avatarColors(name)` utility (which the design-system layer may not
 * import). Regression guard for the bug where `style` landed on the outer
 * wrapper instead of the initials span and was invisibly painted over by
 * `bg-muted` — see Avatar.vue's class doc comment.
 */
const COLORED_STYLE = { backgroundColor: '#ede9fe', color: '#6d28d9' };

/** The main Avatar states: initials (the fallback), coloured initials by `style`, a photo, and the three sizes. */
export const avatarStories: AvatarStory[] = [
    // Initials fallback — the most common usage
    {
        name: 'InitialsTwoWords',
        args: { name: 'Jane Doe', size: 'md' },
    },
    {
        name: 'InitialsSingleWord',
        args: { name: 'Admin', size: 'md' },
    },
    {
        name: 'InitialsExplicit',
        args: { name: 'Jane Doe', initials: 'JD', size: 'md' },
    },

    // style passthrough — colored initials (regression guard, see COLORED_STYLE)
    {
        name: 'ColoredInitials',
        args: { name: 'Jane Doe', size: 'md', style: COLORED_STYLE },
    },

    // Photo variant with stable data-URI
    {
        name: 'WithImage',
        args: { src: STABLE_IMAGE_SRC, name: 'Jane Doe', size: 'md', alt: 'Jane Doe' },
    },

    // Size variants (initials)
    { name: 'SizeSm', args: { name: 'Jane Doe', size: 'sm' } },
    { name: 'SizeMd', args: { name: 'Jane Doe', size: 'md' } },
    { name: 'SizeLg', args: { name: 'Jane Doe', size: 'lg' } },
];
