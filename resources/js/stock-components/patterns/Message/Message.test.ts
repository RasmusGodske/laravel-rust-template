import { describe, expect, it } from 'vitest';
import { renderMessage, renderMessageGroup } from './Message.harness';

describe('Message', () => {
    it('renders bubble content', () => {
        const m = renderMessage('Hello there');
        expect(m.content().textContent).toContain('Hello there');
    });

    it('defaults to start align', () => {
        const m = renderMessage('Default');
        expect(m.align()).toBe('start');
    });

    it('reflects align via data-align', () => {
        const start = renderMessage('Start', { align: 'start' });
        expect(start.align()).toBe('start');

        const end = renderMessage('End', { align: 'end' });
        expect(end.align()).toBe('end');
    });

    it('renders MessageAvatar only when composed — no reserved space when omitted', () => {
        const withAvatar = renderMessage('Text', { withAvatar: true });
        expect(withAvatar.avatar()).toBeTruthy();

        const withoutAvatar = renderMessage('Text');
        expect(withoutAvatar.avatar()).toBeNull();
    });

    it('renders MessageHeader only when composed', () => {
        const withHeader = renderMessage('Text', { headerText: 'Jane Doe · 2:30 PM' });
        expect(withHeader.header()?.textContent).toBe('Jane Doe · 2:30 PM');

        const withoutHeader = renderMessage('Text');
        expect(withoutHeader.header()).toBeNull();
    });

    it('renders MessageFooter only when composed', () => {
        const withFooter = renderMessage('Text', { footerText: 'Delivered' });
        expect(withFooter.footer()?.textContent).toBe('Delivered');

        const withoutFooter = renderMessage('Text');
        expect(withoutFooter.footer()).toBeNull();
    });

    it('accepts an additional class via prop', () => {
        const m = renderMessage('Custom', { class: 'mb-4' });
        expect(m.message()).toBeTruthy();
    });
});

describe('MessageGroup', () => {
    it('groups consecutive messages from one sender', () => {
        const g = renderMessageGroup(['First', 'Second', 'Third']);
        expect(g.group()).toBeTruthy();
        expect(g.messageCount()).toBe(3);
        expect(g.container.textContent).toContain('First');
        expect(g.container.textContent).toContain('Second');
        expect(g.container.textContent).toContain('Third');
    });
});
