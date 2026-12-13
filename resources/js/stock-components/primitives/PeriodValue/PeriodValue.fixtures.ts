/**
 * PeriodValue's fixtures: its meaningful states as plain data, which the page's artboards and the tests render.
 * `value` is the text in the cell (its default slot); a tooltip is markup, not data, so it is not here.
 */
export interface PeriodValueStoryArgs {
    /** Opaque value — rendered by the story's slot. */
    value?: unknown;
    /** Whether the start (left) edge is square (joined). */
    joinStart?: boolean;
    /** Whether the end (right) edge is square (joined). */
    joinEnd?: boolean;
    /** Selection affordance. */
    selected?: boolean;
    /** Change-kind variant for diff rendering. */
    changeKind?: 'unchanged' | 'added' | 'value-changed' | 'removed' | 'truncated';
    /** Period-state fill for read-only timelines. */
    tone?: 'current' | 'scheduled' | 'past' | 'editing';
}

interface PeriodValueStory {
    name: string;
    args: PeriodValueStoryArgs;
}

/**
 * PeriodValue axes: rounding (joinStart / joinEnd), selected, changeKind, tone.
 *
 * There is deliberately no open-ended state. PeriodValue knows nothing of where it is placed and has no dates to be
 * open about: whether a period continues past the visible window is the lane's concern, and TimelineLane draws it.
 */
export const periodValueStories: PeriodValueStory[] = [
    // Free on both ends — both sides rounded (default join* = false).
    {
        name: 'FreeBothEnds',
        args: { value: '8%' },
    },
    // Left side joined (square left, rounded right).
    {
        name: 'JoinStart',
        args: { value: '8%', joinStart: true },
    },
    // Right side joined (rounded left, square right).
    {
        name: 'JoinEnd',
        args: { value: '8%', joinEnd: true },
    },
    // Both sides joined — fully square.
    {
        name: 'BothJoined',
        args: { value: '8%', joinStart: true, joinEnd: true },
    },
    // Selected state with free ends.
    {
        name: 'Selected',
        args: { value: '8%', selected: true },
    },
    // ── Change-kind variants ──────────────────────────────────────────────────
    // Added — success-subtle fill (green).
    {
        name: 'ChangeKindAdded',
        args: { value: '8%', changeKind: 'added' as const },
    },
    // Value-changed — warning-subtle fill (amber).
    {
        name: 'ChangeKindValueChanged',
        args: { value: '10%', changeKind: 'value-changed' as const },
    },
    // Removed — destructive-subtle fill (red), dashed border, dimmed.
    {
        name: 'ChangeKindRemoved',
        args: { value: '8%', changeKind: 'removed' as const },
    },
    // Truncated — info-subtle fill (blue).
    {
        name: 'ChangeKindTruncated',
        args: { value: '8%', changeKind: 'truncated' as const },
    },
    // Unchanged — explicitly neutral. Renders identically to FreeBothEnds by
    // design: 'unchanged' IS the neutral fill, and the story exists to pin that.
    {
        name: 'ChangeKindUnchanged',
        args: { value: '8%', changeKind: 'unchanged' as const },
    },
    // ── Tone variants (read-only timelines) ───────────────────────────────────
    // Current — success-subtle fill (green).
    {
        name: 'ToneCurrent',
        args: { value: 'Sales', tone: 'current' as const },
    },
    // Scheduled — info-subtle fill (blue).
    {
        name: 'ToneScheduled',
        args: { value: 'Sales', tone: 'scheduled' as const },
    },
    // Past — neutral-subtle fill.
    {
        name: 'TonePast',
        args: { value: 'Sales', tone: 'past' as const },
    },
    // Editing — warning-subtle fill (amber), dashed border.
    {
        name: 'ToneEditing',
        args: { value: 'Sales', tone: 'editing' as const },
    },
];

/** Three periods one after another on a lane: the one that ended, the one running now, and the one to come. */
export const periodValueRun: PeriodValueStoryArgs[] = [
    { value: '8%', tone: 'past', joinEnd: true },
    { value: '10%', tone: 'current', joinStart: true, joinEnd: true },
    { value: '12%', tone: 'scheduled', joinStart: true },
];
