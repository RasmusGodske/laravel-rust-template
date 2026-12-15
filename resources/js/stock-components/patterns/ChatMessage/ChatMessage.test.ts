import { fireEvent } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import { renderChatMessage } from './ChatMessage.harness';

describe('ChatMessage', () => {
    it.each([
        ['me', 'default', 'end'],
        ['them', 'secondary', 'start'],
        ['ai', 'tinted', 'start'],
    ] as const)('maps sender="%s" to Bubble variant="%s" and Message align="%s"', (sender, variant, align) => {
        const m = renderChatMessage({ sender });

        expect(m.bubbleVariant()).toBe(variant);
        expect(m.messageAlign()).toBe(align);
    });

    it('renders sender="system" as a Marker separator, not a Bubble', () => {
        const m = renderChatMessage({ sender: 'system', content: 'Alex joined the conversation' });

        expect(m.marker()).toBeTruthy();
        expect(m.marker()?.getAttribute('data-variant')).toBe('separator');
        expect(m.bubble()).toBeNull();
        expect(m.container.textContent).toContain('Alex joined the conversation');
    });

    it('clicking an existing reaction chip emits @react with that emoji key', async () => {
        const m = renderChatMessage({
            sender: 'them',
            reactions: [
                { emoji: '👍', count: 2, reactedByMe: false },
                { emoji: '🎉', count: 1, reactedByMe: true },
            ],
        });

        await fireEvent.click(m.reactionChip('👍'));

        expect(m.emitted().react).toEqual([[{ emoji: '👍' }]]);
    });
});
