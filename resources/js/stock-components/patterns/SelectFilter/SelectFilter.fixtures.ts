/**
 * SelectFilter's fixtures: its states (empty, chosen, grouped, searchable, disabled, open) and sample options, as plain
 * data, which the page's artboards and the tests render. `open` opens the popover.
 */
import type { FilterOption } from '@/stock-components/patterns/MultiSelectFilter';

export interface SelectFilterStoryArgs {
    label: string;
    testid: string;
    options: FilterOption[];
    modelValue?: string | number | null;
    search?: 'local' | 'remote';
    placeholder?: string;
    disabled?: boolean;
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

const teamOptions: FilterOption[] = [
    { value: 1, label: 'Enterprise', count: 42, group: 'West region' },
    { value: 2, label: 'Mid-Market', count: 31, group: 'West region' },
    { value: 3, label: 'SMB', count: 58, group: 'East region' },
    { value: 4, label: 'Partnerships', count: 12, group: 'East region' },
];

interface SelectFilterStory {
    name: string;
    args: SelectFilterStoryArgs;
}

export const selectFilterStories: SelectFilterStory[] = [
    { name: 'Basic', args: { label: 'Status', testid: 'status', options: statusOptions } },
    { name: 'Searchable', args: { label: 'Team', testid: 'team', options: teamOptions, search: 'local', contentClass: 'w-72' } },
    { name: 'Grouped', args: { label: 'Team', testid: 'team', options: teamOptions } },
    { name: 'Preselected', args: { label: 'Status', testid: 'status', options: statusOptions, modelValue: 'approved' } },
    { name: 'Disabled', args: { label: 'Status', testid: 'status', options: statusOptions, disabled: true } },
    { name: 'Open', args: { label: 'Status', testid: 'status', options: statusOptions, modelValue: 'approved', open: true } },
];
