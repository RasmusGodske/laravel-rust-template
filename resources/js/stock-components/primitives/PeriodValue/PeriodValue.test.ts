import { describe, expect, it, vi } from 'vitest';
import { renderPeriodValue } from './PeriodValue.harness';

describe('PeriodValue', () => {
    describe('click emit', () => {
        it('emits click when the cell is clicked', async () => {
            const handler = vi.fn();
            const harness = renderPeriodValue({}, {});
            harness.button().addEventListener('click', handler);
            await harness.click();
            expect(handler).toHaveBeenCalledTimes(1);
        });
    });

    describe('selected state', () => {
        it('is not selected by default (no aria-pressed)', () => {
            expect(renderPeriodValue().isSelected()).toBe(false);
        });

        it('renders aria-pressed when selected=true', () => {
            expect(renderPeriodValue({ selected: true }).isSelected()).toBe(true);
        });

        it('removes aria-pressed when selected=false', () => {
            expect(renderPeriodValue({ selected: false }).isSelected()).toBe(false);
        });
    });

    // Per-side rounding (joinStart / joinEnd) is a VISUAL contract, which class-string assertions may not test
    // (the component-testing rule forbids them); nothing pixel-checks it now. Here we only assert the component still
    // renders an interactive button under every join combination.
    describe('per-side rounding via joinStart / joinEnd', () => {
        it.each([
            { joinStart: false, joinEnd: false },
            { joinStart: true, joinEnd: false },
            { joinStart: false, joinEnd: true },
            { joinStart: true, joinEnd: true },
        ])('renders an interactive button for joinStart=$joinStart joinEnd=$joinEnd', props => {
            expect(renderPeriodValue(props).button()).toBeTruthy();
        });
    });

    describe('default slot', () => {
        it('renders the default slot content inside the button', () => {
            const h = renderPeriodValue({}, { default: '8%' });
            expect(h.button().textContent?.trim()).toBe('8%');
        });
    });

    describe('changeKind prop', () => {
        // Visual styling is not asserted here (no class-string assertions).
        // Here we assert the component still renders an accessible button for each changeKind.
        it.each(['unchanged', 'added', 'value-changed', 'removed', 'truncated'] as const)(
            'renders an accessible button for changeKind=%s',
            changeKind => {
                const h = renderPeriodValue({ changeKind }, {});
                expect(h.button()).toBeTruthy();
            },
        );

        it('renders an accessible button when changeKind is omitted (default neutral)', () => {
            const h = renderPeriodValue({}, {});
            expect(h.button()).toBeTruthy();
        });
    });

    describe('tone prop', () => {
        // Fill colours are not asserted here (no class-string assertions).
        it.each(['current', 'scheduled', 'past', 'editing'] as const)('renders an accessible button for tone=%s', tone => {
            const h = renderPeriodValue({ tone }, {});
            expect(h.button()).toBeTruthy();
        });
    });

    describe('tooltip slot', () => {
        it('renders without a tooltip-trigger when the tooltip slot is empty', () => {
            const h = renderPeriodValue();
            // No TooltipTrigger wrapping → the button has no data-slot="tooltip-trigger".
            expect(h.button().getAttribute('data-slot')).toBeNull();
        });

        it('wraps the button in a TooltipTrigger when the tooltip slot is provided', () => {
            const h = renderPeriodValue({}, { tooltip: 'Jan 1 – Mar 31, 2024' });
            // TooltipTrigger sets data-slot="tooltip-trigger" on the button it wraps.
            expect(h.button().getAttribute('data-slot')).toBe('tooltip-trigger');
        });
    });
});
