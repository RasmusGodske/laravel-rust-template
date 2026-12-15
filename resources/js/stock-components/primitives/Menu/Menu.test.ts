import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/vue';
import { oklchContrastRatio, readDestructiveContrastTokens } from './menuContrast.harness';
import { renderMenuItemUnderDropdown, renderMenuItemUnderContextMenu, renderItemAndSeparatorUnderDropdown } from './Menu.harness';

describe('MenuItem — behavior (under a real DropdownMenuRoot)', () => {
    it('renders as a menuitem with its label', async () => {
        const dm = renderMenuItemUnderDropdown({}, 'Delete');
        const item = await dm.findItem('Delete');
        expect(item.getAttribute('role')).toBe('menuitem');
    });

    it('emits @select on click', async () => {
        const onSelect = vi.fn();
        const dm = renderMenuItemUnderDropdown({ onSelect: onSelect }, 'Delete');
        const item = await dm.findItem('Delete');
        await fireEvent.click(item);
        expect(onSelect).toHaveBeenCalledOnce();
    });

    it('regression: runs every handler when a parent merges its own listener in, with no Vue warning', async () => {
        const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const parentHandler = vi.fn();
        const pageHandler = vi.fn();
        try {
            // Vue merges a listener a parent passes through an as-child slot with the page's own into an array.
            const dm = renderMenuItemUnderDropdown({ onSelect: [parentHandler, pageHandler] }, 'Delete');
            await fireEvent.click(await dm.findItem('Delete'));

            expect(parentHandler).toHaveBeenCalledOnce();
            expect(pageHandler).toHaveBeenCalledOnce();
            expect(warnings.mock.calls.filter(([message]) => String(message).includes('Invalid prop'))).toEqual([]);
        } finally {
            warnings.mockRestore();
        }
    });

    it('emits @select on Enter', async () => {
        const onSelect = vi.fn();
        const dm = renderMenuItemUnderDropdown({ onSelect: onSelect }, 'Delete');
        const item = await dm.findItem('Delete');
        item.focus();
        await fireEvent.keyDown(item, { key: 'Enter' });
        expect(onSelect).toHaveBeenCalledOnce();
    });

    it('emits @select on Space', async () => {
        const onSelect = vi.fn();
        const dm = renderMenuItemUnderDropdown({ onSelect: onSelect }, 'Delete');
        const item = await dm.findItem('Delete');
        item.focus();
        await fireEvent.keyDown(item, { key: ' ' });
        expect(onSelect).toHaveBeenCalledOnce();
    });

    it('honours disabled — no @select on click', async () => {
        const onSelect = vi.fn();
        const dm = renderMenuItemUnderDropdown({ disabled: true, onSelect: onSelect }, 'Delete');
        const item = await dm.findItem('Delete');
        expect(item.getAttribute('aria-disabled')).toBe('true');
        await fireEvent.click(item);
        expect(onSelect).not.toHaveBeenCalled();
    });

    it('applies data-inset when inset is true', async () => {
        const dm = renderMenuItemUnderDropdown({ inset: true }, 'Profile');
        const item = await dm.findItem('Profile');
        expect(item.getAttribute('data-inset')).toBe('');
    });
});

describe('MenuSeparator — renders in context', () => {
    it('renders alongside items inside the menu panel', async () => {
        const utils = renderItemAndSeparatorUnderDropdown();
        const items = await utils.findAllItems();
        expect(items).toHaveLength(2);
        expect(items[0].textContent?.trim()).toBe('Edit');
        expect(items[1].textContent?.trim()).toBe('Delete');
        // The separator is non-interactive — it must not show up as a menuitem.
        expect(items.map(el => el.textContent?.trim())).not.toContain('');
    });
});

describe('MenuItem — R1.1: destructive intent contrast against --popover', () => {
    const tokens = readDestructiveContrastTokens();

    describe('formula sanity checks', () => {
        it("white vs black is WCAG's defined maximum (21:1)", () => {
            expect(oklchContrastRatio([1, 0, 0], [0, 0, 0])).toBeCloseTo(21, 1);
        });

        it('re-derives the documented "invisible Delete" bug exactly (1:1)', () => {
            // The bug this whole sprint exists to kill: shadcn's destructive
            // variant painted text-destructive-foreground, and in light mode
            // that token and --popover are BOTH oklch(1 0 0) — literally the
            // same color, hence invisible (see menuStyles.ts's R1.1 docblock).
            const { popover, destructiveForeground } = tokens.light;
            expect(oklchContrastRatio(destructiveForeground, popover)).toBeCloseTo(1, 2);
        });
    });

    it('text-destructive (the fix, R1.1) clears WCAG AA normal-text contrast (>=4.5:1) against --popover', () => {
        const ratio = oklchContrastRatio(tokens.light.destructive, tokens.light.popover);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
});

describe('MenuItem — R1.2: identical behavior under both roots', () => {
    it('renders as role="menuitem" under both DropdownMenu and ContextMenu', async () => {
        const dm = renderMenuItemUnderDropdown({}, 'Delete');
        const ctx = await renderMenuItemUnderContextMenu({}, 'Delete');

        const dmItem = await dm.findItem('Delete');
        const ctxItem = await ctx.findItem('Delete');

        expect(dmItem.getAttribute('role')).toBe(ctxItem.getAttribute('role'));
        expect(dmItem.getAttribute('role')).toBe('menuitem');
    });

    it('emits the same @select payload shape under both roots', async () => {
        const dmSelect = vi.fn();
        const ctxSelect = vi.fn();
        const dm = renderMenuItemUnderDropdown({ onSelect: dmSelect }, 'Delete');
        const ctx = await renderMenuItemUnderContextMenu({ onSelect: ctxSelect }, 'Delete');

        await fireEvent.click(await dm.findItem('Delete'));
        await fireEvent.click(await ctx.findItem('Delete'));

        expect(dmSelect).toHaveBeenCalledOnce();
        expect(ctxSelect).toHaveBeenCalledOnce();
        // Both roots hand MenuItem's own @select listener an Event instance —
        // the payload SHAPE is identical, which is what R1.2 requires (the
        // vocabulary doesn't know or care which family produced it).
        expect(dmSelect.mock.calls[0][0]).toBeInstanceOf(Event);
        expect(ctxSelect.mock.calls[0][0]).toBeInstanceOf(Event);
    });

    it('honours disabled identically under both roots', async () => {
        const dmSelect = vi.fn();
        const ctxSelect = vi.fn();
        const dm = renderMenuItemUnderDropdown({ disabled: true, onSelect: dmSelect }, 'Delete');
        const ctx = await renderMenuItemUnderContextMenu({ disabled: true, onSelect: ctxSelect }, 'Delete');

        const dmItem = await dm.findItem('Delete');
        const ctxItem = await ctx.findItem('Delete');
        expect(dmItem.getAttribute('aria-disabled')).toBe(ctxItem.getAttribute('aria-disabled'));

        await fireEvent.click(dmItem);
        await fireEvent.click(ctxItem);
        expect(dmSelect).not.toHaveBeenCalled();
        expect(ctxSelect).not.toHaveBeenCalled();
    });
});
