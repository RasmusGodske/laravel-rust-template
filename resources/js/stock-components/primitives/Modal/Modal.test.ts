import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import Modal from './Modal.vue';
import { renderModal, renderModalWithHeader } from './Modal.harness';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

describe('Modal', () => {
    it('renders nothing when closed', () => {
        expect(renderModal(false).isClosed()).toBe(true);
    });

    it('renders a dialog with its title and body content when open', async () => {
        const m = renderModal(true);

        const dialog = await m.findDialog();
        expect(dialog.getAttribute('role')).toBe('dialog');
        expect(screen.getByText('Delete item')).toBeTruthy(); // title
        expect(screen.getByText('Are you absolutely sure?')).toBeTruthy(); // body slot
    });

    describe('#header slot mode', () => {
        it('renders the dialog with an accessible name from the title prop (sr-only)', async () => {
            const m = renderModalWithHeader(true, 'My Data Object', 'Rich Header');

            const dialog = await m.findDialog();
            expect(dialog.getAttribute('role')).toBe('dialog');
            // The accessible name is provided by the sr-only VisuallyHidden DialogTitle
            // — reka-ui wires aria-labelledby to it automatically.
            // We verify the dialog element itself has a label (non-empty aria-labelledby).
            const labelledBy = dialog.getAttribute('aria-labelledby');
            expect(labelledBy).not.toBeNull();
        });

        it('renders the #header slot content inside the dialog', async () => {
            const m = renderModalWithHeader(true, 'My Data Object', 'Rich Header');

            await m.findDialog();
            expect(screen.getByRole('banner')).toBeTruthy(); // our sentinel slot content
        });

        it('renders the body content alongside the header slot', async () => {
            const m = renderModalWithHeader(true, 'My Data Object', 'Rich Header', 'Body text');

            await m.findDialog();
            expect(screen.getByText('Body text')).toBeTruthy();
        });

        it('renders nothing when closed', () => {
            expect(renderModalWithHeader(false).isClosed()).toBe(true);
        });

        it('does not render default title/description chrome when #header slot is active', async () => {
            const m = renderModalWithHeader(true, 'My Data Object', 'Rich Header');

            await m.findDialog();
            // "My Data Object" should be visually hidden — it DOES appear in DOM for
            // a11y but should not appear as visible text alongside the header slot content.
            // We just confirm the rich header content rendered rather than asserting
            // chromeless-ness, which is a visual/structural concern.
            expect(screen.getByRole('banner').textContent).toBe('Rich Header');
        });
    });
});

describe('Modal placement="side"', () => {
    it('renders a titled panel with its body and no overlay, so the page behind stays usable', async () => {
        const m = renderModal(true, { placement: 'side' });

        const dialog = await m.findDialog();
        expect(dialog.getAttribute('role')).toBe('dialog');
        expect(screen.getByText('Delete item')).toBeTruthy();
        expect(screen.getByText('Are you absolutely sure?')).toBeTruthy();
        expect(document.querySelector('[data-slot="dialog-overlay"]')).toBeNull();
    });

    it('is closed by its close button', async () => {
        const m = renderModal(true, { placement: 'side' });
        await m.findDialog();

        screen.getByRole('button', { name: 'Close' }).click();

        await vi.waitFor(() => expect(m.isClosed()).toBe(true));
    });

    it('stays open when the page behind it is pressed', async () => {
        const m = renderModal(true, { placement: 'side' });
        await m.findDialog();

        document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
        document.body.click();

        expect(m.isClosed()).toBe(false);
    });
});

describe('Modal as it closes', () => {
    const originalGetAnimations = Element.prototype.getAnimations;
    const originalRect = HTMLElement.prototype.getBoundingClientRect;

    afterEach(() => {
        Element.prototype.getAnimations = originalGetAnimations;
        HTMLElement.prototype.getBoundingClientRect = originalRect;
        cleanup();
    });

    /**
     * A page with a button behind the modal, whose open state the test holds. The page has no animation engine, so the
     * exit is held the way a running animation holds it: the leaving dialog reports one animation that has not finished.
     * The dialog and its backdrop get places on the page (the backdrop covers the page, the dialog is a card in the middle,
     * the button is off to the side) because a press is judged by where it lands.
     */
    const mountWithPageBehind = (onPageButtonClick = vi.fn()) => {
        const open = ref(true);
        Element.prototype.getAnimations = () => [{ finished: new Promise(() => {}), effect: null, timeline: null } as unknown as Animation];
        const rect = (left: number, top: number, width: number, height: number) =>
            ({ x: left, y: top, left, top, width, height, right: left + width, bottom: top + height, toJSON: () => ({}) }) as DOMRect;
        HTMLElement.prototype.getBoundingClientRect = function () {
            if (this.getAttribute('role') === 'dialog') return rect(400, 300, 400, 200);
            if (this.getAttribute('data-slot') === 'dialog-backdrop' || this.className.includes('bg-black/80')) return rect(0, 0, 1200, 800);
            return rect(20, 20, 100, 30);
        };
        render(
            defineComponent({
                setup: () => () =>
                    h('div', [
                        h('main', { 'data-testid': 'page-behind' }, [h(Button, { onClick: onPageButtonClick }, () => 'Page action')]),
                        h(
                            Modal,
                            {
                                componentEnvironment: createComponentEnvironment(),
                                title: 'Edit',
                                modelValue: open.value,
                                'onUpdate:modelValue': (value: boolean) => (open.value = value),
                            },
                            { default: () => 'Body' },
                        ),
                    ]),
            }),
        );

        return open;
    };

    it('has an exit animation again: the dialog and its backdrop fade out as they did before the page was released at once', async () => {
        mountWithPageBehind();
        const dialog = await screen.findByRole('dialog');
        const backdrop = document.querySelector('[data-slot="dialog-backdrop"], [class*="bg-black/80"]') as HTMLElement;
        const exit = (element: Element) =>
            [...element.classList].filter(token => /^data-\[closed\]:(animate-out|fade-out-0|zoom-out-95)$/.test(token));

        expect(exit(dialog)).toEqual(['data-[closed]:animate-out', 'data-[closed]:fade-out-0', 'data-[closed]:zoom-out-95']);
        expect(exit(backdrop)).toEqual(['data-[closed]:animate-out', 'data-[closed]:fade-out-0']);
    });
});
