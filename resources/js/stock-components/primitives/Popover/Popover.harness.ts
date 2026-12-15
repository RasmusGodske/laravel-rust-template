import { render, screen } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import { Popover } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the Popover primitive (page-object analogue). Popover wraps
 * reka-ui's PopoverRoot, which TELEPORTS its content to document.body — so
 * queries go through `screen` (document-scoped) and the open panel is *awaited*
 * via findByRole, not queried synchronously.
 *
 * Scope: open/closed state, v-model round-trip, slot content, and Escape
 * dismissal are covered. Focus mechanics are reka-ui's own concern.
 */
interface PopoverHarness extends RenderResult {
    /** The trigger button — use to open the popover. */
    getTrigger(): HTMLElement;
    /** The open popover content — awaited (reka portals content a tick after mount). */
    findContent(): Promise<HTMLElement>;
    /** Synchronous check for the CLOSED case (nothing to wait for). */
    isClosed(): boolean;
}

/**
 * Renders a Popover with a visible trigger button and a text body.
 *
 * @param initialOpen   whether the popover starts open (default false)
 * @param extra         extra props forwarded to Popover (e.g. `{ align: 'end' }`)
 * @param body          text rendered in the default (content) slot
 */
export function renderPopover(initialOpen = false, extra: Record<string, unknown> = {}, body = 'Popover content'): PopoverHarness {
    const openState = ref(initialOpen);

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        Popover,
                        {
                            componentEnvironment: createComponentEnvironment(),
                            open: openState.value,
                            'onUpdate:open': (v?: boolean) => {
                                openState.value = v ?? false;
                            },
                            ...extra,
                        },
                        {
                            trigger: () => h('button', { type: 'button' }, 'Open popover'),
                            default: () => body,
                        },
                    );
            },
        }),
    );

    return {
        ...utils,
        getTrigger: () => screen.getByRole('button', { name: 'Open popover' }),
        findContent: () => screen.findByRole('dialog'),
        isClosed: () => screen.queryByRole('dialog') === null,
    };
}

/**
 * Renders a Popover whose open state is held in a reactive ref, so that
 * v-model round-trip tests can assert that the ref updates correctly.
 *
 * Returns the open state ref alongside the standard harness.
 */
export function renderPopoverWithModel(body = 'Popover content'): PopoverHarness & {
    openState: ReturnType<typeof ref<boolean>>;
} {
    const openState = ref(false);

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        Popover,
                        {
                            componentEnvironment: createComponentEnvironment(),
                            open: openState.value,
                            'onUpdate:open': (v?: boolean) => {
                                openState.value = v ?? false;
                            },
                        },
                        {
                            trigger: () => h('button', { type: 'button' }, 'Open popover'),
                            default: () => body,
                        },
                    );
            },
        }),
    );

    return {
        ...utils,
        openState,
        getTrigger: () => screen.getByRole('button', { name: 'Open popover' }),
        findContent: () => screen.findByRole('dialog'),
        isClosed: () => screen.queryByRole('dialog') === null,
    };
}

/**
 * Renders a Popover with NO trigger, opened programmatically and placed against
 * an #anchor element (a plain div) — the shape of a panel opened from a menu
 * item. An outside button sits beside it to click away from the panel.
 *
 * @param extra extra props forwarded to Popover (e.g. `{ closeOnInteractOutside: false }`)
 */
export function renderAnchoredPopover(
    extra: Record<string, unknown> = {},
    body = 'Anchored content',
): Omit<PopoverHarness, 'getTrigger'> & {
    getOutsideButton(): HTMLElement;
    isOpenState(): boolean;
} {
    const openState = ref(true);

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h('div', [
                        h('button', { type: 'button' }, 'Outside'),
                        h(
                            Popover,
                            {
                                componentEnvironment: createComponentEnvironment(),
                                open: openState.value,
                                'onUpdate:open': (v?: boolean) => {
                                    openState.value = v ?? false;
                                },
                                ...extra,
                            },
                            {
                                anchor: () => h('div', { 'data-testid': 'popover-anchor' }),
                                default: () => body,
                            },
                        ),
                    ]);
            },
        }),
    );

    return {
        ...utils,
        getOutsideButton: () => screen.getByRole('button', { name: 'Outside' }),
        isOpenState: () => openState.value,
        findContent: () => screen.findByRole('dialog'),
        isClosed: () => screen.queryByRole('dialog') === null,
    };
}
