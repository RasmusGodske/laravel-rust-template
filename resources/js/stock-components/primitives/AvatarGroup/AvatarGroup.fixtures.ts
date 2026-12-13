/**
 * AvatarGroup's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. The
 * coloured initials are an inline style, standing in for a per-person colour the app would pass.
 */
import type { AvatarGroupSize, AvatarGroupSurface } from './AvatarGroup.vue';

export interface AvatarGroupStoryItem {
    id?: string | number;
    src?: string;
    name?: string;
    initials?: string;
    alt?: string;
    style?: Record<string, string>;
}

export interface AvatarGroupStoryArgs {
    items: AvatarGroupStoryItem[];
    surface?: AvatarGroupSurface;
    size?: AvatarGroupSize;
    max?: number;
}

interface AvatarGroupStory {
    name: string;
    args: AvatarGroupStoryArgs;
}

const FIVE_PEOPLE: AvatarGroupStoryItem[] = [
    { id: 1, name: 'Dana Lee' },
    { id: 2, name: 'Sam Ortiz' },
    { id: 3, name: 'Priya N' },
    { id: 4, name: 'Jordan Kim' },
    { id: 5, name: 'Alex Fox' },
];

const THREE_PEOPLE: AvatarGroupStoryItem[] = FIVE_PEOPLE.slice(0, 3);

/**
 * A small deterministic per-person color pair, standing in for the app's
 * `avatarColors(name)` utility (which the design-system layer may not import).
 */
const COLORED_STYLE = { backgroundColor: '#ede9fe', color: '#6d28d9' };

/** The main AvatarGroup states: stacked, coloured initials, the overflow chip, the surfaces and the sizes. */
export const avatarGroupStories: AvatarGroupStory[] = [
    // Default: all avatars shown, no overflow
    {
        name: 'Default',
        args: { items: THREE_PEOPLE, size: 'md' },
    },

    // style passthrough — colored initials via the `style` field on each item
    {
        name: 'ColoredInitials',
        args: {
            items: THREE_PEOPLE.map(item => ({ ...item, style: COLORED_STYLE })),
            size: 'md',
        },
    },

    // Overflow — max avatars shown + a "+N" chip
    {
        name: 'Overflow',
        args: { items: FIVE_PEOPLE, max: 3, size: 'md' },
    },

    // Surface variants (ring token matches the surface behind the group)
    { name: 'SurfaceCard', args: { items: THREE_PEOPLE, surface: 'card', size: 'md' } },
    { name: 'SurfaceBackground', args: { items: THREE_PEOPLE, surface: 'background', size: 'md' } },
    { name: 'SurfacePopover', args: { items: THREE_PEOPLE, surface: 'popover', size: 'md' } },
    { name: 'SurfaceMuted', args: { items: THREE_PEOPLE, surface: 'muted', size: 'md' } },

    // Size variants
    { name: 'SizeSm', args: { items: THREE_PEOPLE, size: 'sm' } },
    { name: 'SizeMd', args: { items: THREE_PEOPLE, size: 'md' } },
    { name: 'SizeLg', args: { items: THREE_PEOPLE, size: 'lg' } },
];
