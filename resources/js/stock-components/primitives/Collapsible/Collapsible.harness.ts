import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, nextTick, ref } from 'vue';
import { Collapsible } from './index';

/**
 * Test harness for the Collapsible primitive (page-object analogue).
 *
 * Collapsible wraps the UI SDK's Collapsible, which unmounts the panel when
 * closed.
 *
 * The SDK sets `data-open` on the root and `aria-expanded` on the trigger button.
 *
 * The harness mounts a reactive wrapper to exercise v-model:open two-way binding.
 */

interface CollapsibleHarness extends RenderResult {
    /** The current open state from the reactive wrapper (reflects v-model). */
    isOpen(): boolean;
    /** Click the trigger button by its accessible name. */
    clickTrigger(name?: string): Promise<void>;
    /** Whether the trigger button has aria-expanded="true". */
    triggerExpanded(name?: string): boolean;
    /** The trigger button's `aria-controls` attribute. */
    triggerControls(name?: string): string | null;
    /** The content panel's `id` — should match `triggerControls()`. */
    bodyId(): string | null;
    /** Whether the given text is present in the DOM (unmount assertion). */
    contentMounted(text: string): boolean;
    /** Open the collapsible externally (v-model external control). */
    setOpen(value: boolean): Promise<void>;
}

interface RenderCollapsibleOptions {
    title?: string;
    initialOpen?: boolean;
    useTriggerSlot?: boolean;
}

/**
 * Renders a Collapsible with a reactive wrapper holding v-model:open state.
 * Default title is "Section title", default content is "collapsible-content".
 */
export function renderCollapsible(options: RenderCollapsibleOptions = {}): CollapsibleHarness {
    const { title = 'Section title', initialOpen = false, useTriggerSlot = false } = options;

    const openState = ref(initialOpen);

    const wrapper = defineComponent({
        setup() {
            return { openState, title, useTriggerSlot };
        },
        template: useTriggerSlot
            ? `
                <Collapsible v-model:open="openState">
                    <template #trigger>
                        <span>Custom trigger</span>
                    </template>
                    collapsible-content
                </Collapsible>
            `
            : `
                <Collapsible v-model:open="openState" :title="title">
                    collapsible-content
                </Collapsible>
            `,
        components: { Collapsible },
    });

    const utils = render(wrapper);
    const view = within(utils.container as HTMLElement);

    return {
        ...utils,
        isOpen: () => openState.value,
        clickTrigger: async (name?: string) => {
            const btn = view.getByRole('button', {
                name: name ? new RegExp(name) : undefined,
            });
            await fireEvent.click(btn);
        },
        triggerExpanded: (name?: string) => {
            const btn = view.getByRole('button', {
                name: name ? new RegExp(name) : undefined,
            });
            return btn.getAttribute('aria-expanded') === 'true';
        },
        triggerControls: (name?: string) => {
            const btn = view.getByRole('button', {
                name: name ? new RegExp(name) : undefined,
            });
            return btn.getAttribute('aria-controls');
        },
        bodyId: () => utils.container.querySelector('[data-slot="collapsible-panel"]')?.getAttribute('id') ?? null,
        contentMounted: (text: string) => utils.container.textContent?.includes(text) ?? false,
        setOpen: async (value: boolean) => {
            openState.value = value;
            // Two ticks: first for Vue to propagate the ref change to the child
            // prop, second for reka-ui's useVModel to update its internal state.
            await nextTick();
            await nextTick();
        },
    };
}

/**
 * Renders a Collapsible with an inline `#trigger` slot override.
 */
export function renderCollapsibleWithTriggerSlot(): CollapsibleHarness {
    return renderCollapsible({ useTriggerSlot: true });
}
