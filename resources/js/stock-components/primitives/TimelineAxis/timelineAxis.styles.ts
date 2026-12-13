/**
 * TimelineAxis styling contract — our own class strings, framework-neutral.
 *
 * TimelineAxis is a ruler/header row for a time range. It renders labeled tick
 * marks positioned absolutely inside a relative container.
 */

/** Root container — full width, relative so ticks can be positioned inside. */
export const timelineAxisRoot = 'relative w-full h-8 flex items-end overflow-hidden select-none';

/** Individual tick mark wrapper — absolute, column layout, aligned to tick edge. */
export const timelineAxisTick = 'absolute bottom-0 flex flex-col items-start';

/** The vertical tick line. */
export const timelineAxisTickLine = 'w-px h-3 bg-border-strong';

/** Tick label — text above the line. */
export const timelineAxisTickLabel = 'text-xs text-muted-foreground leading-none pb-1 whitespace-nowrap';

/**
 * Today marker in the default (ticks) mode — a small dot on the axis baseline.
 * Absolute, centred on its x via the negative margin.
 */
export const timelineAxisToday = 'absolute bottom-0 size-[7px] -ml-[3.5px] rounded-full bg-primary pointer-events-none';

// ── Calendar mode (`yearWidth` set) ──────────────────────────────────────────
// Year labels over month labels on a fixed width per year. The root takes its
// width inline (years × yearWidth) and the parent scrolls it sideways.

/** Calendar root — taller (years over months), no clipping so the today dot can hang below. */
export const timelineAxisCalendarRoot = 'relative h-[52px] select-none';

/** One year's label cell — left-aligned at the top, full height so its border marks the year. */
export const timelineAxisCalendarYear =
    'absolute top-0 h-full flex items-start px-2 text-xs leading-6 font-semibold text-body-strong overflow-hidden whitespace-nowrap';

/** The line at a year boundary (every year but the first). */
export const timelineAxisCalendarYearBoundary = 'border-l border-border-strong';

/** The year today falls in. */
export const timelineAxisCalendarYearCurrent = 'font-bold';

/** One month's label cell — below the year row, centred. */
export const timelineAxisCalendarMonth =
    'absolute top-6 h-[27px] flex items-center justify-center text-xs font-medium text-body whitespace-nowrap overflow-hidden';

/** The month today falls in. */
export const timelineAxisCalendarMonthCurrent = 'text-primary font-bold';

/** Today marker in calendar mode — a dot hanging just below the axis. */
export const timelineAxisCalendarToday = 'absolute -bottom-1 z-10 size-[7px] -ml-[3.5px] rounded-full bg-primary pointer-events-none';
