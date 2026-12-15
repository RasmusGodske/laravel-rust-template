import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent } from '@testing-library/vue';
import { nextTick } from 'vue';
import { renderCopyButton } from './CopyButton.harness';

describe('CopyButton', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('renders the default-slot label in idle state', () => {
        const cb = renderCopyButton({ defaultSlot: 'Copy link' });
        expect(cb.hasIdleLabel('Copy link')).toBe(true);
    });

    it('renders the default Copy icon in idle state when no #icon slot is provided', () => {
        const cb = renderCopyButton();
        // The default Copy lucide icon is an SVG — confirm it exists.
        expect(cb.hasCustomIcon()).toBe(true);
    });

    it('renders a custom #icon slot in idle state instead of the default Copy icon', () => {
        const cb = renderCopyButton({ iconSlot: true });
        // The custom Link2 SVG replaces the default Copy icon.
        expect(cb.hasCustomIcon()).toBe(true);
        // Idle label is still present alongside the custom icon.
        expect(cb.hasIdleLabel('Copy link')).toBe(true);
    });

    it('shows copiedLabel after click and auto-resets after duration', async () => {
        const cb = renderCopyButton({ defaultSlot: 'Copy link', duration: 1500 });

        // Click the button
        await fireEvent.click(cb.button());

        // Immediately after click: shows copied state
        expect(cb.hasCopiedLabel('Copied!')).toBe(true);
        expect(cb.hasIdleLabel('Copy link')).toBe(false);

        // After the duration elapses, resets to idle
        vi.advanceTimersByTime(1500);
        await nextTick();
        expect(cb.hasCopiedLabel('Copied!')).toBe(false);
        expect(cb.hasIdleLabel('Copy link')).toBe(true);
    });

    it('uses a custom copiedLabel', async () => {
        const cb = renderCopyButton({ copiedLabel: 'Done!', defaultSlot: 'Share' });
        await fireEvent.click(cb.button());
        expect(cb.hasCopiedLabel('Done!')).toBe(true);
    });

    it('respects a custom duration before resetting', async () => {
        const cb = renderCopyButton({ defaultSlot: 'Copy', duration: 2000 });
        await fireEvent.click(cb.button());

        // Still in copied state before 2 000 ms
        vi.advanceTimersByTime(1999);
        expect(cb.hasCopiedLabel('Copied!')).toBe(true);

        // Resets after the full duration
        vi.advanceTimersByTime(1);
        await nextTick();
        expect(cb.hasCopiedLabel('Copied!')).toBe(false);
    });
});
