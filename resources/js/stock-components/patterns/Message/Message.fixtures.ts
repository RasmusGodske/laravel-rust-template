/**
 * Message's fixtures: single messages, a run from one sender and an assistant's message, as plain data, which the
 * page's artboards and the tests render. The bubble, the avatar and the marker inside a message are composed, so the
 * data names what goes in them (`bubbleVariant`, `avatarInitials`, `markerContent`).
 */
import type { BubbleVariant } from '@/stock-components/primitives/Bubble';
import type { MessageAlign } from './message.styles';

export interface MessageStoryArgs {
    align: MessageAlign;
    senderName: string;
    timestamp: string;
    bubbleVariant: BubbleVariant;
    bubbleContent: string;
    avatarInitials: string;
    footerText?: string;
    showHeader: boolean;
    showFooter: boolean;
}

interface MessageStory {
    name: string;
    args: MessageStoryArgs;
}

/**
 * Start / End / WithoutHeaderFooter — covers align flip and header/footer
 * presence-by-composition (see `message.md`'s "empty renders nothing").
 */
export const messageStories: MessageStory[] = [
    {
        name: 'Start',
        args: {
            align: 'start',
            senderName: 'Jane Doe',
            timestamp: '2:30 PM',
            bubbleVariant: 'secondary',
            bubbleContent: 'The numbers in the June report look off.',
            avatarInitials: 'JD',
            showHeader: true,
            showFooter: false,
        },
    },
    {
        name: 'End',
        args: {
            align: 'end',
            senderName: 'You',
            timestamp: '2:31 PM',
            bubbleVariant: 'default',
            bubbleContent: "I'll take a look and get back to you today.",
            avatarInitials: 'ME',
            footerText: 'Delivered',
            showHeader: true,
            showFooter: true,
        },
    },
    {
        name: 'WithoutHeaderFooter',
        args: {
            align: 'start',
            senderName: 'Jane Doe',
            timestamp: '2:32 PM',
            bubbleVariant: 'secondary',
            bubbleContent: 'Thanks for the update!',
            avatarInitials: 'JD',
            showHeader: false,
            showFooter: false,
        },
    },
];

/**
 * Grouped — a MessageGroup of 3 consecutive messages from one sender.
 * Composition convention (see MessageGroup.vue): only the LAST message shows
 * MessageAvatar (bottom-anchored beside the final bubble); only the FIRST
 * shows MessageHeader (sender name once, at the top of the run).
 */
interface MessageGroupStoryArgs {
    align: MessageAlign;
    senderName: string;
    avatarInitials: string;
    bubbleVariant: BubbleVariant;
    messages: string[];
}

export const messageGroupStory: MessageGroupStoryArgs = {
    align: 'start',
    senderName: 'Jane Doe',
    avatarInitials: 'JD',
    bubbleVariant: 'secondary',
    messages: ['Hey, got a second?', "It's about the Nordics project.", 'The numbers in the June report look off.'],
};

interface MessageAiMarkerStoryArgs {
    senderName: string;
    avatarInitials: string;
    markerContent: string;
    bubbleContent: string;
}

export const messageAiMarkerStory: MessageAiMarkerStoryArgs = {
    senderName: 'Assistant',
    avatarInitials: 'AI',
    markerContent: 'Thinking…',
    bubbleContent: 'I can draft that summary for you — want me to?',
};
