/**
 * PickerPopover's fixtures: its states (the rows, a chosen row, loading, no match, failed, more matches than rows) as
 * plain data, which the page's artboards and the tests render. Every state is open, since closed it is only its
 * button; `pickerStoryRows` makes any number of invented records, which PickerInput's fixtures use too.
 */
export interface PickerStoryRow {
    id: number;
    name: string;
    secondary?: string;
    /** Initials drawn in the leading tile. */
    initials: string;
    /** Label of the trailing Badge. */
    badge?: string;
}

export interface PickerPopoverStoryArgs {
    open: boolean;
    trigger: string;
    rows: PickerStoryRow[];
    total: number;
    loading: boolean;
    error: string | null;
    selectedId?: number | null;
    /** What the search field starts with. */
    initialSearch?: string;
}

interface PickerPopoverStory {
    name: string;
    args: PickerPopoverStoryArgs;
}

const NAMES = [
    'Nordlys Biler',
    'Østerlund Ejendomme',
    'Havnegade Revision',
    'Vestkyst Logistik',
    'Bjerregaard & Søn',
    'Kaffekompagniet',
    'Lindholm Maskinfabrik',
    'Strandvejens Fysioterapi',
    'Fyrtårn Consulting',
    'Ærø Fiskeindustri',
];

const BADGES = ['Active', 'Onboarding', 'Test', 'Demo', 'Cancelled'];

function initialsOf(name: string): string {
    const words = name.split(/\s+/);
    return words.length === 1 ? name.slice(0, 2).toUpperCase() : `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

/** Deterministic rows: the first ten have real-looking names, the rest are numbered. */
export function pickerStoryRows(count: number, options: { badges?: boolean; secondary?: boolean } = {}): PickerStoryRow[] {
    return Array.from({ length: count }, (_, index) => {
        const name = NAMES[index] ?? `Company ${index + 1}`;
        return {
            id: index + 1,
            name,
            initials: initialsOf(name),
            ...(options.secondary && { secondary: `${100 + index} contacts` }),
            ...(options.badges && { badge: BADGES[index % BADGES.length] }),
        };
    });
}

const base = { open: true, trigger: 'Choose company', loading: false, error: null };

export const pickerPopoverStories: PickerPopoverStory[] = [
    { name: 'FiveRows', args: { ...base, rows: pickerStoryRows(5), total: 5 } },
    { name: 'FiftySixRows', args: { ...base, rows: pickerStoryRows(56), total: 56 } },
    { name: 'WithSecondLineAndBadge', args: { ...base, rows: pickerStoryRows(5, { badges: true, secondary: true }), total: 5 } },
    { name: 'SelectedRow', args: { ...base, rows: pickerStoryRows(5, { badges: true }), total: 5, selectedId: 3 } },
    {
        name: 'VeryLongName',
        args: {
            ...base,
            rows: [
                ...pickerStoryRows(2),
                {
                    id: 3,
                    name: 'Østerlund Ejendomme og Forvaltning af Erhvervsejendomme Danmark ApS',
                    secondary: 'A very long second line that cannot fit on one line in a narrow list',
                    initials: 'ØD',
                    badge: 'Onboarding',
                },
            ],
            total: 3,
            selectedId: 3,
        },
    },
    { name: 'FirstLoad', args: { ...base, rows: [], total: 0, loading: true } },
    { name: 'Searching', args: { ...base, rows: pickerStoryRows(5), total: 5, loading: true, initialSearch: 'nor' } },
    { name: 'NoMatch', args: { ...base, rows: [], total: 0, initialSearch: 'zzz' } },
    { name: 'Failed', args: { ...base, rows: [], total: 0, error: 'Request failed' } },
    { name: 'MoreThanShown', args: { ...base, rows: pickerStoryRows(50), total: 639 } },
];
