/**
 * MultiSelectFilter's fixtures: its states (empty, ticked, grouped, searchable, disabled, open) and sample option sets,
 * as plain data, which the page's artboards and the tests render. `open` opens the popover; FilterBar's demo reuses
 * the option sets.
 */
import type { FilterOption } from './MultiSelectFilter.vue';

export interface MultiSelectFilterStoryArgs {
    label: string;
    testid: string;
    options: FilterOption[];
    modelValue?: (string | number)[];
    search?: 'local' | 'remote';
    placeholder?: string;
    disabled?: boolean;
    loading?: boolean;
    totalMatching?: number;
    contentClass?: string;
    /** When true the popover is open. */
    open?: boolean;
}

export const statusOptions: FilterOption[] = [
    { value: 'current', label: 'Current', count: 128 },
    { value: 'awaiting', label: 'Awaiting approval', count: 34 },
    { value: 'approved', label: 'Approved', count: 512 },
    { value: 'rejected', label: 'Rejected', count: 7 },
];

export const teamOptions: FilterOption[] = [
    { value: 1, label: 'Enterprise', count: 42, group: 'West region' },
    { value: 2, label: 'Mid-Market', count: 31, group: 'West region' },
    { value: 3, label: 'SMB', count: 58, group: 'East region' },
    { value: 4, label: 'Partnerships', count: 12, group: 'East region' },
];

export const peopleOptions: FilterOption[] = [
    { value: 10, label: 'Sarah Connor', count: 24, avatarUrl: null },
    { value: 11, label: 'John Doe', count: 18, avatarUrl: null },
    { value: 12, label: 'Mia Wong', count: 12, avatarUrl: null },
    { value: 13, label: 'Diego Santos', count: 9, avatarUrl: null },
    { value: 14, label: 'Aisha Khan', count: 6, avatarUrl: null },
];

interface MultiSelectFilterStory {
    name: string;
    args: MultiSelectFilterStoryArgs;
}

export const multiSelectFilterStories: MultiSelectFilterStory[] = [
    { name: 'Basic', args: { label: 'Status', testid: 'status', options: statusOptions } },
    { name: 'Searchable', args: { label: 'Team', testid: 'team', options: teamOptions, search: 'local', contentClass: 'w-72' } },
    { name: 'Grouped', args: { label: 'Team', testid: 'team', options: teamOptions } },
    { name: 'Preselected', args: { label: 'Status', testid: 'status', options: statusOptions, modelValue: ['current', 'awaiting'] } },
    { name: 'Disabled', args: { label: 'Status', testid: 'status', options: statusOptions, disabled: true } },
    { name: 'Open', args: { label: 'Status', testid: 'status', options: statusOptions, modelValue: ['current', 'awaiting'], open: true } },
];
