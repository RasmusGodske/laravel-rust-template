import { render, screen } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import { Modal } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the Modal primitive (page-object analogue). Modal wraps
 * reka-ui's Dialog, which TELEPORTS its content to document.body and mounts it a
 * tick after render — so queries go through `screen` (document-scoped) and the
 * open dialog is *awaited* via findByRole, not queried synchronously.
 *
 * Scope: open/closed state, accessible name, and body content are isolated.
 * Focus-trap mechanics are reka-ui's own concern.
 */
interface ModalHarness extends RenderResult {
    /** The open dialog — awaited (reka portals its content a tick after mount). */
    findDialog(): Promise<HTMLElement>;
    /** Synchronous check for the CLOSED case (nothing to wait for). */
    isClosed(): boolean;
}

/**
 * @param initialOpen  initial open state
 * @param extra        extra props (e.g. `{ closeable: false }`)
 * @param body         default-slot body text
 */
export function renderModal(initialOpen = false, extra: Record<string, unknown> = {}, body = 'Are you absolutely sure?'): ModalHarness {
    const state = ref(initialOpen);

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        Modal,
                        {
                            componentEnvironment: createComponentEnvironment(),
                            title: 'Delete item',
                            description: 'This cannot be undone.',
                            modelValue: state.value,
                            'onUpdate:modelValue': (v: boolean) => {
                                state.value = v;
                            },
                            ...extra,
                        },
                        { default: () => body },
                    );
            },
        }),
    );

    return {
        ...utils,
        findDialog: () => screen.findByRole('dialog'),
        isClosed: () => screen.queryByRole('dialog') === null,
    };
}

/**
 * Renders a Modal with the `#header` slot populated instead of the default
 * title/description chrome. The `title` prop provides the sr-only accessible name.
 *
 * @param initialOpen  initial open state
 * @param title        string forwarded as the `title` prop (sr-only accessible name)
 * @param headerContent text rendered in the #header slot
 * @param body         default-slot body text
 */
export function renderModalWithHeader(
    initialOpen = false,
    title = 'Data Object',
    headerContent = 'Rich Header',
    body = 'Body content',
): ModalHarness {
    const state = ref(initialOpen);

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        Modal,
                        {
                            componentEnvironment: createComponentEnvironment(),
                            title,
                            modelValue: state.value,
                            'onUpdate:modelValue': (v: boolean) => {
                                state.value = v;
                            },
                        },
                        {
                            header: () => h('div', { role: 'banner' }, headerContent),
                            default: () => body,
                        },
                    );
            },
        }),
    );

    return {
        ...utils,
        findDialog: () => screen.findByRole('dialog'),
        isClosed: () => screen.queryByRole('dialog') === null,
    };
}
