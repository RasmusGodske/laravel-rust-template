/**
 * ChatMessage's fixtures: one message per sender, a run from one sender, and reactions, as plain data, which the
 * page's artboards and the tests render. `content` is the message's text (its default slot). The custom reaction key
 * is resolved to a glyph by whoever renders it.
 */
import type { ChatMessageReaction, ChatMessageSender } from './ChatMessage.vue';

export interface ChatMessageStoryArgs {
    sender: ChatMessageSender;
    senderName: string;
    timestamp: string;
    content: string;
    avatarInitials: string;
}

interface ChatMessageStory {
    name: string;
    args: ChatMessageStoryArgs;
}

/** One message per sender, which covers every look a sender maps to. */
export const chatMessageStories: ChatMessageStory[] = [
    {
        name: 'Me',
        args: {
            sender: 'me',
            senderName: 'You',
            timestamp: '2:31 PM',
            content: "I'll take a look and get back to you today.",
            avatarInitials: 'ME',
        },
    },
    {
        name: 'Them',
        args: {
            sender: 'them',
            senderName: 'Jane Doe',
            timestamp: '2:30 PM',
            content: 'The numbers in the June report look off.',
            avatarInitials: 'JD',
        },
    },
    {
        name: 'AI',
        args: {
            sender: 'ai',
            senderName: 'Assistant',
            timestamp: '2:32 PM',
            content: 'I can draft that summary for you — want me to?',
            avatarInitials: 'AI',
        },
    },
    {
        name: 'System',
        args: {
            sender: 'system',
            senderName: '',
            timestamp: '',
            content: 'Alex joined the conversation',
            avatarInitials: '',
        },
    },
];

/** Grouped — two consecutive messages from one sender, tightened via :grouped. */
export const chatMessageGroupedMessages: string[] = ['Hey, got a second?', "It's about the Nordics launch."];

/** A custom reaction key and its label, for a resolver that draws it as a glyph. */
export const FIXTURE_CUSTOM_EMOJI_KEY = 'custom:party-star';
export const FIXTURE_CUSTOM_EMOJI_LABEL = 'Party Star';

/** Reactions: unicode emoji (drawn as text by default) and the custom key (drawn by a provided resolver). */
export const chatMessageReactions: ChatMessageReaction[] = [
    { emoji: '👍', count: 2, reactedByMe: false },
    { emoji: '🎉', count: 1, reactedByMe: true },
    { emoji: FIXTURE_CUSTOM_EMOJI_KEY, count: 1, reactedByMe: false },
];
