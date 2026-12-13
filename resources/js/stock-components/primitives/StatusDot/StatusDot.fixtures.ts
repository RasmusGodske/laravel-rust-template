/**
 * StatusDot's fixtures: a dot in each intent and in each size, as plain data, which the page's artboards and the tests
 * render. The pulse is an animation, not a state of the data, so it has no fixture.
 */
import type { StatusDotIntent, StatusDotSize } from './StatusDot.vue';

export interface StatusDotStoryArgs {
    intent?: StatusDotIntent;
    size?: StatusDotSize;
}

interface StatusDotStory {
    name: string;
    args: StatusDotStoryArgs;
}

/**
 * The intent axis (6 values) at the default `sm` size, plus the `md` size and
 * the defaults-applied case.
 */
export const statusDotStories: StatusDotStory[] = [
    // Intent — one per value, default (sm) size.
    { name: 'Neutral', args: { intent: 'neutral' } },
    { name: 'Success', args: { intent: 'success' } },
    { name: 'Warning', args: { intent: 'warning' } },
    { name: 'Destructive', args: { intent: 'destructive' } },
    { name: 'Info', args: { intent: 'info' } },
    { name: 'Brand', args: { intent: 'brand' } },

    // Size — the larger md dot.
    { name: 'Medium', args: { intent: 'success', size: 'md' } },

    // Defaults applied — no intent/size passed (neutral + sm).
    { name: 'Default', args: {} },
];
