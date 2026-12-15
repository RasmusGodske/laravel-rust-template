import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { FormField } from '@/stock-components/patterns/FormField';
import { Switch } from './index';

/**
 * Test harness for the Switch primitive (page-object analogue). The control is a
 * `<button role="switch">`, so "checked" is read from aria-checked, not a native
 * `.checked` property.
 */
interface SwitchHarness extends RenderResult {
    control(): HTMLButtonElement;
    isOn(): boolean;
    toggle(): Promise<void>;
    isInvalid(): boolean;
    isRequired(): boolean;
    describedBy(): string | null;
    id(): string;
}

function switchApi(utils: RenderResult): SwitchHarness {
    // Scope to this render's own container so a test can mount several instances
    // without getByRole matching across all of them.
    const control = () => within(utils.container as HTMLElement).getByRole('switch') as HTMLButtonElement;

    return {
        ...utils,
        control,
        isOn: () => control().getAttribute('aria-checked') === 'true',
        toggle: () => fireEvent.click(control()),
        isInvalid: () => control().getAttribute('aria-invalid') === 'true',
        isRequired: () => control().getAttribute('aria-required') === 'true',
        describedBy: () => control().getAttribute('aria-describedby'),
        id: () => control().id,
    };
}

/** Standalone Switch (no FormField). */
export function renderSwitch(props: Record<string, unknown> = {}): SwitchHarness {
    return switchApi(render(Switch, { props: props }));
}

/** Switch wired inside a FormField, to assert the injected contract. */
export function renderSwitchInField(fieldProps: Record<string, unknown> = {}): SwitchHarness {
    return switchApi(
        render(FormField, {
            props: { label: 'Enable notifications', ...fieldProps },
            slots: { default: () => h(Switch) },
        }),
    );
}
