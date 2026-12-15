import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/vue';
import { today, getLocalTimeZone } from '@internationalized/date';
import { renderDateInput, renderInFormField } from './DateInput.harness';

/**
 * Canonical DateInput behavioral contract — no server, no auth, happy-dom.
 *
 * Two test suites:
 *  1. Standalone — props→render, ARIA attributes, v-model round-trip.
 *  2. Inside FormField — provide/inject wiring (id, invalid, required, describedby).
 *
 * Assertions are behavior + ARIA only — never class strings, colors, or DOM paths.
 */

// Expected formatted label for a given YYYY-MM-DD seed value.
// Computed using the SAME call the component uses so the assertion is locale-agnostic.
function expectedLabel(iso: string): string {
    return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

// ─── Standalone ─────────────────────────────────────────────────────────────

describe('DateInput (standalone)', () => {
    describe('props → render', () => {
        it('shows the placeholder text when no value is set', () => {
            const t = renderDateInput(null);
            expect(t.trigger().textContent?.trim()).toContain('Pick a date');
        });

        it('shows a formatted date label when a value is set (locale-agnostic)', () => {
            const seed = '2024-06-15';
            const t = renderDateInput(seed);
            expect(t.trigger().textContent?.trim()).toContain(expectedLabel(seed));
        });

        it('uses a custom placeholder prop when provided', () => {
            const t = renderDateInput(null, { placeholder: 'Select date' });
            expect(t.trigger().textContent?.trim()).toContain('Select date');
        });
    });

    describe('id resolution', () => {
        it('produces a stable non-empty id by default (useId fallback)', () => {
            expect(renderDateInput().id()).not.toBe('');
        });

        it('honors an explicit id prop over the generated fallback', () => {
            expect(renderDateInput(null, { id: 'my-date' }).id()).toBe('my-date');
        });
    });

    describe('invalid', () => {
        it('is not invalid by default — aria-invalid attribute is absent', () => {
            const t = renderDateInput();
            expect(t.isInvalid()).toBe(false);
            expect(t.trigger().getAttribute('aria-invalid')).toBeNull();
        });

        it('sets aria-invalid="true" when invalid prop is true', () => {
            expect(renderDateInput(null, { invalid: true }).isInvalid()).toBe(true);
        });
    });

    describe('standalone aria attributes', () => {
        it('uses the placeholder as aria-label by default', () => {
            const t = renderDateInput();
            expect(t.trigger().getAttribute('aria-label')).toBe('Pick a date');
        });

        it('uses the ariaLabel prop as aria-label when provided', () => {
            const t = renderDateInput(null, { ariaLabel: 'Choose birth date' });
            expect(t.trigger().getAttribute('aria-label')).toBe('Choose birth date');
        });

        it('has no aria-required standalone', () => {
            const t = renderDateInput();
            expect(t.isRequired()).toBe(false);
            expect(t.trigger().getAttribute('aria-required')).toBeNull();
        });

        it('has no aria-describedby standalone', () => {
            expect(renderDateInput().describedBy()).toBeNull();
        });
    });

    describe('disabled', () => {
        it('is not disabled by default', () => {
            expect(renderDateInput().trigger().disabled).toBe(false);
        });

        it('disables the trigger button when disabled prop is true', () => {
            expect(renderDateInput(null, { disabled: true }).trigger().disabled).toBe(true);
        });
    });

    describe('v-model round-trip (interaction)', () => {
        it('opens the calendar on trigger click, selects a day, updates the model, and closes', async () => {
            // Seed March 2024 so the calendar deterministically shows that month.
            const t = renderDateInput('2024-03-10');

            // Open popover
            await t.open();

            // Calendar grid should now be in the document (teleported to body)
            const grid = await t.findGrid();
            expect(grid).toBeTruthy();

            // Find the day cell whose text content is exactly "15" — there is
            // exactly one "15" in a single-month grid, so this is unambiguous.
            const dayCells = grid.querySelectorAll('[role="gridcell"]');
            const day15 = Array.from(dayCells).find(cell => cell.textContent?.trim() === '15');
            expect(day15).toBeTruthy();

            await fireEvent.click(day15!);

            // Allow reka to process the close after the model update
            await new Promise(r => setTimeout(r, 0));

            // Model should now be 2024-03-15
            expect(t.value()).toBe('2024-03-15');

            // Popover should have closed
            expect(t.isClosed()).toBe(true);
        });

        it('keeps the value and closes the popover when the already-selected day is clicked again', async () => {
            const t = renderDateInput('2024-03-10');

            await t.open();
            const grid = await t.findGrid();
            const day10 = Array.from(grid.querySelectorAll('[role="gridcell"]')).find(cell => cell.textContent?.trim() === '10');
            expect(day10).toBeTruthy();

            await fireEvent.click(day10!);
            await new Promise(r => setTimeout(r, 0));

            expect(t.value()).toBe('2024-03-10');
            expect(t.isClosed()).toBe(true);
        });

        it('shows Clear only when clearable and a value is set; clicking it emits null and closes', async () => {
            const t = renderDateInput('2024-03-10', { clearable: true });
            await t.open();
            await t.findGrid();

            const clear = await screen.findByRole('button', { name: 'Clear date' });
            await fireEvent.click(clear);
            await new Promise(r => setTimeout(r, 0));

            expect(t.value()).toBeNull();
            expect(t.isClosed()).toBe(true);
        });

        it('calls @changeAction with the cleared day after the v-model, for what the page does with it', async () => {
            const onChange = vi.fn();
            const t = renderDateInput('2024-03-10', { clearable: true, onChange });
            await t.open();
            await t.findGrid();

            await fireEvent.click(await screen.findByRole('button', { name: 'Clear date' }));

            expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
            expect(t.value()).toBeNull();
        });

        it('does not show Clear when clearable but no value is set', async () => {
            const t = renderDateInput(null, { clearable: true });
            await t.open();
            await t.findGrid();

            expect(screen.queryByRole('button', { name: 'Clear date' })).toBeNull();
        });

        it('does not show Clear when not clearable', async () => {
            const t = renderDateInput('2024-03-10');
            await t.open();
            await t.findGrid();

            expect(screen.queryByRole('button', { name: 'Clear date' })).toBeNull();
        });

        it('sets the model to today and closes the popover when the Today button is clicked', async () => {
            const t = renderDateInput('2024-03-10');

            await t.open();

            const todayButton = await t.findTodayButton();
            await fireEvent.click(todayButton);

            await new Promise(r => setTimeout(r, 0));

            expect(t.value()).toBe('2026-12-03');
            expect(t.isClosed()).toBe(true);
        });

        it('disables the Today button when today falls outside the minDate/maxDate bounds', async () => {
            const farFuture = today(getLocalTimeZone()).add({ years: 1 }).toString();
            const t = renderDateInput('2024-03-10', { minDate: farFuture });

            await t.open();

            const todayButton = await t.findTodayButton();
            expect(todayButton.disabled).toBe(true);
        });
    });
});

// ─── Inside FormField ────────────────────────────────────────────────────────

describe('DateInput inside FormField', () => {
    it('wires its id to the field-generated id so <label for> targets the trigger', () => {
        const f = renderInFormField();
        // triggerByLabel resolves label's `for` to an element; if it is the same
        // node as the trigger, the association holds.
        expect(f.triggerByLabel()).toBe(f.trigger());
        expect(f.id()).not.toBe('');
    });

    it('honors an explicit id prop, wiring that id to both label and trigger', () => {
        const f = renderInFormField({ id: 'custom-date' });
        expect(f.id()).toBe('custom-date');
        expect(f.triggerByLabel()).toBe(f.trigger());
    });

    it('omits aria-label on the trigger when inside a FormField (label association provides the name)', () => {
        const f = renderInFormField();
        expect(f.trigger().getAttribute('aria-label')).toBeNull();
    });

    describe('error state', () => {
        it('sets aria-invalid and links the error via aria-describedby', () => {
            const f = renderInFormField({ error: 'Date is required' });
            expect(f.isInvalid()).toBe(true);
            expect(f.describedBy()).toBe(`${f.id()}-error`);
        });

        it('is not invalid and has no aria-describedby by default', () => {
            const f = renderInFormField();
            expect(f.isInvalid()).toBe(false);
            expect(f.describedBy()).toBeNull();
        });
    });

    describe('required state', () => {
        it('sets aria-required on the trigger when the field is required', () => {
            expect(renderInFormField({ required: true }).isRequired()).toBe(true);
        });

        it('has no aria-required when the field is not required', () => {
            const f = renderInFormField();
            expect(f.isRequired()).toBe(false);
            expect(f.trigger().getAttribute('aria-required')).toBeNull();
        });
    });

    describe('hint', () => {
        it('links a hint via aria-describedby when there is no error', () => {
            const f = renderInFormField({ hint: 'Format: YYYY-MM-DD' });
            expect(f.isInvalid()).toBe(false);
            expect(f.describedBy()).toBe(`${f.id()}-hint`);
        });

        it('prefers the error over the hint for aria-describedby when both are present', () => {
            const f = renderInFormField({ hint: 'Format: YYYY-MM-DD', error: 'Required' });
            expect(f.describedBy()).toBe(`${f.id()}-error`);
        });
    });
});
