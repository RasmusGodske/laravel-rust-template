import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import TimelineAxisVue from './TimelineAxis.vue';
import { computeCalendarAxis, type CalendarAxis } from './timelineAxisCalendar';
import { computeAxisTicks, type AxisTick, type TickInterval } from './timelineAxisTicks';

/**
 * Test harness for the TimelineAxis primitive (page-object analogue).
 *
 * Strategy: because happy-dom returns 0 for all layout geometry
 * (ResizeObserver / getBoundingClientRect), we cannot rely on the component's
 * internal ResizeObserver to fire a non-zero width. Instead:
 *
 * 1. We test the pure tick-computation logic (`computeAxisTicks`) directly with
 *    an injected width — this covers label correctness and count assertions.
 * 2. The component mount test (`renderTimelineAxis`) verifies that when
 *    measuredWidth is 0 (the happy-dom default) no ticks are rendered and
 *    'axis-click' is NOT emitted (width guard). This matches real first-render
 *    behaviour.
 */

// ── Component harness ────────────────────────────────────────────────────────

interface TimelineAxisProps {
    start: Date;
    end: Date;
    tickInterval?: TickInterval;
    yearWidth?: number;
    today?: string;
}

interface TimelineAxisHarness {
    /** The root DOM container for this render. */
    container(): HTMLElement;
    /** All tick label texts currently rendered in the DOM. */
    tickLabels(): string[];
    /** Fire a click at the given clientX on the root container. */
    clickAt(clientX: number): Promise<void>;
    /** Captured 'axis-click' event payloads. */
    emittedClicks(): Array<{ date: Date }>;
}

function timelineAxisApi(utils: RenderResult): TimelineAxisHarness {
    const emittedClicks: Array<{ date: Date }> = [];

    const root = () => utils.container as HTMLElement;

    // Capture axis-click events from the rendered element.
    root().addEventListener('axis-click', (e: Event) => {
        const custom = e as CustomEvent<{ date: Date }>;
        emittedClicks.push(custom.detail);
    });

    return {
        container: root,
        tickLabels: () => {
            // Tick labels render as <span> elements inside the container.
            // We query by text content from the container — role-neutral because
            // tick labels have no interactive role.
            return Array.from(within(root()).queryAllByText(/./))
                .map(el => (el as HTMLElement).textContent?.trim() ?? '')
                .filter(Boolean);
        },
        clickAt: async (clientX: number) => {
            const el = root().firstElementChild as HTMLElement;
            await fireEvent.click(el, { clientX });
        },
        emittedClicks: () => emittedClicks,
    };
}

/**
 * Render TimelineAxis with the given props.
 * Under happy-dom, measuredWidth === 0 so no ticks will be rendered and
 * axis-click will be suppressed (width guard). This is the correct behaviour
 * to assert for the component test.
 */
export function renderTimelineAxis(props: TimelineAxisProps): TimelineAxisHarness {
    // Use a shim component to avoid Testing Library's strict props inference against
    // defineProps() — same pattern as the SegmentedControl harness (defineComponent wrapper).
    const utils = render({
        components: { TimelineAxisVue },
        setup() {
            return { props };
        },
        template: `<TimelineAxisVue
            :start="props.start"
            :end="props.end"
            :tickInterval="props.tickInterval"
            :yearWidth="props.yearWidth"
            :today="props.today"
        />`,
    });
    return timelineAxisApi(utils);
}

// ── Pure-function harness (injected width, no DOM needed) ────────────────────

/**
 * Compute ticks for a range with a known pixel width — used in unit tests to
 * assert tick labels, count, and x positions without needing a live DOM.
 */
export function computeTicks(start: Date, end: Date, width: number, interval?: TickInterval): AxisTick[] {
    return computeAxisTicks(start, end, width, interval);
}

/**
 * Lay out calendar mode for a window — used to assert year/month labels, their
 * positions and the today dot without a DOM.
 */
export function computeCalendar(start: Date, end: Date, yearWidth: number, today?: string): CalendarAxis {
    return computeCalendarAxis(start, end, yearWidth, today);
}
