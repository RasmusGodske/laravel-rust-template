import { fireEvent } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import { renderChatWindow, renderChatWindowWithScroll } from './ChatWindow.harness';
import type { ChatMessageData } from './index';

const messages: ChatMessageData[] = [
    { id: 'm1', sender: 'them', senderName: 'Jane Doe', timestamp: '2:30 PM', text: 'Numbers look off on the June invoice.' },
    { id: 'm2', sender: 'me', senderName: 'You', timestamp: '2:31 PM', text: "I'll take a look and get back to you today." },
];

describe('ChatWindow', () => {
    it('renders one default ChatMessage per message, in order', () => {
        const w = renderChatWindow({ messages });

        const rows = w.messageRows();
        expect(rows).toHaveLength(2);
        expect(rows[0]?.textContent).toContain('Numbers look off on the June invoice.');
        expect(rows[1]?.textContent).toContain("I'll take a look and get back to you today.");
    });

    it('#message overrides the default ChatMessage rendering', () => {
        const w = renderChatWindow({
            messages,
            slots: { message: (props: { message: ChatMessageData }) => `Custom: ${props.message.text}` },
        });

        expect(w.messageRows()).toHaveLength(0);
        expect(w.container.textContent).toContain('Custom: Numbers look off on the June invoice.');
    });

    it('empty messages renders the #empty state with :emptyText, not the scroller', () => {
        const w = renderChatWindow({ messages: [], emptyText: 'No messages yet' });

        expect(w.getByText('No messages yet')).toBeTruthy();
        expect(w.container.querySelector('[data-slot="message-scroller"]')).toBeNull();
    });

    it('#empty overrides the default empty text', () => {
        const w = renderChatWindow({
            messages: [],
            slots: { empty: () => 'Start the conversation' },
        });

        expect(w.getByText('Start the conversation')).toBeTruthy();
        expect(w.queryByText('No messages yet')).toBeNull();
    });

    describe('composer', () => {
        it('renders a default ChatComposer footer when :composer is unset', () => {
            const w = renderChatWindow({ messages });

            expect(w.composerTextarea()).toBeTruthy();
        });

        it(':composer="false" renders no footer at all, ignoring any #composer slot', () => {
            const w = renderChatWindow({
                messages,
                composer: false,
                slots: { composer: () => 'Custom composer' },
            });

            expect(w.composerTextarea()).toBeNull();
            expect(w.container.querySelector('[data-slot="chat-window-composer"]')).toBeNull();
            expect(w.queryByText('Custom composer')).toBeNull();
        });

        it('#composer replaces the default ChatComposer with custom content', () => {
            const w = renderChatWindow({
                messages,
                slots: { composer: () => 'Custom composer' },
            });

            expect(w.composerTextarea()).toBeNull();
            expect(w.getByText('Custom composer')).toBeTruthy();
        });

        it('sending from the default composer calls @sendAction with the payload', async () => {
            const sent: unknown[] = [];
            const w = renderChatWindow({ messages, onSend: (payload: unknown) => void sent.push(payload) });

            await w.typeAndSend("Let's ship it today.");

            expect(sent).toEqual([{ text: "Let's ship it today." }]);
        });
    });

    describe('@react bubbling', () => {
        it("enriches a row's @react with the message id", async () => {
            const withReactions: ChatMessageData[] = [
                { id: 'm1', sender: 'them', text: 'Great news!', reactions: [{ emoji: '👍', count: 1, reactedByMe: false }] },
            ];
            const w = renderChatWindow({ messages: withReactions });

            // Matched by leading text, not accessible-name computation — same
            // technique as ChatMessage.harness.ts's reactionChip() (the chip's
            // `role="img"` glyph span can shadow simple name-based queries).
            const chip = w.getAllByRole('button').find(button => button.textContent?.startsWith('👍'));
            expect(chip).toBeTruthy();
            await fireEvent.click(chip!);

            expect(w.emitted().react).toEqual([[{ messageId: 'm1', emoji: '👍' }]]);
        });
    });

    describe('@loadMore', () => {
        async function buildOverflowingConversation(w: ReturnType<typeof renderChatWindowWithScroll>): Promise<void> {
            for (let i = 0; i < 6; i += 1) {
                await w.appendMessage({ id: `m${i}`, sender: i % 2 === 0 ? 'them' : 'me', text: `Message ${i}` }, { height: 100 });
            }
        }

        it('reaching the top with hasMore emits @loadMore once', async () => {
            const w = renderChatWindowWithScroll({ hasMore: true, clientHeight: 300 });
            await buildOverflowingConversation(w);

            // Settles pinned to the live edge (autoScroll + defaultScrollPosition="end").
            await w.waitFor(() => expect(w.scrollTop()).toBe(w.rig.maxScrollTop()));

            await w.userScroll(0);

            await w.waitFor(() => expect(w.loadMoreCount()).toBe(1));
        });

        it('reaching the top WITHOUT hasMore does not emit @loadMore', async () => {
            const w = renderChatWindowWithScroll({ hasMore: false, clientHeight: 300 });
            await buildOverflowingConversation(w);

            await w.waitFor(() => expect(w.scrollTop()).toBe(w.rig.maxScrollTop()));

            await w.userScroll(0);
            await new Promise(resolve => setTimeout(resolve, 20));

            expect(w.loadMoreCount()).toBe(0);
        });
    });
});
