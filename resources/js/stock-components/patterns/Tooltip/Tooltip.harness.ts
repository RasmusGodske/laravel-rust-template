import { render, screen, fireEvent } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { Tooltip } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the Tooltip pattern — the component-test analogue of a
 * Pest page object.
 *
 * reka-ui's TooltipContent teleports to `document.body`, so we query `screen`
 * (document-scoped) and await with `findByRole` for the open state.
 * Only sync `queryByRole` is used to assert the closed state.
 */
interface TooltipHarness extends RenderResult {
    trigger(): HTMLElement;
    isContentVisible(): boolean;
    findContent(): Promise<HTMLElement>;
    hoverTrigger(): Promise<void>;
}

interface TooltipOptions {
    content?: string;
    side?: 'top' | 'right' | 'bottom' | 'left';
    delayDuration?: number;
    triggerLabel?: string;
}

function tooltipApi(utils: RenderResult, triggerLabel: string): TooltipHarness {
    return {
        ...utils,
        trigger: () => screen.getByRole('button', { name: triggerLabel }),
        isContentVisible: () => screen.queryByRole('tooltip') !== null,
        findContent: () => screen.findByRole('tooltip') as Promise<HTMLElement>,
        hoverTrigger: () => fireEvent.mouseEnter(screen.getByRole('button', { name: triggerLabel })),
    };
}

/** Render a Tooltip wrapping a button trigger. */
export function renderTooltip(options: TooltipOptions = {}): TooltipHarness {
    const { content = 'Tooltip text', side, delayDuration = 0, triggerLabel = 'Info' } = options;

    return tooltipApi(
        render(Tooltip, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                content,
                ...(side !== undefined && { side }),
                delayDuration,
            },
            slots: {
                default: () => h('button', { type: 'button' }, triggerLabel),
            },
        }),
        triggerLabel,
    );
}
