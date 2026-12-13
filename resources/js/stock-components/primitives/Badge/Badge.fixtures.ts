/**
 * Badge's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. `label` is
 * the badge's text (its default slot).
 */
import type { BadgeIntent, BadgeVariant } from './Badge.vue';

export interface BadgeStoryArgs {
    intent?: BadgeIntent;
    variant?: BadgeVariant;
    label: string;
}

interface BadgeStory {
    name: string;
    args: BadgeStoryArgs;
}

/**
 * The two axes Badge varies on: intent (6 values) × variant (subtle | solid).
 * We cover every subtle intent (the default, most-used surface) plus the solid
 * pairs that actually differ from their subtle counterpart — neutral has no
 * distinct solid, so it is shown once.
 */
export const badgeStories: BadgeStory[] = [
    // Subtle (default) — one per intent.
    { name: 'NeutralSubtle', args: { intent: 'neutral', variant: 'subtle', label: 'Draft' } },
    { name: 'SuccessSubtle', args: { intent: 'success', variant: 'subtle', label: 'Paid' } },
    { name: 'WarningSubtle', args: { intent: 'warning', variant: 'subtle', label: 'Pending' } },
    { name: 'DestructiveSubtle', args: { intent: 'destructive', variant: 'subtle', label: 'Rejected' } },
    { name: 'InfoSubtle', args: { intent: 'info', variant: 'subtle', label: 'In review' } },
    { name: 'BrandSubtle', args: { intent: 'brand', variant: 'subtle', label: 'Featured' } },

    // Solid — the intents whose solid pair differs from subtle.
    { name: 'SuccessSolid', args: { intent: 'success', variant: 'solid', label: 'Paid' } },
    { name: 'WarningSolid', args: { intent: 'warning', variant: 'solid', label: 'Pending' } },
    { name: 'DestructiveSolid', args: { intent: 'destructive', variant: 'solid', label: 'Rejected' } },
    { name: 'InfoSolid', args: { intent: 'info', variant: 'solid', label: 'In review' } },
    { name: 'BrandSolid', args: { intent: 'brand', variant: 'solid', label: 'Featured' } },

    // Defaults applied — no intent/variant passed (neutral + subtle).
    { name: 'Default', args: { label: 'Badge' } },
];
