/**
 * FilterBar's fixtures: the bar's own states as plain data (nothing set, filters set, a search), which the page's
 * artboards and the tests render. The filters in it take their options from MultiSelectFilter's fixtures.
 */
export interface FilterBarStoryArgs {
    testid?: string;
    activeCount?: number;
    searchable?: boolean;
    searchPlaceholder?: string;
    search?: string;
}

interface FilterBarStory {
    name: string;
    args: FilterBarStoryArgs;
}

export const filterBarStories: FilterBarStory[] = [
    { name: 'Basic', args: { testid: 'demo', activeCount: 0 } },
    { name: 'ActiveFilters', args: { testid: 'demo', activeCount: 2 } },
    { name: 'Searchable', args: { testid: 'demo', activeCount: 1, searchable: true, searchPlaceholder: 'Search…', search: 'ali' } },
    { name: 'Open', args: { testid: 'demo', activeCount: 1 } },
];
