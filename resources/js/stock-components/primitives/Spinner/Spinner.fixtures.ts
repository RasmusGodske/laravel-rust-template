/**
 * Spinner's fixtures: its three sizes and its defaults, as plain data, which the page's artboards and the tests render.
 */
import type { SpinnerSize } from './Spinner.vue';

export interface SpinnerStoryArgs {
    size?: SpinnerSize;
    label?: string;
}

interface SpinnerStory {
    name: string;
    args: SpinnerStoryArgs;
}

/**
 * Three sizes, plus a defaults-applied case (md size, "Loading" label).
 */
export const spinnerStories: SpinnerStory[] = [
    // Sizes
    { name: 'Small', args: { size: 'sm' } },
    { name: 'Medium', args: { size: 'md' } },
    { name: 'Large', args: { size: 'lg' } },

    // Defaults applied — no props passed (md + "Loading" label).
    { name: 'Default', args: {} },
];
