import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderCopyableCode } from './CopyableCode.harness';

function stubClipboard(writeText: (text: string) => Promise<void>): void {
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText }, userAgent: 'Macintosh' });
}

describe('CopyableCode', () => {
    beforeEach(() => {
        stubClipboard(vi.fn().mockResolvedValue(undefined));
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
        window.getSelection()?.removeAllRanges();
    });

    describe('rendering', () => {
        it('shows the value and names the button after it', () => {
            const c = renderCopyableCode({ value: 'deal_amount' });
            expect(c.visibleText()).toBe('deal_amount');
            expect(c.button().getAttribute('type')).toBe('button');
        });

        it('shows the label in place of the value but still names the value', () => {
            const c = renderCopyableCode({ value: '4f9c2b1e-7d3a', label: '4f9c…' });
            expect(c.visibleText()).toBe('4f9c…');
            expect(c.button().getAttribute('aria-label')).toBe('Copy 4f9c2b1e-7d3a');
        });

        it('renders both sizes', () => {
            for (const size of ['sm', 'md'] as const) {
                expect(renderCopyableCode({ value: `key_${size}`, size }).visibleText()).toBe(`key_${size}`);
            }
        });

        it('opens no tooltip and announces nothing at rest', () => {
            const c = renderCopyableCode();
            expect(c.isTooltipClosed()).toBe(true);
            expect(c.announcement()).toBe('');
        });
    });

    describe('copying', () => {
        it('writes the value to the clipboard and emits copied', async () => {
            const writeText = vi.fn().mockResolvedValue(undefined);
            stubClipboard(writeText);
            const c = renderCopyableCode({ value: 'deal_amount', label: 'Amount' });

            await c.click();

            expect(writeText).toHaveBeenCalledWith('deal_amount');
            expect(c.events().copied).toEqual([['deal_amount']]);
        });

        it('shows and announces the copied label', async () => {
            const c = renderCopyableCode({ copiedLabel: 'Key copied' });

            await c.click();

            expect(await c.findTooltip()).toContain('Key copied');
            expect(c.announcement()).toBe('Key copied');
        });

        it('clears the feedback after feedbackMs', async () => {
            vi.useFakeTimers();
            const c = renderCopyableCode({ feedbackMs: 1200 });

            await c.click();
            expect(c.announcement()).toBe('Copied');

            vi.advanceTimersByTime(1199);
            await c.settle();
            expect(c.announcement()).toBe('Copied');

            vi.advanceTimersByTime(1);
            await c.settle();
            expect(c.announcement()).toBe('');
        });
    });

    describe('clipboard denied', () => {
        it('selects the text, shows the shortcut hint and emits error', async () => {
            const denied = new Error('denied');
            stubClipboard(vi.fn().mockRejectedValue(denied));
            const c = renderCopyableCode({ value: 'deal_amount' });

            await c.click();

            expect(c.selectedText()).toBe('deal_amount');
            expect(await c.findTooltip()).toContain('Press Ctrl+C (⌘C on a Mac) to copy');
            expect(c.announcement()).toBe('Press Ctrl+C (⌘C on a Mac) to copy');
            expect(c.events().error).toEqual([[denied]]);
            expect(c.events().copied).toEqual([]);
        });
    });

    describe('inside a clickable row', () => {
        it('does not let the click reach the parent', async () => {
            const c = renderCopyableCode();
            await c.click();
            expect(c.parentClicks()).toBe(0);
        });

        it('does not let Enter or Space reach the parent', async () => {
            const c = renderCopyableCode();
            await c.press('Enter');
            await c.press(' ');
            expect(c.parentKeydowns()).toEqual([]);
        });

        it('lets other keys through so focus movement and Escape keep working', async () => {
            const c = renderCopyableCode();
            await c.press('Tab');
            await c.press('Escape');
            expect(c.parentKeydowns()).toEqual(['Tab', 'Escape']);
        });
    });
});
