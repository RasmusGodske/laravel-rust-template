/**
 * How many tabs fit before the rest move into the "More" menu. Pure geometry,
 * kept apart from the component because layout measurements are zero under
 * happy-dom: the math is unit-tested here, the measuring is a browser concern.
 */

/** The gap between bar items, in px. Mirrors `gap-1` on `horizontalNavBase`. */
const TAB_GAP_PX = 4;

interface TabFitInput {
    /** Natural width of every tab, in order. */
    tabWidths: number[];
    /** Width of the trigger when it reads "More". */
    moreWidth: number;
    /** Width of the trigger when it shows the active tab's label (the active tab is hidden). */
    activeMoreWidth: number;
    /** Index of the active tab, or -1 when none matches. */
    activeIndex: number;
    /** Width available to the bar. */
    available: number;
}

/**
 * The count of leading tabs to show. All tabs when they fit without a trigger.
 * Otherwise the largest n whose tabs plus the trigger fit, never fewer than 1.
 *
 * The trigger is sized for what it will actually show: when the active tab is
 * among the hidden ones it carries that tab's label, which can be wider than
 * "More". Reserving one fixed long label instead leaves room for a single tab.
 */
export function countVisibleTabs(input: TabFitInput): number {
    const { tabWidths, moreWidth, activeMoreWidth, activeIndex, available } = input;
    const total = tabWidths.length;
    if (total === 0) {
        return 0;
    }

    const allTabsWidth = tabWidths.reduce((sum, width) => sum + width, 0) + TAB_GAP_PX * (total - 1);
    if (allTabsWidth <= available) {
        return total;
    }

    for (let n = total - 1; n >= 1; n--) {
        const shownWidth = tabWidths.slice(0, n).reduce((sum, width) => sum + width, 0) + TAB_GAP_PX * (n - 1);
        const triggerWidth = activeIndex >= n ? Math.max(moreWidth, activeMoreWidth) : moreWidth;
        if (shownWidth + TAB_GAP_PX + triggerWidth <= available) {
            return n;
        }
    }

    return 1;
}
