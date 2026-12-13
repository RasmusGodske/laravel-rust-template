/**
 * Bubble's fixtures: its looks and a run of messages from one sender, as plain data, which the page's artboards and the
 * tests render. `content` is the text in the bubble.
 */
import type { BubbleAlign, BubbleReactionsAlign, BubbleReactionsSide, BubbleVariant } from './bubble.styles';

export interface BubbleStoryArgs {
    variant?: BubbleVariant;
    align?: BubbleAlign;
    content: string;
}

interface BubbleStory {
    name: string;
    args: BubbleStoryArgs;
}

/** The 7 variants, one story each, with a realistic chat message per variant. */
export const bubbleStories: BubbleStory[] = [
    { name: 'Default', args: { variant: 'default', align: 'end', content: "Sounds good — I'll get that sent over today." } },
    { name: 'Secondary', args: { variant: 'secondary', align: 'start', content: 'Thanks for the update!' } },
    { name: 'Muted', args: { variant: 'muted', align: 'start', content: 'The review task moved to Done.' } },
    { name: 'Tinted', args: { variant: 'tinted', align: 'start', content: 'I can draft that summary for you — want me to?' } },
    { name: 'Outline', args: { variant: 'outline', align: 'start', content: 'Reminder: the review is due Friday.' } },
    { name: 'Ghost', args: { variant: 'ghost', align: 'start', content: 'System: conversation started.' } },
    { name: 'Destructive', args: { variant: 'destructive', align: 'end', content: 'Failed to send — tap to retry.' } },
];

/** A BubbleGroup: three consecutive bubbles from the same sender, tighter spacing. */
interface BubbleGroupStoryArgs {
    align: BubbleAlign;
    variant: BubbleVariant;
    messages: string[];
}

export const bubbleGroupStory: BubbleGroupStoryArgs = {
    align: 'start',
    variant: 'secondary',
    messages: ['Hey, got a second?', "It's about the Nordics project.", 'Numbers look off on the June report.'],
};

/** BubbleReactions: the chips are plain text standing in for the reaction chips a chat message renders. */
interface BubbleReactionsStoryArgs {
    side: BubbleReactionsSide;
    align: BubbleReactionsAlign;
    content: string;
    chips: string[];
}

export const bubbleReactionsStory: BubbleReactionsStoryArgs = {
    side: 'bottom',
    align: 'end',
    content: 'Great news — approved!',
    chips: ['👍 2', '🎉 1'],
};
