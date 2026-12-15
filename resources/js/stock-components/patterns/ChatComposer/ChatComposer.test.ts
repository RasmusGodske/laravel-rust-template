import { describe, expect, it } from 'vitest';
import { renderChatComposer } from './ChatComposer.harness';

describe('ChatComposer', () => {
    it('Enter with a non-empty draft calls @sendAction with the payload, then clears the draft', async () => {
        const c = renderChatComposer('Hello world');

        const notPrevented = await c.pressEnter();

        expect(notPrevented).toBe(false); // preventDefault called — our handler owns the keystroke
        expect(c.sentPayloads()).toEqual([{ text: 'Hello world' }]);
        expect(c.draftValue()).toBe('');
    });

    it('Shift+Enter does not send, and lets the browser insert its own newline', async () => {
        const c = renderChatComposer('Hello world');

        const notPrevented = await c.pressEnter({ shiftKey: true });

        expect(notPrevented).toBe(true); // NOT prevented — native newline insertion proceeds
        expect(c.sentPayloads()).toEqual([]);
        expect(c.draftValue()).toBe('Hello world');
    });

    it.each([
        ['whitespace-only draft', '   ', {}],
        ['disabled', 'Hello', { disabled: true }],
        ['sending', 'Hello', { sending: true }],
    ] as const)('%s: Enter does not emit @send', async (_label, initial, extra) => {
        const c = renderChatComposer(initial, extra);

        await c.pressEnter();

        expect(c.sentPayloads()).toEqual([]);
    });

    it('empty draft: the send button is disabled, so a click cannot emit @send', async () => {
        const c = renderChatComposer('');

        expect((c.sendButton() as HTMLButtonElement).disabled).toBe(true);
        await c.clickSend();

        expect(c.sentPayloads()).toEqual([]);
    });

    it('stoppable + sending: the send button becomes a stop button; clicking it emits @stop, not @send', async () => {
        const c = renderChatComposer('Hello world', { sending: true, stoppable: true });

        const button = c.sendButton();
        expect(button.getAttribute('aria-label')).toBe('Stop');

        await c.clickSend();

        expect(c.stopCount()).toBe(1);
        expect(c.sentPayloads()).toEqual([]);
    });
});
