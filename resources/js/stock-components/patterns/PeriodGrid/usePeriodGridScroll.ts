import { computed, nextTick, onMounted, ref, type ComputedRef, type InjectionKey, type Ref } from 'vue';
import { useElementWidth } from '@/stock-components/lib/useElementWidth';
import { PERIOD_GRID_LABEL_WIDTH, type PeriodGridView } from './periodGridLayout';
import { periodGridGrowth, periodGridOpeningScroll, periodGridTodayScroll } from './periodGridScroll';

/**
 * The part of the lanes in view, which PeriodGrid provides to its cells. Each
 * cell reads it itself rather than taking it as a prop, so a scroll doesn't
 * re-render the grid and every cell in it, only the cells whose label moves.
 */
export const periodGridViewKey: InjectionKey<ComputedRef<PeriodGridView>> = Symbol('PeriodGridView');

/**
 * The sideways scrolling of a PeriodGrid: where the view is, opening on today's
 * year, the Today button, and adding a year at either end as the viewer scrolls
 * towards it (the grid keeps the view still when a year is added on the left).
 * The decisions are the pure functions in `periodGridScroll.ts`; this applies them.
 *
 * `todayX` and `todayYearX` are lane pixels on the grid's current scale, and
 * `view` is the part of the lanes in view, in the same pixels.
 */
export function usePeriodGridScroll(
    viewport: Ref<HTMLElement | null>,
    todayX: Ref<number>,
    todayYearX: Ref<number>,
): {
    view: ComputedRef<PeriodGridView>;
    extraPast: Ref<number>;
    extraFuture: Ref<number>;
    handleScroll: () => void;
    scrollToToday: () => void;
} {
    const { width: viewportWidth } = useElementWidth(viewport);
    const scrollLeft = ref(0);
    /** Width of the lanes in view: the viewport minus the sticky label column. */
    const laneWidth = computed(() => Math.max(0, viewportWidth.value - PERIOD_GRID_LABEL_WIDTH));
    const view = computed(() => ({ start: scrollLeft.value, end: scrollLeft.value + laneWidth.value }));
    const extraPast = ref(0);
    const extraFuture = ref(0);
    // Growing waits until the grid has opened on today, so the opening scroll
    // never counts as the viewer heading for an edge.
    let opened = false;

    function handleScroll(): void {
        const el = viewport.value;

        if (!el) {
            return;
        }

        scrollLeft.value = el.scrollLeft;

        if (!opened) {
            return;
        }

        const growth = periodGridGrowth({
            scrollLeft: el.scrollLeft,
            clientWidth: el.clientWidth,
            scrollWidth: el.scrollWidth,
            extraPast: extraPast.value,
            extraFuture: extraFuture.value,
        });
        extraFuture.value = growth.extraFuture;
        extraPast.value = growth.extraPast;

        if (growth.shift > 0) {
            // Everything moves a year to the right; follow it so the view stays put.
            nextTick(() => {
                el.scrollLeft += growth.shift;
            });
        }
    }

    function scrollToToday(): void {
        const el = viewport.value;

        if (!el) {
            return;
        }

        el.scrollTo({ left: periodGridTodayScroll(todayX.value, laneWidth.value), behavior: 'smooth' });
    }

    onMounted(() => {
        const el = viewport.value;

        if (!el) {
            return;
        }

        el.scrollLeft = periodGridOpeningScroll(todayYearX.value);
        scrollLeft.value = el.scrollLeft;
        requestAnimationFrame(() => {
            opened = true;
        });
    });

    return { view, extraPast, extraFuture, handleScroll, scrollToToday };
}
