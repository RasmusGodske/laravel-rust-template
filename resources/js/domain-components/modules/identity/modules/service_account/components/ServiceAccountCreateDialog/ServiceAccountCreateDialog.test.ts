import { render, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { defineComponent, h, ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { ServiceAccountCreateDialog } from '.';

/** The dialog with a button that opens it, as a page has. */
function renderDialog(props: Record<string, unknown> = {}) {
    const viewport = document.createElement('div');
    document.body.appendChild(viewport);
    const submitted: string[] = [];
    const Page = defineComponent({
        setup() {
            const open = ref(false);
            return () => [
                h('button', { onClick: () => (open.value = true) }, 'Open'),
                h(ServiceAccountCreateDialog, {
                    modelValue: open.value,
                    'onUpdate:modelValue': (value: boolean) => (open.value = value),
                    componentEnvironment: desktopEnvironment({ viewport }),
                    onSubmit: (name: string) => submitted.push(name),
                    ...props,
                }),
            ];
        },
    });
    return { ...render(Page), submitted };
}

describe('ServiceAccountCreateDialog', () => {
    it('sends the name, and starts empty each time it opens: what was typed and abandoned is gone', async () => {
        const { submitted } = renderDialog();
        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        let dialog = await screen.findByRole('dialog');
        await userEvent.type(within(dialog).getByLabelText(/^Name/), 'Abandoned');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        dialog = await screen.findByRole('dialog');
        const name = within(dialog).getByLabelText(/^Name/) as HTMLInputElement;
        expect(name.value).toBe('');
        await userEvent.type(name, 'Nightly import');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Create service account' }));
        expect(submitted).toEqual(['Nightly import']);
    });

    it('shows what the server refused at the field, and the dialog stays open', async () => {
        renderDialog({ errors: { name: 'The name is already taken.' } });
        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('The name is already taken.')).toBeTruthy();
    });
});
