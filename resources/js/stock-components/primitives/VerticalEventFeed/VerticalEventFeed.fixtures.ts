/**
 * VerticalEventFeed's fixtures: the feeds it draws, as plain data, which the page's artboards and the tests render. An
 * event's icon is a component, not data, so `iconName` names the lucide icon an example maps it to.
 */
export type VerticalEventFeedStoryIconName = 'refresh-cw' | 'users' | 'plus' | 'activity' | 'none';

export interface VerticalEventFeedStoryItem {
    id?: string | number;
    iconName?: VerticalEventFeedStoryIconName;
    intent?: 'neutral' | 'success' | 'warning' | 'destructive' | 'info' | 'brand';
    title: string;
    meta?: (string | { text: string; strong?: boolean })[];
}

export interface VerticalEventFeedStoryArgs {
    items: VerticalEventFeedStoryItem[];
}

interface VerticalEventFeedStory {
    name: string;
    args: VerticalEventFeedStoryArgs;
}

/** An audit trail: icon markers, a meta line with one figure in bold. */
const AUDIT_TRAIL_ITEMS: VerticalEventFeedStoryItem[] = [
    {
        id: 1,
        iconName: 'refresh-cw',
        intent: 'info',
        title: 'Report recalculated',
        meta: ['System', 'Jul 1', { text: '12,121.21 EUR', strong: true }],
    },
    {
        id: 2,
        iconName: 'users',
        intent: 'neutral',
        title: "Project 'Q3 Launch' had its members updated",
        meta: ['Dana Lee', 'Jun 28'],
    },
    {
        id: 3,
        iconName: 'plus',
        intent: 'success',
        title: "Project 'Q3 Launch' was created",
        meta: ['Dana Lee', 'Jun 1'],
    },
];

/** Same events, no icons — every row falls back to a plain intent-colored dot. */
const DOT_ONLY_ITEMS: VerticalEventFeedStoryItem[] = [
    { id: 1, intent: 'info', title: 'Report recalculated', meta: ['System', 'Jul 1'] },
    { id: 2, intent: 'neutral', title: 'Members updated', meta: ['Dana Lee', 'Jun 28'] },
    { id: 3, intent: 'warning', title: 'Correction applied', meta: ['Sam Ortiz', 'Jun 15'] },
    { id: 4, intent: 'success', title: 'Project created', meta: ['Dana Lee', 'Jun 1'] },
];

/** One row per intent — demonstrates the intent → subtle-token marker mapping. */
const ALL_INTENTS_ITEMS: VerticalEventFeedStoryItem[] = (['neutral', 'success', 'warning', 'destructive', 'info', 'brand'] as const).map(
    (intent, index) => ({
        id: index,
        iconName: 'activity' as const,
        intent,
        title: `${intent[0].toUpperCase()}${intent.slice(1)} event`,
    }),
);

export const verticalEventFeedStories: VerticalEventFeedStory[] = [
    { name: 'AuditTrail', args: { items: AUDIT_TRAIL_ITEMS } },
    { name: 'DotOnly', args: { items: DOT_ONLY_ITEMS } },
    { name: 'AllIntents', args: { items: ALL_INTENTS_ITEMS } },
];
