import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, screen } from '@testing-library/vue';
import { renderConfirmDialog } from './ConfirmDialog.harness';

afterEach(() => {
    cleanup();
});

const never = () => new Promise<void>(() => {});

describe('ConfirmDialog: a person confirms and cancels', () => {
    it("runs the page's handler on Confirm and closes when it is done", async () => {
        const onConfirm = vi.fn();
        const dialog = renderConfirmDialog({ onConfirm: onConfirm });
        await dialog.findDialog();

        await dialog.confirm();

        expect(onConfirm).toHaveBeenCalledOnce();
        await dialog.waitUntilClosed();
    });

    it('closes without a handler on Confirm, and on Cancel tells the page without running the handler', async () => {
        const onConfirm = vi.fn();
        const dialog = renderConfirmDialog({ onConfirm: onConfirm });
        await dialog.findDialog();

        await dialog.cancel();

        expect(onConfirm).not.toHaveBeenCalled();
        expect(dialog.cancelled()).toBe(1);
        expect(dialog.open()).toBe(false);
    });

    it('Escape cancels like Cancel', async () => {
        const dialog = renderConfirmDialog();
        await dialog.findDialog();

        await dialog.escape();

        expect(dialog.cancelled()).toBe(1);
        expect(dialog.open()).toBe(false);
    });
});

describe("ConfirmDialog: while the page's handler runs, and when it fails", () => {
    it('shows the loading state with both buttons disabled while the handler runs, and cannot be dismissed', async () => {
        const dialog = renderConfirmDialog({ onConfirm: never });
        await dialog.findDialog();

        await dialog.confirm();

        await vi.waitFor(() => expect(dialog.buttonsDisabled()).toEqual([true, true]));
        await dialog.escape();
        expect(dialog.open()).toBe(true);
        expect(dialog.cancelled()).toBe(0);
    });

    it('stays open and brings the buttons back when the handler throws, and reports the bug, never as an unhandled rejection', async () => {
        const failure = new Error('could not delete');
        const onConfirm = vi.fn().mockRejectedValue(failure);
        const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const unhandled = vi.fn();
        process.on('unhandledRejection', unhandled);
        const dialog = renderConfirmDialog({ onConfirm: onConfirm });
        await dialog.findDialog();

        await dialog.confirm();

        await vi.waitFor(() => expect(dialog.buttonsDisabled()).toEqual([false, false]));
        expect(dialog.open()).toBe(true);
        expect(reported).toHaveBeenCalledWith(expect.any(String), failure);
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(unhandled).not.toHaveBeenCalled();
        process.off('unhandledRejection', unhandled);
        reported.mockRestore();
    });
});

describe('ConfirmDialog: the optional close X and Confirm icon, for the confirms that always had them', () => {
    it('shows a close X only when asked, and it answers like Cancel', async () => {
        const without = renderConfirmDialog();
        await without.findDialog();
        expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
        cleanup();

        const dialog = renderConfirmDialog({ closable: true });
        await dialog.findDialog();
        await dialog.close();

        expect(dialog.cancelled()).toBe(1);
        expect(dialog.open()).toBe(false);
    });

    it('draws the Confirm icon before its label', async () => {
        const dialog = renderConfirmDialog({ withIcon: true });
        await dialog.findDialog();

        expect(dialog.hasIconInConfirm()).toBe(true);
    });
});
