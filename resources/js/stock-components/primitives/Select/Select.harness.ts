import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { FormField } from '@/stock-components/patterns/FormField';
import { Select } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the Select primitive (page-object analogue).
 *
 * Scope note: Select wraps reka-ui, whose dropdown is teleported and positioned
 * with layout APIs happy-dom doesn't provide — so opening the menu and picking
 * an option is a **browser-test** concern. What IS isolated and worth asserting
 * here is the trigger's FormField wiring (id / aria-invalid / aria-required /
 * aria-describedby) and the placeholder, all readable on the closed trigger.
 */
const OPTIONS = [
    { value: 'active', label: 'Active' },
    { value: 'paused', label: 'Paused' },
];

interface SelectHarness extends RenderResult {
    trigger(): HTMLElement;
    triggerText(): string;
    isInvalid(): boolean;
    isRequired(): boolean;
    describedBy(): string | null;
    id(): string;
}

function selectApi(utils: RenderResult): SelectHarness {
    // reka-ui's SelectTrigger exposes role="combobox"; scope to this render.
    const trigger = () => within(utils.container as HTMLElement).getByRole('combobox') as HTMLElement;

    return {
        ...utils,
        trigger,
        triggerText: () => trigger().textContent?.trim() ?? '',
        isInvalid: () => trigger().getAttribute('aria-invalid') === 'true',
        isRequired: () => trigger().getAttribute('aria-required') === 'true',
        describedBy: () => trigger().getAttribute('aria-describedby'),
        id: () => trigger().id,
    };
}

/** Standalone Select (no FormField). Supplies a default options list. */
export function renderSelect(props: Record<string, unknown> = {}): SelectHarness {
    return selectApi(render(Select, { props: { componentEnvironment: createComponentEnvironment(), options: OPTIONS, ...props } }));
}

/** Select wired inside a FormField, to assert the injected contract on the trigger. */
export function renderSelectInField(fieldProps: Record<string, unknown> = {}): SelectHarness {
    return selectApi(
        render(FormField, {
            props: { label: 'Status', ...fieldProps },
            slots: { default: () => h(Select, { componentEnvironment: createComponentEnvironment(), options: OPTIONS }) },
        }),
    );
}
