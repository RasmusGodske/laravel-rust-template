import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { FormField } from '@/stock-components/patterns/FormField';
import { Textarea } from './index';

/**
 * Test harness for the Textarea primitive (page-object analogue) — TextInput's
 * multi-line twin. Queries role-first (`textbox`).
 */
interface TextareaHarness extends RenderResult {
    control(): HTMLTextAreaElement;
    value(): string;
    type(text: string): Promise<void>;
    isInvalid(): boolean;
    isRequired(): boolean;
    describedBy(): string | null;
    id(): string;
}

function textareaApi(utils: RenderResult): TextareaHarness {
    // Scope to this render's own container so a test can mount several instances
    // without getByRole matching across all of them.
    const control = () => within(utils.container as HTMLElement).getByRole('textbox') as HTMLTextAreaElement;

    return {
        ...utils,
        control,
        value: () => control().value,
        type: (text: string) => fireEvent.update(control(), text),
        isInvalid: () => control().getAttribute('aria-invalid') === 'true',
        isRequired: () => control().getAttribute('aria-required') === 'true',
        describedBy: () => control().getAttribute('aria-describedby'),
        id: () => control().id,
    };
}

/** Standalone Textarea (no FormField). */
export function renderTextarea(props: Record<string, unknown> = {}): TextareaHarness {
    return textareaApi(render(Textarea, { props: props }));
}

/** Textarea wired inside a FormField, to assert the injected contract. */
export function renderTextareaInField(fieldProps: Record<string, unknown> = {}): TextareaHarness {
    return textareaApi(
        render(FormField, {
            props: { label: 'Notes', ...fieldProps },
            slots: { default: () => h(Textarea) },
        }),
    );
}
