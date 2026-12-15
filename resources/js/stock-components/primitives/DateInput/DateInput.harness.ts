import { render, screen, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import { DateInput } from './index';
import { FormField } from '@/stock-components/patterns/FormField';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the DateInput primitive (page-object analogue). DateInput is
 * a Popover-based date picker: the trigger is a <button> in the component's own
 * container, and the calendar grid TELEPORTS to document.body via reka Popover.
 *
 * - Trigger queries use `within(utils.container)` — scoped so multiple instances
 *   in one test stay unambiguous.
 * - Calendar queries use `screen` (document-scoped) and are AWAITED via
 *   `findByRole('grid')`, because reka mounts the portal a tick after open.
 * - The component uses defineModel, so both harnesses mount a tiny reactive
 *   wrapper that holds a `ref` and binds v-model — tests assert resulting STATE.
 */

// ─── Standalone harness ────────────────────────────────────────────────────

interface DateInputHarness extends RenderResult {
    /** The popover trigger button (scoped to this render's container). */
    trigger(): HTMLButtonElement;
    /** The current bound model value (`YYYY-MM-DD` string or null). */
    value(): string | null;
    /** aria-invalid === "true" on the trigger (absent when not invalid). */
    isInvalid(): boolean;
    /** aria-required === "true" on the trigger (absent standalone). */
    isRequired(): boolean;
    /** aria-describedby on the trigger, or null when none. */
    describedBy(): string | null;
    /** The trigger's resolved id. */
    id(): string;
    /**
     * Open the calendar popover by clicking the trigger.
     * Await this and then use screen.findByRole('grid') to obtain the grid.
     */
    open(): Promise<void>;
    /** The calendar grid — awaited because reka teleports it a tick after open. */
    findGrid(): Promise<HTMLElement>;
    /** Synchronous check for the CLOSED state (grid absent from body). */
    isClosed(): boolean;
    /** The "Today" button in the popover footer — awaited, teleported with the grid. */
    findTodayButton(): Promise<HTMLButtonElement>;
}

/**
 * Mount a standalone DateInput (no FormField wrapper) inside a v-model wrapper.
 *
 * @param initial  initial model value (`YYYY-MM-DD` or `null`)
 * @param extra    extra props forwarded to DateInput (e.g. `{ invalid: true }`)
 */
export function renderDateInput(initial: string | null = null, extra: Record<string, unknown> = {}): DateInputHarness {
    const state = ref<string | null>(initial);

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(DateInput, {
                        componentEnvironment: createComponentEnvironment(),
                        modelValue: state.value,
                        'onUpdate:modelValue': (v: string | null) => {
                            state.value = v;
                        },
                        ...extra,
                    });
            },
        }),
    );

    const view = within(utils.container as HTMLElement);
    const trigger = () => view.getByRole('button') as HTMLButtonElement;

    return {
        ...utils,
        trigger,
        value: () => state.value,
        isInvalid: () => trigger().getAttribute('aria-invalid') === 'true',
        isRequired: () => trigger().getAttribute('aria-required') === 'true',
        describedBy: () => trigger().getAttribute('aria-describedby'),
        id: () => trigger().id,
        open: async () => {
            trigger().click();
            // Allow reka portal to mount
            await new Promise(r => setTimeout(r, 0));
        },
        findGrid: () => screen.findByRole('grid'),
        isClosed: () => screen.queryByRole('grid') === null,
        findTodayButton: () => screen.findByRole('button', { name: 'Today' }),
    };
}

// ─── FormField harness ──────────────────────────────────────────────────────

interface DateInputInFieldHarness extends RenderResult {
    /** The popover trigger button (scoped to this render's container). */
    trigger(): HTMLButtonElement;
    /** aria-invalid === "true" on the trigger (driven by field error). */
    isInvalid(): boolean;
    /** aria-required === "true" on the trigger (driven by field required). */
    isRequired(): boolean;
    /** aria-describedby on the trigger, or null when none. */
    describedBy(): string | null;
    /** The trigger's resolved id (the id FormField generated/injected). */
    id(): string;
    /**
     * Resolve the trigger via the field's <label for> — proves label↔trigger
     * association without relying on aria-label.
     */
    triggerByLabel(label?: string): HTMLElement;
}

interface FormFieldProps {
    label?: string;
    required?: boolean;
    hint?: string;
    error?: string | string[];
    id?: string;
}

const DEFAULT_FF_LABEL = 'Appointment date';

/**
 * Mount a DateInput inside a FormField to test the provide/inject wiring.
 * The DateInput receives NO explicit props from the harness; all ARIA attributes
 * must flow through the FormField context.
 *
 * @param props  FormField props (label, required, hint, error, id)
 */
export function renderInFormField(props: FormFieldProps = {}): DateInputInFieldHarness {
    const utils = render(FormField, {
        props: { label: DEFAULT_FF_LABEL, ...props },
        slots: { default: () => h(DateInput) },
    });

    const view = within(utils.container as HTMLElement);
    const trigger = () => view.getByRole('button') as HTMLButtonElement;

    return {
        ...utils,
        trigger,
        isInvalid: () => trigger().getAttribute('aria-invalid') === 'true',
        isRequired: () => trigger().getAttribute('aria-required') === 'true',
        describedBy: () => trigger().getAttribute('aria-describedby'),
        id: () => trigger().id,
        triggerByLabel: (label = DEFAULT_FF_LABEL) => view.getByLabelText(label),
    };
}
