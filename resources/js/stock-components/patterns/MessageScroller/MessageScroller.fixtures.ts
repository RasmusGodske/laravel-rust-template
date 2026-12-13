/**
 * MessageScroller's fixtures: one short conversation and the settled positions the scroller opens at (pinned to the
 * newest message, at the top, on the last turn), as plain data, which the page's artboards and the tests render. Each
 * state is reached by the scroller's own settling on mount, never by a simulated scroll, so it is the same every time.
 */

interface ScrollerTurn {
    id: string;
    /** Marks the first message of a turn — the engine's re-anchor target. */
    scrollAnchor: boolean;
    align: 'start' | 'end';
    senderName: string;
    bubbleContent: string;
}

export interface MessageScrollerStoryArgs {
    autoScroll: boolean;
    defaultScrollPosition: 'start' | 'end' | 'last-anchor';
    scrollPreviousItemPeek: number;
    conversation: ScrollerTurn[];
    viewportHeightPx: number;
}

/**
 * A conversation long enough to overflow the 360px viewport in every state, so there is really something to scroll,
 * but kept close to that height (about 1.3 times). Items far outside the viewport keep a 10rem placeholder height
 * until the browser paints them (`content-visibility: auto`), and when that happens depends on timing; keeping every
 * item near the viewport keeps the placeholder out of every state, so each settles the same way every time.
 */
const scrollerConversation: ScrollerTurn[] = [
    { id: 'm1', scrollAnchor: true, align: 'start', senderName: 'Jane Doe', bubbleContent: 'Hey, got a second to look at the June report?' },
    { id: 'm2', scrollAnchor: true, align: 'end', senderName: 'You', bubbleContent: "Sure, what's up?" },
    {
        id: 'm3',
        scrollAnchor: true,
        align: 'start',
        senderName: 'Jane Doe',
        bubbleContent: 'The total for the Nordics project looks about 200 short.',
    },
    { id: 'm4', scrollAnchor: true, align: 'end', senderName: 'You', bubbleContent: "I'll check the numbers and get back to you." },
];

const viewportHeightPx = 360;

interface MessageScrollerStory {
    name: string;
    args: MessageScrollerStoryArgs;
}

/**
 * The settled states: pinned to the newest message (AutoScrollOn), at the top with more below (ReaderScrolledUp), on
 * the last turn with room above for older history (PrependPreserve), and the same with no peek of the previous turn
 * (AnchoredTurns).
 */
export const messageScrollerStories: MessageScrollerStory[] = [
    {
        name: 'AutoScrollOn',
        args: {
            autoScroll: true,
            defaultScrollPosition: 'end',
            scrollPreviousItemPeek: 64,
            conversation: scrollerConversation,
            viewportHeightPx,
        },
    },
    {
        name: 'ReaderScrolledUp',
        args: {
            autoScroll: false,
            defaultScrollPosition: 'start',
            scrollPreviousItemPeek: 64,
            conversation: scrollerConversation,
            viewportHeightPx,
        },
    },
    {
        name: 'PrependPreserve',
        args: {
            autoScroll: false,
            defaultScrollPosition: 'last-anchor',
            scrollPreviousItemPeek: 64,
            conversation: scrollerConversation,
            viewportHeightPx,
        },
    },
    {
        name: 'AnchoredTurns',
        args: {
            autoScroll: false,
            defaultScrollPosition: 'last-anchor',
            scrollPreviousItemPeek: 0,
            conversation: scrollerConversation,
            viewportHeightPx,
        },
    },
];
