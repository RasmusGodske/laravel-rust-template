import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, nextTick, ref } from 'vue';
import type { CardPadding } from './card.styles';
import { Card } from './index';

/**
 * Test harness for the Card primitive — the component-test analogue of a
 * Pest page object. Tests query by role/text, never by class strings.
 *
 * Card renders as a `<section>` (role="region" when aria-label is provided).
 * `region` scopes to this render's container; text queries use the built-in
 * (document-scoped) helpers — fine here since each test renders one Card.
 */
interface CardHarness extends RenderResult {
    region(): HTMLElement;
    slotText(): string;
}

interface CardOptions {
    padding?: CardPadding;
    ariaLabel?: string;
    title?: string;
    slot?: string;
    headerSlot?: string;
    headerActionsSlot?: string;
}

function cardApi(utils: RenderResult, label: string): CardHarness {
    const region = () => within(utils.container as HTMLElement).getByRole('region', { name: label }) as HTMLElement;

    return {
        ...utils,
        region,
        slotText: () => region().textContent ?? '',
    };
}

/** Render a Card with the given props/slots and an aria-label for querying. */
export function renderCard(label: string, options: CardOptions = {}): CardHarness {
    const { padding, title, slot = 'Card content', headerSlot, headerActionsSlot } = options;
    const slots: Record<string, string> = { default: slot };
    if (headerSlot !== undefined) {
        slots.header = headerSlot;
    }
    if (headerActionsSlot !== undefined) {
        slots['header-actions'] = headerActionsSlot;
    }
    return cardApi(
        render(Card, {
            props: {
                ...(padding !== undefined && { padding }),
                ...(title !== undefined && { title }),
            },
            attrs: {
                'aria-label': label,
            },
            slots,
        }),
        label,
    );
}

/**
 * Test harness for the `collapsible` capability — mounts inside a reactive
 * wrapper so tests can exercise `v-model:open` two-way binding, mirroring
 * `Collapsible.harness.ts`'s pattern.
 */
interface CollapsibleCardHarness extends RenderResult {
    /** The current open state from the reactive wrapper (reflects v-model:open). */
    isOpen(): boolean;
    /** Click the toggle button by its accessible name. */
    clickTrigger(name?: string): Promise<void>;
    /** Whether the toggle button has aria-expanded="true". */
    triggerExpanded(name?: string): boolean;
    /** The toggle button's `aria-controls` attribute. */
    triggerControls(name?: string): string | null;
    /** The header's heading element (asserts the APG accordion heading-wraps-toggle shape). */
    heading(name?: string): HTMLElement;
    /** The body panel's `id` — should match `triggerControls()`. */
    bodyId(): string | null;
    /** The body panel's inline `style` attribute (asserts the reka CSS var bridge). */
    bodyStyle(): string | null;
    /** Total number of `button`-role elements rendered (the decorative chevron is NOT one). */
    buttonCount(): number;
    /** Whether the given text is present in the DOM (unmount assertion). */
    contentMounted(text: string): boolean;
    /** Set the open state externally (v-model:open external control). */
    setOpen(value: boolean): Promise<void>;
}

interface RenderCollapsibleCardOptions {
    title?: string;
    ariaLabel?: string;
    defaultOpen?: boolean;
    /** Seeds `v-model:open` on the wrapper — omit to leave Card uncontrolled. */
    initialOpen?: boolean;
    slot?: string;
}

/**
 * Renders a `collapsible` Card inside a reactive wrapper holding
 * `v-model:open` state, plus optional `title`/`aria-label`/`defaultOpen`.
 */
export function renderCollapsibleCard(options: RenderCollapsibleCardOptions = {}): CollapsibleCardHarness {
    const { title, ariaLabel, defaultOpen, initialOpen, slot = 'Card content' } = options;

    const openState = ref(initialOpen);

    const wrapper = defineComponent({
        setup() {
            return { openState, title, ariaLabel, defaultOpen, slot };
        },
        template: `
            <Card
                collapsible
                v-model:open="openState"
                :title="title"
                :aria-label="ariaLabel"
                :defaultOpen="defaultOpen"
            >{{ slot }}</Card>
        `,
        components: { Card },
    });

    const utils = render(wrapper);
    const view = within(utils.container as HTMLElement);

    const getTrigger = (name?: string) => view.getByRole('button', { name: name ? new RegExp(name) : undefined });

    return {
        ...utils,
        isOpen: () => openState.value === true,
        clickTrigger: async (name?: string) => {
            await fireEvent.click(getTrigger(name));
        },
        triggerExpanded: (name?: string) => getTrigger(name).getAttribute('aria-expanded') === 'true',
        triggerControls: (name?: string) => getTrigger(name).getAttribute('aria-controls'),
        heading: (name?: string) => view.getByRole('heading', { name: name ? new RegExp(name) : undefined }) as HTMLElement,
        bodyId: () => utils.container.querySelector('[id]')?.getAttribute('id') ?? null,
        bodyStyle: () => utils.container.querySelector('[id]')?.getAttribute('style') ?? null,
        buttonCount: () => view.getAllByRole('button').length,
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
