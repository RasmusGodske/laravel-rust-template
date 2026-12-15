import { fireEvent, render, screen, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, nextTick } from 'vue';
import type { CopyableCodeSize } from './CopyableCode.vue';
import { CopyableCode } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the CopyableCode pattern — the component-test analogue of a
 * Pest page object. Tests query by role and accessible name, never by class
 * strings.
 *
 * The component is mounted inside a parent element that records clicks and key
 * presses reaching it, standing in for a clickable DataTable row.
 *
 * The feedback tooltip teleports to document.body, so it is queried through
 * `screen`; everything else is scoped to the render's own container.
 */
interface CopyableCodeHarness extends RenderResult {
    /** The copy button, found by its accessible name ("Copy {value}"). */
    button(): HTMLButtonElement;
    /** Click the value and wait for the clipboard write and re-render to finish. */
    click(): Promise<void>;
    /** Let pending promises and the re-render finish (e.g. after advancing fake timers). */
    settle(): Promise<void>;
    /** Press a key on the value. */
    press(key: string): Promise<void>;
    /** The visible text of the value. */
    visibleText(): string;
    /** The feedback tooltip text, once it has opened. */
    findTooltip(): Promise<string>;
    /** Whether no feedback tooltip is open. */
    isTooltipClosed(): boolean;
    /** The text currently announced by the polite live region. */
    announcement(): string;
    /** The text the user currently has selected in the document. */
    selectedText(): string;
    /** Events emitted by the component, in order. */
    events(): Record<string, unknown[][]>;
    /** Clicks that reached the parent element. */
    parentClicks(): number;
    /** Key presses that reached the parent element. */
    parentKeydowns(): string[];
}

interface CopyableCodeOptions {
    value?: string;
    label?: string;
    size?: CopyableCodeSize;
    copiedLabel?: string;
    feedbackMs?: number;
}

// The copy awaits the clipboard promise before updating state; a few microtask
// turns plus a tick let both finish. Works under fake timers, unlike setTimeout.
async function settle(): Promise<void> {
    for (let turn = 0; turn < 3; turn += 1) await Promise.resolve();
    await nextTick();
}

export function renderCopyableCode(options: CopyableCodeOptions = {}): CopyableCodeHarness {
    const { value = 'deal_amount', ...rest } = options;
    const props = { value, ...rest };
    const emittedEvents: Record<string, unknown[][]> = { copied: [], error: [] };
    let parentClicks = 0;
    const parentKeydowns: string[] = [];

    const utils = render(
        defineComponent({
            setup: () => () =>
                h(
                    'div',
                    {
                        onClick: () => {
                            parentClicks += 1;
                        },
                        onKeydown: (event: KeyboardEvent) => {
                            parentKeydowns.push(event.key);
                        },
                    },
                    [
                        h(CopyableCode, {
                            componentEnvironment: createComponentEnvironment(),
                            ...props,
                            onCopied: (copied: string) => emittedEvents.copied.push([copied]),
                            onError: (error: unknown) => emittedEvents.error.push([error]),
                        }),
                    ],
                ),
        }),
    );

    const scope = () => within(utils.container as HTMLElement);
    const button = () => scope().getByRole('button', { name: `Copy ${value}` }) as HTMLButtonElement;

    return {
        ...utils,
        button,
        click: async () => {
            await fireEvent.click(button());
            await settle();
        },
        settle,
        press: async (key: string) => {
            await fireEvent.keyDown(button(), { key });
        },
        visibleText: () => button().textContent?.trim() ?? '',
        // The tooltip stays visually hidden until floating-ui positions it, which
        // never happens without layout under happy-dom, so hidden nodes count.
        findTooltip: async () => (await screen.findByRole('tooltip', { hidden: true })).textContent?.trim() ?? '',
        // The SDK's tooltip is in the page from the start, hidden: it is closed unless it is marked open.
        isTooltipClosed: () => document.body.querySelector('[data-slot="tooltip-content"][data-open]') === null,
        announcement: () => (utils.container.querySelector('[aria-live="polite"]')?.textContent ?? '').trim(),
        selectedText: () => window.getSelection()?.toString() ?? '',
        events: () => emittedEvents,
        parentClicks: () => parentClicks,
        parentKeydowns: () => parentKeydowns,
    };
}
