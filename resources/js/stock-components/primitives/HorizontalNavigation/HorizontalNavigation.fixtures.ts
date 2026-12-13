/**
 * HorizontalNavigation's fixtures: its bars as plain data, which the page's artboards and the tests render. Each state
 * is one or more stacked bars, each with its name, its active option and its options (a label, optionally a count or
 * an address). An option's icon is a component, not data, so the fixtures have none.
 */
interface HorizontalNavigationStoryOption {
    value: string;
    label: string;
    /** When non-null, renders a trailing count Badge after the label. */
    badge?: number | null;
    /** When set, the option navigates (renders the injected link) instead of selecting. */
    href?: string;
}

export interface HorizontalNavigationStoryBar {
    /** Accessible name for this bar's navigation landmark. */
    ariaLabel: string;
    /** The active option's value. */
    active: string;
    options: HorizontalNavigationStoryOption[];
    /** Optional wrapper class (e.g. `mt-1` on a stacked sub-navigation). */
    class?: string;
}

export interface HorizontalNavigationStoryArgs {
    /** One or more stacked bars (the second is a scoped sub-navigation). */
    bars: HorizontalNavigationStoryBar[];
}

interface HorizontalNavigationStory {
    name: string;
    args: HorizontalNavigationStoryArgs;
}

/** The active option, a count, stacked bars (a sub-navigation under the first), and an option that is a link. */
export const horizontalNavigationStories: HorizontalNavigationStory[] = [
    // The workbench case: two view-switch options, the second carrying a count badge.
    {
        name: 'Default',
        args: {
            bars: [
                {
                    ariaLabel: 'Workbench sections',
                    active: 'editor',
                    options: [
                        { value: 'editor', label: 'Model Editor' },
                        { value: 'grid', label: 'Simulation grid', badge: 10 },
                    ],
                },
            ],
        },
    },
    // Stacked: a primary bar plus a scoped sub-navigation below it.
    {
        name: 'Stacked',
        args: {
            bars: [
                {
                    ariaLabel: 'Primary',
                    active: 'metrics',
                    options: [
                        { value: 'sources', label: 'Data Sources' },
                        { value: 'metrics', label: 'Metrics', badge: 4 },
                        { value: 'calc', label: 'Calculation' },
                    ],
                },
                {
                    ariaLabel: 'Sub',
                    active: 'all',
                    class: 'mt-1',
                    options: [
                        { value: 'all', label: 'All' },
                        { value: 'errors', label: 'With errors', badge: 2 },
                    ],
                },
            ],
        },
    },
    // An option can lead to another page (href) instead of switching a view.
    {
        name: 'WithLink',
        args: {
            bars: [
                {
                    ariaLabel: 'With link',
                    active: 'editor',
                    options: [
                        { value: 'editor', label: 'Editor' },
                        { value: 'docs', label: 'Docs', href: '/docs' },
                    ],
                },
            ],
        },
    },
];
