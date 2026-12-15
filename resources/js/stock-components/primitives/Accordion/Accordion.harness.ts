import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from './index';

/**
 * Test harness for the Accordion primitive (page-object analogue).
 *
 * Accordion wraps the UI SDK's Accordion parts. The panel unmounts its
 * children when closed.
 *
 * The SDK sets `data-open` on the AccordionItem element and `aria-expanded`
 * on the AccordionTrigger button.
 *
 * Single mode (default) is closable (collapsible: true implied by our `multiple`
 * mapping), allowing all-collapsed. The harness opens item-1 by default.
 */

interface AccordionHarness extends RenderResult {
    /** Whether the AccordionItem with the given value is open (`data-open`). */
    isOpen(value: string): boolean;
    /** Click an AccordionTrigger by its accessible name. */
    clickTrigger(name: string): Promise<void>;
    /** Whether the trigger button with the given accessible name has aria-expanded="true". */
    triggerExpanded(name: string): boolean;
    /** Whether the given text is present in the DOM (unmount assertion). */
    contentMounted(text: string): boolean;
}

interface RenderAccordionOptions {
    multiple?: boolean;
}

/**
 * Renders three accordion items; item-1 starts open in single mode.
 */
export function renderAccordion(options: RenderAccordionOptions = {}): AccordionHarness {
    const { multiple = false } = options;

    // data-item-value is our test handle: the item is found by the value the test gave it.
    const tree = h(
        Accordion,
        {
            multiple,
            defaultValue: multiple ? ['item-1'] : 'item-1',
        },
        {
            default: () => [
                h(
                    AccordionItem,
                    { value: 'item-1', 'data-item-value': 'item-1' },
                    {
                        default: () => [h(AccordionTrigger, {}, () => 'Section 1'), h(AccordionContent, {}, () => 'item-1-content')],
                    },
                ),
                h(
                    AccordionItem,
                    { value: 'item-2', 'data-item-value': 'item-2' },
                    {
                        default: () => [h(AccordionTrigger, {}, () => 'Section 2'), h(AccordionContent, {}, () => 'item-2-content')],
                    },
                ),
                h(
                    AccordionItem,
                    { value: 'item-3', 'data-item-value': 'item-3' },
                    {
                        default: () => [h(AccordionTrigger, {}, () => 'Section 3'), h(AccordionContent, {}, () => 'item-3-content')],
                    },
                ),
            ],
        },
    );

    const utils = render({ render: () => tree });
    const view = within(utils.container as HTMLElement);

    return {
        ...utils,
        isOpen: (value: string) => {
            // The item is located via our data-item-value handle.
            const itemEl = utils.container.querySelector(`[data-item-value="${value}"]`);
            if (!itemEl) return false;
            return itemEl.hasAttribute('data-open');
        },
        clickTrigger: async (name: string) => {
            const btn = view.getByRole('button', { name: new RegExp(name) });
            await fireEvent.click(btn);
        },
        triggerExpanded: (name: string) => {
            const btn = view.getByRole('button', { name: new RegExp(name) });
            return btn.getAttribute('aria-expanded') === 'true';
        },
        contentMounted: (text: string) => utils.container.textContent?.includes(text) ?? false,
    };
}
