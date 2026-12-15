import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import PeriodValueVue from './PeriodValue.vue';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the PeriodValue primitive (page-object analogue). Tests talk
 * to this, never to the DOM; queries are role-first (`button`).
 *
 * PeriodValue renders as a `<button>` so it is reliably accessible via
 * `getByRole('button')`. The harness scopes all queries to its own container
 * so multiple instances in one test don't cross-contaminate.
 */

interface PeriodValueProps {
    from?: Date | null;
    to?: Date | null;
    value?: string | number | null;
    joinStart?: boolean;
    joinEnd?: boolean;
    selected?: boolean;
    changeKind?: 'unchanged' | 'added' | 'value-changed' | 'removed' | 'truncated';
    tone?: 'current' | 'scheduled' | 'past' | 'editing';
}

interface PeriodValueHarness extends RenderResult {
    /** The cell's root button element. */
    button(): HTMLButtonElement;
    /** Whether the cell carries the selection affordance (aria-pressed = true). */
    isSelected(): boolean;
    /** Trigger a click on the cell. */
    click(): Promise<void>;
}

function periodValueApi(utils: RenderResult): PeriodValueHarness {
    const button = () => within(utils.container as HTMLElement).getByRole('button') as HTMLButtonElement;

    return {
        ...utils,
        button,
        isSelected: () => button().getAttribute('aria-pressed') === 'true',
        click: () => fireEvent.click(button()),
    };
}

/**
 * Render a PeriodValue with the given props. The default slot text is 'test value'
 * unless overridden; pass `slots` to customise the default slot.
 */
export function renderPeriodValue(props: PeriodValueProps = {}, slots: Record<string, string> = {}): PeriodValueHarness {
    return periodValueApi(
        render(PeriodValueVue, {
            props: { componentEnvironment: createComponentEnvironment(), ...(props as Record<string, unknown>) },
            slots: {
                default: slots.default ?? 'test value',
                ...slots,
            },
        }),
    );
}
