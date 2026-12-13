/**
 * PeriodValue styling contract — our own class strings, framework-neutral.
 *
 * PeriodValue is a position-agnostic period cell — it fills its container and
 * renders its value via a slot/children prop. Rounding is per-side (joinStart /
 * joinEnd); selected state uses ring/border semantic tokens.
 */

/**
 * Base — fills the container, flex layout, relative positioning for overlays.
 * Default fill is neutral-subtle (clearly visible against background) rather
 * than the near-invisible bg-muted. Variant classes below override when a
 * changeKind is supplied.
 */
export const periodValueBase =
    'relative flex items-center justify-center overflow-hidden h-full w-full bg-neutral-subtle text-neutral-subtle-foreground border border-border text-xs font-medium transition-colors duration-150 cursor-pointer select-none';

/** Rounded left end (joinStart = false → free start = rounded). */
export const periodValueRoundedStart = 'rounded-l-md';

/** Rounded right end (joinEnd = false → free end = rounded). */
export const periodValueRoundedEnd = 'rounded-r-md';

/** Square left end (joinStart = true → joined = square). */
export const periodValueSquareStart = 'rounded-l-none';

/** Square right end (joinEnd = true → joined = square). */
export const periodValueSquareEnd = 'rounded-r-none';

/**
 * Selected affordance — ring + border using canonical semantic ring tokens.
 * Focus ring pattern: border-ring + ring-ring/50 + ring-[3px].
 */
export const periodValueSelected = 'ring-2 ring-ring ring-offset-1 border border-ring';

/** Hover state — subtle tint over the base background. */
export const periodValueHover = 'hover:opacity-80';

// ── Change-kind variants ──────────────────────────────────────────────────────
// Applied when a changeKind prop is provided (diff mode). Each variant uses a
// distinct semantic intent token so the diff is legible without raw palette hues.

/** Unchanged — neutral appearance; same as the default but explicit. */
export const periodValueVariantUnchanged = 'bg-neutral-subtle text-neutral-subtle-foreground border-border';

/** Added — success-subtle (green) fill; the new period stands out positively. */
export const periodValueVariantAdded = 'bg-success-subtle text-success-subtle-foreground border-success-subtle';

/**
 * Value-changed — warning-subtle (amber) fill; the period interval is the same
 * but the value has changed, warranting attention.
 */
export const periodValueVariantValueChanged = 'bg-warning-subtle text-warning-subtle-foreground border-warning-subtle';

/**
 * Removed — destructive-subtle (red) fill + dashed border to visually
 * de-emphasise the period (it disappears in the after state).
 */
export const periodValueVariantRemoved =
    'bg-destructive-subtle text-destructive-subtle-foreground border-destructive-subtle border-dashed opacity-70';

/**
 * Truncated — info-subtle (blue) fill; the period interval was shortened.
 */
export const periodValueVariantTruncated = 'bg-info-subtle text-info-subtle-foreground border-info-subtle';

// ── Tone variants ─────────────────────────────────────────────────────────────
// Applied when a `tone` prop is provided (read-only timelines where the
// consumer knows each period's state). A changeKind, when present, wins.

/** Current — success-subtle (green): the period is running today. */
export const periodValueToneCurrent = 'bg-success-subtle text-success-subtle-foreground border-success-subtle';

/** Scheduled — info-subtle (blue): the period starts in the future. */
export const periodValueToneScheduled = 'bg-info-subtle text-info-subtle-foreground border-info-subtle';

/** Past — neutral-subtle: the period has ended. */
export const periodValueTonePast = 'bg-neutral-subtle text-neutral-subtle-foreground border-border';

/**
 * Editing — warning-subtle (amber) with a dashed border: an unsaved or
 * in-progress period drawn as a live preview.
 */
export const periodValueToneEditing = 'bg-warning-subtle text-warning-subtle-foreground border-warning-subtle border-dashed';
