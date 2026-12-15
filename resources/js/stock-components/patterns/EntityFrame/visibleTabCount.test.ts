import { describe, expect, it } from 'vitest';
import { countVisibleTabs } from './visibleTabCount';

const base = { tabWidths: [100, 100, 100, 100], moreWidth: 60, activeMoreWidth: 140, activeIndex: 0 };

describe('countVisibleTabs', () => {
    it('shows every tab when they fit without a trigger', () => {
        // 4 × 100 + 3 gaps of 4 = 412
        expect(countVisibleTabs({ ...base, available: 412 })).toBe(4);
    });

    it('moves trailing tabs into More when they do not fit', () => {
        // 3 tabs + gap + More = 308 + 4 + 60 = 372 fits; 4 tabs (412) does not
        expect(countVisibleTabs({ ...base, available: 380 })).toBe(3);
    });

    it('always keeps at least one tab', () => {
        expect(countVisibleTabs({ ...base, available: 10 })).toBe(1);
    });

    it('returns zero for no tabs', () => {
        expect(countVisibleTabs({ ...base, tabWidths: [], available: 500 })).toBe(0);
    });

    it('reserves the wider trigger when the active tab is hidden', () => {
        // Active is the last tab. With 3 shown it is hidden, so the trigger needs 140:
        // 308 + 4 + 140 = 452 > 380, so only 2 tabs: 204 + 4 + 140 = 348.
        expect(countVisibleTabs({ ...base, activeIndex: 3, available: 380 })).toBe(2);
    });

    it('does not reserve the wider trigger when the active tab stays visible', () => {
        expect(countVisibleTabs({ ...base, activeIndex: 0, available: 380 })).toBe(3);
    });
});
