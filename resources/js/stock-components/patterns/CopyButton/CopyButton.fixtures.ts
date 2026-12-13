/**
 * CopyButton's fixtures: the values it copies with their labels and looks, as plain data, which the page's artboards
 * and the tests render. `label` is the button's text (its default slot).
 */
import type { ButtonVariants } from '@/stock-components/primitives/Button';

export interface CopyButtonStoryArgs {
    value: string;
    label: string;
    copiedLabel?: string;
    variant?: ButtonVariants['variant'];
    size?: ButtonVariants['size'];
}

interface CopyButtonStory {
    name: string;
    args: CopyButtonStoryArgs;
}

/**
 * CopyButton axes: the Button `variant` (outline default, ghost) and `size`
 * (sm default) it delegates to, plus the idle label. All renders show the idle
 * Copy-icon state.
 */
export const copyButtonStories: CopyButtonStory[] = [
    { name: 'Default', args: { value: 'https://app.example.com/d/42', label: 'Copy link' } },
    { name: 'Ghost', args: { value: 'INV-2026-0042', label: 'Copy ID', variant: 'ghost' } },
    { name: 'DefaultSize', args: { value: 'token-abc', label: 'Copy token', size: 'default' } },
];
