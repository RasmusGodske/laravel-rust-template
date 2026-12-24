import { describe, expect, it } from 'vitest';
import { screen, fireEvent } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import { render } from '@testing-library/vue';
import { Popover } from './index';
import { renderAnchoredPopover, renderPopover, renderPopoverWithModel } from './Popover.harness';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

describe('Popover', () => {
    it('renders nothing when closed', () => {
        expect(renderPopover(false).isClosed()).toBe(true);
    });

    it('opens on trigger click', async () => {
        const harness = renderPopover(false, {}, 'Hello from popover');

        fireEvent.click(harness.getTrigger());

        const content = await harness.findContent();
        expect(content).toBeTruthy();
        expect(screen.getByText('Hello from popover')).toBeTruthy();
    });

    it('closes on Escape key', async () => {
        const harness = renderPopover(true, {}, 'Escape me');

        await harness.findContent();

        fireEvent.keyDown(document, { key: 'Escape' });

        // Give reka time to close
        await new Promise(r => setTimeout(r, 50));

        expect(harness.isClosed()).toBe(true);
    });

    it('v-model:open round-trips open state', async () => {
        const harness = renderPopoverWithModel('Model content');

        expect(harness.openState.value).toBe(false);

        fireEvent.click(harness.getTrigger());

        await harness.findContent();

        expect(harness.openState.value).toBe(true);
    });

    it('renders slot content inside the panel', async () => {
        const harness = renderPopover(false, {}, 'Slot content works');

        fireEvent.click(harness.getTrigger());

        await harness.findContent();

        expect(screen.getByText('Slot content works')).toBeTruthy();
    });

    it('opens without a trigger when placed against an #anchor element', async () => {
        const harness = renderAnchoredPopover();

        await harness.findContent();

        expect(screen.getByText('Anchored content')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /popover/i })).toBeNull();
    });

    it('closes on a pointer-down outside the panel by default', async () => {
        const harness = renderAnchoredPopover();
        await harness.findContent();
        // reka attaches its outside-pointer listener on a timer after the panel mounts.
        await new Promise(r => setTimeout(r, 20));

        fireEvent.pointerDown(harness.getOutsideButton());
        await new Promise(r => setTimeout(r, 50));

        expect(harness.isOpenState()).toBe(false);
    });

    it('stays open on a pointer-down outside the panel when closeOnInteractOutside is false', async () => {
        const harness = renderAnchoredPopover({ closeOnInteractOutside: false });
        await harness.findContent();
        // reka attaches its outside-pointer listener on a timer after the panel mounts.
        await new Promise(r => setTimeout(r, 20));

        fireEvent.pointerDown(harness.getOutsideButton());
        await new Promise(r => setTimeout(r, 50));

        expect(harness.isOpenState()).toBe(true);
    });

    it('still closes on Escape when closeOnInteractOutside is false', async () => {
        const harness = renderAnchoredPopover({ closeOnInteractOutside: false });
        await harness.findContent();

        fireEvent.keyDown(document, { key: 'Escape' });
        await new Promise(r => setTimeout(r, 50));

        expect(harness.isOpenState()).toBe(false);
    });

    it('draws its panel in the environment’s viewport, not in the row or the bar the popover stands in', async () => {
        const stands = document.createElement('div');
        document.body.appendChild(stands);
        render(
            defineComponent({
                setup: () => () =>
                    h(
                        Popover,
                        { componentEnvironment: createComponentEnvironment(), open: true },
                        {
                            trigger: () => h('button', { type: 'button' }, 'Open'),
                            default: () => h('p', { 'data-testid': 'panel-text' }, 'Options'),
                        },
                    ),
            }),
            { container: stands.appendChild(document.createElement('div')) },
        );
        const text = await screen.findByTestId('panel-text');
        expect(stands.contains(text)).toBe(false);
        expect(text.closest('[data-slot="popover-content"]')?.parentElement).toBe(document.body);
        stands.remove();
    });

    describe('focus when the panel is already open as the popover mounts', () => {
        const mountOpen = (extra: Record<string, unknown> = {}) =>
            render(
                defineComponent({
                    setup: () => () =>
                        h(
                            Popover,
                            { componentEnvironment: createComponentEnvironment(), open: true, ...extra },
                            {
                                trigger: () => h('button', { type: 'button', 'data-testid': 'opener' }, 'Open'),
                                default: () => [
                                    h('p', 'Intro'),
                                    h('button', { type: 'button', 'data-testid': 'first' }, 'First'),
                                    h('button', { type: 'button', 'data-testid': 'second' }, 'Second'),
                                ],
                            },
                        ),
                }),
            );

        it('moves focus to the first usable control in the panel', async () => {
            mountOpen();
            await screen.findByTestId('first');
            await new Promise(resolve => setTimeout(resolve, 500));

            expect(document.activeElement).toBe(screen.getByTestId('first'));
        });

        it('moves focus to the control the initialFocus selector names', async () => {
            mountOpen({ initialFocus: '[data-testid="second"]' });
            await screen.findByTestId('second');
            await new Promise(resolve => setTimeout(resolve, 500));

            expect(document.activeElement).toBe(screen.getByTestId('second'));
        });
    });
});
