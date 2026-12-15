import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { FilterTrigger } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the FilterTrigger pattern — queries the chip by its derived
 * test ids and accessible text, never by class strings. The popover body is
 * portalled by reka only while open, so tests assert the trigger surface.
 */
interface FilterTriggerHarness extends RenderResult {
    /** How many times `@clearAction` was called. */
    clears(): number;
    trigger(): HTMLElement | null;
    clear(): HTMLElement | null;
}

interface FilterTriggerOptions {
    label?: string;
    ariaLabel?: string;
    summary?: string;
    placeholder?: string;
    active?: boolean;
    disabled?: boolean;
    body?: string;
}

export function renderFilterTrigger(options: FilterTriggerOptions = {}): FilterTriggerHarness {
    const { label = 'Status', ariaLabel, summary, placeholder, active, disabled, body = 'Body' } = options;

    let clears = 0;
    const utils = render(FilterTrigger, {
        props: {
            componentEnvironment: createComponentEnvironment(),
            label,
            ariaLabel,
            summary,
            placeholder,
            active,
            disabled,
            testid: 'filter',
            onClear: () => void clears++,
        },
        slots: { default: () => body },
    });

    const scope = () => within(utils.container as HTMLElement);

    return {
        ...utils,
        clears: () => clears,
        trigger: () => scope().queryByTestId('filter--trigger'),
        clear: () => scope().queryByTestId('filter--clear'),
    };
}
