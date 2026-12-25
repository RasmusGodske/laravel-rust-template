/**
 * Test harness for ConfirmDialog: mounts it in a page that owns `v-model:open` and the `@confirmAction` handler, the way a
 * page's template uses it, and exposes what a person sees and does.
 */
import { expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { defineComponent, h, ref } from 'vue';
import ConfirmDialog from './ConfirmDialog.vue';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

interface MountOptions {
    agent?: 'on' | 'off';
    approval?: string;
    /** The page's handler (`@confirmAction`): runs when Confirm is pressed. */
    onConfirm?: () => unknown;
    /** A close X in the corner. */
    closable?: boolean;
    /** An icon before the Confirm label. */
    withIcon?: boolean;
}

export function renderConfirmDialog(options: MountOptions = {}) {
    const open = ref(true);
    const cancelled = ref(0);
    const Page = defineComponent({
        setup: () => () =>
            h(
                ConfirmDialog,
                {
                    uxDecision: 'action-confirmation.only-itself',
                    closable: options.closable,
                    agent: options.agent ?? 'off',
                    componentEnvironment: createComponentEnvironment(),
                    approval: options.approval,
                    open: open.value,
                    'onUpdate:open': (next: boolean) => (open.value = next),
                    onCancel: () => (cancelled.value += 1),
                    onConfirm: options.onConfirm,
                    title: 'Delete model',
                    description: 'This cannot be undone.',
                    confirmLabel: 'Delete',
                },
                options.withIcon ? { confirmIcon: () => h('svg', { 'data-testid': 'confirm-icon' }) } : undefined,
            ),
    });
    render(Page);

    const user = userEvent.setup();
    const button = (name: string) => screen.getByRole('button', { name });

    return {
        open: () => open.value,
        cancelled: () => cancelled.value,
        findDialog: () => screen.findByRole('alertdialog'),
        isClosed: () => screen.queryByRole('alertdialog') === null,
        async confirm() {
            await user.click(button('Delete'));
        },
        async cancel() {
            await user.click(button('Cancel'));
        },
        async escape() {
            await user.keyboard('{Escape}');
        },
        hasIconInConfirm: () => screen.getByRole('button', { name: 'Delete' }).querySelector('[data-testid="confirm-icon"]') !== null,
        async close() {
            await user.click(screen.getByRole('button', { name: 'Close' }));
        },
        buttonsDisabled: () => [button('Cancel'), button('Delete')].map(element => (element as HTMLButtonElement).disabled),
        async waitUntilClosed() {
            await waitFor(() => expect(open.value).toBe(false));
        },
    };
}
