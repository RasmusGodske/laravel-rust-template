/**
 * CopyableCode's fixtures: the machine values it shows (a key, a shortened ID, a long path) in its two sizes, as plain
 * data, which the page's artboards and the tests render.
 */
import type { CopyableCodeSize } from './CopyableCode.vue';

export interface CopyableCodeStoryArgs {
    value: string;
    label?: string;
    size?: CopyableCodeSize;
}

interface CopyableCodeStory {
    name: string;
    args: CopyableCodeStoryArgs;
}

/** Size axis (md default, sm for table cells), then a label and a long value. */
export const copyableCodeStories: CopyableCodeStory[] = [
    { name: 'Default', args: { value: 'deal_amount' } },
    { name: 'Small', args: { value: 'deal_amount', size: 'sm' } },
    { name: 'WithLabel', args: { value: '4f9c2b1e-7d3a-4e8b-9c0d-1a2b3c4d5e6f', label: '4f9c2b1e…' } },
    { name: 'LongValue', args: { value: 'properties.hs_analytics_first_touch_converting_campaign' } },
];
