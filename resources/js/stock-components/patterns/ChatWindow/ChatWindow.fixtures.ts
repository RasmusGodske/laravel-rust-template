/**
 * ChatWindow's fixtures: its states (a conversation, empty, read-only, loading earlier messages), as plain data, which
 * the page's artboards and the tests render. `heightPx` is the height of the box it is shown in, since the window
 * fills its parent's height. The conversation is short, so every message renders at once.
 */
import type { ChatMessageData } from './ChatWindow.vue';

export interface ChatWindowStoryArgs {
    messages: ChatMessageData[];
    hasMore?: boolean;
    loadingOlder?: boolean;
    composer?: boolean;
    emptyText?: string;
    /** The height of the box it is shown in: ChatWindow itself fills its parent's height. */
    heightPx: number;
}

interface ChatWindowStory {
    name: string;
    args: ChatWindowStoryArgs;
}

const conversation: ChatMessageData[] = [
    { id: 'm1', sender: 'them', senderName: 'Jane Doe', timestamp: '2:30 PM', text: 'Hey, got a second to look at the June report?' },
    { id: 'm2', sender: 'me', senderName: 'You', timestamp: '2:31 PM', text: "Sure, what's up?" },
    { id: 'm3', sender: 'them', senderName: 'Jane Doe', timestamp: '2:32 PM', text: 'The total for the Nordics launch looks about 200 short.' },
    { id: 'm4', sender: 'me', senderName: 'You', timestamp: '2:33 PM', text: "I'll check the settings and get back to you." },
];

const heightPx = 480;

/** The states its props drive; a custom message or composer is a slot, not data, so it has no fixture. */
export const chatWindowStories: ChatWindowStory[] = [
    { name: 'Populated', args: { messages: conversation, heightPx } },
    { name: 'Empty', args: { messages: [], heightPx } },
    { name: 'ReadOnly', args: { messages: conversation, composer: false, heightPx } },
    { name: 'LoadingOlder', args: { messages: conversation, hasMore: true, loadingOlder: true, heightPx } },
];
