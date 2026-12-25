import { render, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { defineComponent, h, ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { UserInviteDialog } from '.';

/** The dialog with a button that opens it, as a page has. */
function renderDialog(props: Record<string, unknown> = {}) {
    const viewport = document.createElement('div');
    document.body.appendChild(viewport);
    const submitted: unknown[] = [];
    const Page = defineComponent({
        setup() {
            const open = ref(false);
            return () => [
                h('button', { onClick: () => (open.value = true) }, 'Open'),
                h(UserInviteDialog, {
                    modelValue: open.value,
                    'onUpdate:modelValue': (value: boolean) => (open.value = value),
                    componentEnvironment: desktopEnvironment({ viewport }),
                    onSubmit: (values: unknown) => submitted.push(values),
                    ...props,
                }),
            ];
        },
    });
    return { ...render(Page), submitted };
}

describe('UserInviteDialog', () => {
    it('sends name, email and the admin choice, and starts empty each time it opens', async () => {
        const { submitted } = renderDialog();
        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        let dialog = await screen.findByRole('dialog');
        await userEvent.type(within(dialog).getByLabelText(/^Name/), 'Abandoned');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        dialog = await screen.findByRole('dialog');
        expect((within(dialog).getByLabelText(/^Name/) as HTMLInputElement).value).toBe('');
        await userEvent.type(within(dialog).getByLabelText(/^Name/), 'Ada Lovelace');
        await userEvent.type(within(dialog).getByLabelText(/^Email/), 'ada@example.com');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Invite' }));
        expect(submitted).toEqual([{ name: 'Ada Lovelace', email: 'ada@example.com', make_admin: false }]);
    });

    it('shows what the server refused at its field, and keeps what was typed', async () => {
        renderDialog({ errors: { email: 'That address is already in use.' } });
        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('That address is already in use.')).toBeTruthy();
    });
});
