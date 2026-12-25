import { render, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { defineComponent, h, ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { CarFormDialog } from '.';

const withViewport = () => {
    const viewport = document.createElement('div');
    document.body.appendChild(viewport);
    return desktopEnvironment({ viewport });
};

/** The dialog with a button that opens it, as a page has. */
function renderDialog(props: Record<string, unknown> = {}) {
    const environment = withViewport();
    const submitted: unknown[] = [];
    const Page = defineComponent({
        setup() {
            const open = ref(false);
            return () => [
                h('button', { onClick: () => (open.value = true) }, 'Open'),
                h(CarFormDialog, {
                    modelValue: open.value,
                    'onUpdate:modelValue': (value: boolean) => (open.value = value),
                    mode: 'edit',
                    values: { name: 'Estate', make: 'Volvo', model_year: '1998' },
                    componentEnvironment: environment,
                    onSubmit: (values: unknown) => submitted.push(values),
                    ...props,
                }),
            ];
        },
    });
    return { ...render(Page), submitted };
}

describe('CarFormDialog', () => {
    it('starts with the values it is given each time it opens: what was typed and abandoned is gone', async () => {
        renderDialog();
        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        let dialog = await screen.findByRole('dialog');
        const make = within(dialog).getByLabelText(/Make/) as HTMLInputElement;
        expect(make.value).toBe('Volvo');
        await userEvent.clear(make);
        await userEvent.type(make, 'Saab');
        await userEvent.keyboard('{Escape}');
        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        dialog = await screen.findByRole('dialog');
        expect((within(dialog).getByLabelText(/Make/) as HTMLInputElement).value).toBe('Volvo');
    });

    it('says "Create car" to finish a new car and "Save" to finish a change, and shows each refusal at its field', async () => {
        const { unmount } = renderDialog({ mode: 'create', values: { name: '', make: '', model_year: '' } });
        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        let dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByRole('button', { name: 'Create car' })).toBeTruthy();
        unmount();
        document.body.innerHTML = '';
        renderDialog({ errors: { name: 'The name is taken.' } });
        await userEvent.click(screen.getByRole('button', { name: 'Open' }));
        dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByRole('button', { name: 'Save' })).toBeTruthy();
        expect(within(dialog).getByText('The name is taken.')).toBeTruthy();
    });
});
