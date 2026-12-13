/**
 * Sparkline's fixtures: the series it draws (rising, falling, volatile, flat, a single value) in each intent, as plain
 * data, which the page's artboards and the tests render.
 */
import type { SparklineIntent } from './Sparkline.vue';

export interface SparklineStoryArgs {
    values: number[];
    intent?: SparklineIntent;
    height?: number;
}

interface SparklineStory {
    name: string;
    args: SparklineStoryArgs;
}

const RISING = [12, 14, 13, 18, 22, 21, 27, 31, 36];

export const sparklineStories: SparklineStory[] = [
    { name: 'Rising', args: { values: RISING } },
    { name: 'Falling', args: { values: [...RISING].reverse(), intent: 'destructive' } },
    { name: 'Volatile', args: { values: [42, 38, 61, 30, 55, 20, 48, 66, 35] } },
    { name: 'Flat', args: { values: [5, 5, 5, 5, 5], intent: 'neutral' } },
    { name: 'AllZero', args: { values: [0, 0, 0, 0, 0], intent: 'neutral' } },
    { name: 'SingleValue', args: { values: [42] } },
    { name: 'Success', args: { values: RISING, intent: 'success' } },
    { name: 'Warning', args: { values: [30, 28, 31, 25, 27, 22], intent: 'warning' } },
    { name: 'Info', args: { values: RISING, intent: 'info' } },
    { name: 'Tall', args: { values: RISING, height: 56 } },
];
