import { render } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { PickerOption } from './index';

/**
 * Test harness for the PickerOption primitive (page-object analogue). The option is a visual row:
 * the listbox semantics belong to PickerPopover, so the harness reads what a user sees — the name
 * as text, the bold part, the second line and the tick.
 */
interface PickerOptionHarness extends RenderResult {
    /** The name line's text, whatever is bold. */
    nameText(): string;
    /** The parts of the name drawn bold, in order. */
    boldParts(): string[];
    secondLine(): string | null;
    hasTick(): boolean;
}

interface PickerOptionOptions {
    name: string;
    secondary?: string;
    query?: string;
    selected?: boolean;
    active?: boolean;
    leading?: string;
    trailing?: string;
}

export function renderPickerOption(options: PickerOptionOptions): PickerOptionHarness {
    const { leading, trailing, ...props } = options;

    const utils = render(PickerOption, {
        props,
        slots: {
            ...(leading !== undefined && { leading: () => h('span', { 'data-testid': 'leading' }, leading) }),
            ...(trailing !== undefined && { trailing: () => h('span', { 'data-testid': 'trailing' }, trailing) }),
        },
    });

    const root = () => utils.container.firstElementChild as HTMLElement;
    const nameLine = () => root().querySelector('.flex-1 > div') as HTMLElement;

    return {
        ...utils,
        nameText: () => nameLine().textContent ?? '',
        boldParts: () => Array.from(nameLine().querySelectorAll('strong')).map(bold => bold.textContent ?? ''),
        secondLine: () => root().querySelector('.flex-1 > div:nth-child(2)')?.textContent ?? null,
        hasTick: () => root().querySelector('svg') !== null,
    };
}
