import { describe, expect, it } from 'vitest';
import { overflowAriaLabel, resolveItemLabel } from './avatar-group.styles';
import { renderAvatarGroup, renderAvatarGroupWithAvatarSlot, renderAvatarGroupWithOverflowSlot } from './AvatarGroup.harness';

describe('resolveItemLabel', () => {
    it('prefers alt over name and initials', () => {
        expect(resolveItemLabel({ alt: 'Alt text', name: 'Dana Lee', initials: 'DL' })).toBe('Alt text');
    });

    it('falls back to name when alt is absent', () => {
        expect(resolveItemLabel({ name: 'Dana Lee', initials: 'DL' })).toBe('Dana Lee');
    });

    it('falls back to initials when neither alt nor name is set', () => {
        expect(resolveItemLabel({ initials: 'DL' })).toBe('DL');
    });

    it('returns empty string when nothing is set', () => {
        expect(resolveItemLabel({})).toBe('');
    });
});

describe('overflowAriaLabel', () => {
    it('names every hidden person', () => {
        expect(overflowAriaLabel(['Dana Lee', 'Sam Ortiz', 'Priya N'])).toBe('3 more: Dana Lee, Sam Ortiz, Priya N');
    });

    it('counts unnamed entries but drops them from the name list', () => {
        expect(overflowAriaLabel(['Dana Lee', '', 'Priya N'])).toBe('3 more: Dana Lee, Priya N');
    });
});

describe('AvatarGroup — overflow math', () => {
    it('renders every item when max is undefined', () => {
        const h = renderAvatarGroup({
            items: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
        });
        expect(h.tiles()).toHaveLength(3);
        expect(h.chip()).toBeNull();
    });

    it('renders every item when items.length equals max (boundary — no chip)', () => {
        const h = renderAvatarGroup({
            items: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
            max: 3,
        });
        expect(h.tiles()).toHaveLength(3);
        expect(h.chip()).toBeNull();
    });

    it('shows max avatars plus a "+N" chip when items.length exceeds max', () => {
        const h = renderAvatarGroup({
            items: [{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }, { name: 'E' }],
            max: 2,
        });
        // 2 avatars + 1 chip = 3 role="img" tiles
        expect(h.tiles()).toHaveLength(3);
        expect(h.chipText()).toBe('+3');
    });

    it('builds the chip aria-label from the hidden people', () => {
        const h = renderAvatarGroup({
            items: [{ name: 'Dana Lee' }, { name: 'Sam Ortiz' }, { name: 'Priya N' }, { name: 'Extra Person' }],
            max: 1,
        });
        expect(h.chipLabel()).toBe('3 more: Sam Ortiz, Priya N, Extra Person');
    });
});

describe('AvatarGroup — slots', () => {
    it('renders custom content for each avatar via #avatar', () => {
        const h = renderAvatarGroupWithAvatarSlot(
            {
                items: [
                    { id: 'a', name: 'A' },
                    { id: 'b', name: 'B' },
                ],
            },
            item => `badge-${item.id}`,
        );
        expect(h.getByTestId('badge-a')).toBeTruthy();
        expect(h.getByTestId('badge-b')).toBeTruthy();
    });

    it('replaces the "+N" chip via #overflow', () => {
        const h = renderAvatarGroupWithOverflowSlot({
            items: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
            max: 1,
        });
        expect(h.getByTestId('custom-overflow').textContent).toBe('2 custom');
        expect(h.chip()).toBeNull();
    });
});

describe('AvatarGroup — empty state', () => {
    it('renders nothing for an empty items array', () => {
        const h = renderAvatarGroup({ items: [] });
        expect(h.container.querySelector('ul')).toBeNull();
        expect(h.tiles()).toHaveLength(0);
    });
});
