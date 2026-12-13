import { onMounted, onUnmounted, ref, type Ref } from 'vue';

/**
 * Composable that tracks the pixel width of a DOM element using ResizeObserver.
 *
 * Returns a reactive `width` ref that starts at 0 (before the first observer
 * callback fires) and updates whenever the element's border-box width changes.
 * Callers that need the scale should guard against width === 0 on first render
 * to avoid feeding 0 into a scale that would produce NaN.
 *
 * Usage
 * -----
 * ```ts
 * const container = ref<HTMLElement | null>(null);
 * const { width } = useElementWidth(container);
 * ```
 *
 * Reused by TimelineAxis, TimelineLane and TimelineTable.
 *
 * @public
 */
export function useElementWidth(el: Ref<HTMLElement | null>): { width: Ref<number> } {
    const width = ref(0);
    let observer: ResizeObserver | null = null;

    onMounted(() => {
        // Where sizes cannot be observed (a unit test without a browser), the width stays 0: callers treat 0 as
        // not measured yet and use their default layout.
        if (typeof ResizeObserver === 'undefined') {
            return;
        }

        // Seed an initial synchronous measurement before the first ResizeObserver
        // callback fires. ResizeObserver callbacks are delivered asynchronously (after
        // the current task), so without this seed any caller that reads `width.value`
        // immediately after mount would see 0 and bail (e.g. handleTrackMouseDown
        // checking dragScale === null). getBoundingClientRect() is synchronous and
        // reflects the layout at the time onMounted runs.
        if (el.value) {
            width.value = el.value.getBoundingClientRect().width;
        }

        observer = new ResizeObserver(entries => {
            const entry = entries[0];
            if (entry) {
                width.value = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
            }
        });

        if (el.value) {
            observer.observe(el.value);
        }
    });

    onUnmounted(() => {
        observer?.disconnect();
        observer = null;
    });

    return { width };
}
