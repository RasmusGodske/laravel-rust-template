import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { FormPanel } from './index';
import { formPanelDemo } from './FormPanel.fixtures';

/** Test harness for FormPanel: it finds the button by its name and the fields by their labels, never by class. */
interface FormPanelHarness extends RenderResult {
    submitButton(): HTMLButtonElement;
    hasSubmitButton(): boolean;
    field(label: string): HTMLElement | null;
    hasText(text: string): boolean;
}

export function renderFormPanel(options: { processing?: boolean; after?: string; submitLabel?: string; submittable?: boolean } = {}): FormPanelHarness {
    const { processing = false, after, submitLabel = formPanelDemo.submitLabel, submittable = true } = options;
    const utils = render(FormPanel, {
        props: { submitLabel, processing, submittable },
        slots: {
            default: () =>
                formPanelDemo.fields.map((field) =>
                    h('label', { key: field.id }, [field.label, h('input', { type: 'text', name: field.id })]),
                ),
            ...(after !== undefined && { after: () => after }),
        },
    });
    const scope = () => within(utils.container as HTMLElement);
    return {
        ...utils,
        submitButton: () => scope().getByRole('button', { name: submitLabel }) as HTMLButtonElement,
        hasSubmitButton: () => scope().queryByRole('button', { name: submitLabel }) !== null,
        field: (label: string) => scope().queryByLabelText(label) as HTMLElement | null,
        hasText: (text: string) => scope().queryByText(text) !== null,
    };
}
