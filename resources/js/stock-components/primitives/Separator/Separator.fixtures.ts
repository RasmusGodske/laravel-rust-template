/**
 * Separator's fixtures: its two orientations as plain data, which the page's artboards and the tests render.
 */
import type { SeparatorOrientation } from './Separator.vue';

export interface SeparatorStoryArgs {
    orientation?: SeparatorOrientation;
}

interface SeparatorStory {
    name: string;
    args: SeparatorStoryArgs;
}

export const separatorStories: SeparatorStory[] = [
    { name: 'Horizontal', args: { orientation: 'horizontal' } },
    { name: 'Vertical', args: { orientation: 'vertical' } },
];
