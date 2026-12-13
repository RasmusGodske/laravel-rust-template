/**
 * ProgressBar's fixtures: its fill levels, intents and sizes as plain data, which the page's artboards and the tests
 * render.
 */
import type { ProgressBarIntent, ProgressBarSize } from './ProgressBar.vue';

export interface ProgressBarStoryArgs {
    value: number;
    max?: number;
    intent?: ProgressBarIntent;
    size?: ProgressBarSize;
}

interface ProgressBarStory {
    name: string;
    args: ProgressBarStoryArgs;
}

export const progressBarStories: ProgressBarStory[] = [
    // Fill levels at the default brand intent.
    { name: 'Quarter', args: { value: 25 } },
    { name: 'Half', args: { value: 50 } },
    { name: 'ThreeQuarter', args: { value: 75 } },
    { name: 'Full', args: { value: 100 } },

    // Intents.
    { name: 'Success', args: { value: 70, intent: 'success' } },
    { name: 'Warning', args: { value: 50, intent: 'warning' } },
    { name: 'Destructive', args: { value: 90, intent: 'destructive' } },
    { name: 'Info', args: { value: 40, intent: 'info' } },
    { name: 'Neutral', args: { value: 30, intent: 'neutral' } },

    // The smaller track.
    { name: 'Small', args: { value: 60, size: 'sm' } },
];
