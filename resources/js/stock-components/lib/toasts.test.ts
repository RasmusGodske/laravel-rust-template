import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TOAST_MILLISECONDS, useToasts } from './toasts';

describe('useToasts', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        const { toasts, dismiss } = useToasts();
        [...toasts].forEach((toast) => dismiss(toast.id));
        vi.useRealTimers();
    });

    it('puts a toast in the corner and takes it away after a few seconds', () => {
        const { toasts, show } = useToasts();
        show('Saved.');
        expect(toasts.map((toast) => toast.message)).toEqual(['Saved.']);
        vi.advanceTimersByTime(TOAST_MILLISECONDS - 1);
        expect(toasts).toHaveLength(1);
        vi.advanceTimersByTime(1);
        expect(toasts).toHaveLength(0);
    });

    it('takes one away at once when it is dismissed, and keeps the others', () => {
        const { toasts, show, dismiss } = useToasts();
        const first = show('One');
        show('Two');
        dismiss(first);
        expect(toasts.map((toast) => toast.message)).toEqual(['Two']);
    });
});
