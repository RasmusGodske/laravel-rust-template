/**
 * NavItem's fixtures: a row at rest, the active row and a row with a count, as plain data, which the page's artboards
 * and the tests render. The icon is a slot, not data, so the examples pick one; `count` fills the `#badge` slot.
 */
export interface NavItemStoryArgs {
    /** The row label (default slot). */
    label: string;
    /** Destination href. */
    href: string;
    /** Whether the row is the active route (wrapper-computed). */
    active?: boolean;
    /** Tooltip shown when the sidebar collapses to the icon rail. */
    tooltip?: string;
    /** A count shown at the end of the row (the `#badge` slot); not a prop. */
    count?: number;
}

interface NavItemStory {
    name: string;
    args: NavItemStoryArgs;
}

export const navItemStories: NavItemStory[] = [
    { name: 'Default', args: { label: 'Dashboard', href: '/dashboard', tooltip: 'Dashboard' } },
    { name: 'Active', args: { label: 'Dashboard', href: '/dashboard', active: true, tooltip: 'Dashboard' } },
    { name: 'WithCount', args: { label: 'Requests', href: '/requests', count: 3, tooltip: 'Requests' } },
];
