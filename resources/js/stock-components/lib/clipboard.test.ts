import { describe, expect, it, vi } from 'vitest';
import { manualCopyHint, writeToClipboard } from './clipboard';

const windowWith = (navigator: object): Window => ({ navigator }) as unknown as Window;

describe('writeToClipboard', () => {
    it('writes the text through the Clipboard API of the window it is given', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);

        await writeToClipboard('item_total', windowWith({ clipboard: { writeText } }));

        expect(writeText).toHaveBeenCalledWith('item_total');
    });

    it('rejects when the Clipboard API is missing', async () => {
        await expect(writeToClipboard('item_total', windowWith({}))).rejects.toThrow('not available');
    });

    it('rejects when there is no window', async () => {
        await expect(writeToClipboard('item_total', null)).rejects.toThrow('not available');
    });

    it('rejects when the browser denies the write', async () => {
        const denied = new Error('denied');

        await expect(writeToClipboard('item_total', windowWith({ clipboard: { writeText: vi.fn().mockRejectedValue(denied) } }))).rejects.toBe(
            denied,
        );
    });
});

describe('manualCopyHint', () => {
    it('names both shortcuts', () => {
        expect(manualCopyHint()).toBe('Press Ctrl+C (⌘C on a Mac) to copy');
    });
});
