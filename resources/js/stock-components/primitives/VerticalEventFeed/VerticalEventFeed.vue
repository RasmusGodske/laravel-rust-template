<script setup lang="ts">
/**
 * Canonical VerticalEventFeed primitive — vertical rail of markers, connectors,
 * and content.
 *
 * Generic event/activity feed: each item renders a marker (icon-in-circle,
 * tinted by `intent`, or a plain dot when no `icon`) on a left rail, joined to
 * the next marker by a vertical connector (auto-rendered between items, never
 * after the last), next to a `title` + muted `meta` line. The DOMAIN-FREE
 * canonical for audit trails, activity logs, and history feeds — distinct
 * from the horizontal Timeline* family (period/Gantt views). Domain meaning
 * (mapping an event kind to an icon/intent) belongs in a thin feature wrapper,
 * not here.
 *
 * Escape hatches: `#marker="{ item }"` replaces a single marker's rendering
 * (an avatar, a number, custom) — the canonical still owns the marker column
 * and connector around whatever the slot renders. `#content="{ item }"`
 * replaces the title/meta rendering for rich content (an approval row with
 * AvatarGroup, a comment bubble) — the marker rail is unaffected.
 *
 * Empty `items` renders nothing.
 */
import type { Component, PropType } from 'vue';
import {
    normalizeMetaSegments,
    verticalEventFeedConnectorClasses,
    verticalEventFeedDotClasses,
    verticalEventFeedDotIntentClasses,
    verticalEventFeedMarkerCircleClasses,
    verticalEventFeedMarkerColumnClasses,
    verticalEventFeedMarkerIconClasses,
    verticalEventFeedMarkerIntentClasses,
    type VerticalEventFeedIntent,
} from './vertical-event-feed.styles';

export interface VerticalEventFeedItem {
    /** Used as :key; falls back to the array index when omitted. */
    id?: string | number;
    /** A lucide icon → icon-in-circle marker; absent → a dot. */
    icon?: Component;
    /** Maps to the semantic SUBTLE token pair. Default 'neutral'. */
    intent?: VerticalEventFeedIntent;
    /** text-foreground; truncates. */
    title: string;
    /** Muted, "·"-joined; strong segments render in text-body-strong. */
    meta?: (string | { text: string; strong?: boolean })[];
}

export type { VerticalEventFeedIntent } from './vertical-event-feed.styles';

const props = defineProps({
    items: { type: Array as PropType<VerticalEventFeedItem[]>, required: true },
});

// The events as a person reads them, newest first as the page gives them.

function intentOf(item: VerticalEventFeedItem): VerticalEventFeedIntent {
    return item.intent ?? 'neutral';
}

function isLast(index: number): boolean {
    return index === props.items.length - 1;
}
</script>

<template>
    <ul v-if="items.length > 0" class="flex flex-col">
        <li v-for="(item, index) in items" :key="item.id ?? index" class="flex gap-3">
            <div :class="verticalEventFeedMarkerColumnClasses">
                <slot name="marker" :item="item">
                    <span
                        v-if="item.icon"
                        aria-hidden="true"
                        :data-testid="`vertical-event-feed--marker-${index}`"
                        :class="[verticalEventFeedMarkerCircleClasses, verticalEventFeedMarkerIntentClasses[intentOf(item)]]"
                    >
                        <component :is="item.icon" :class="verticalEventFeedMarkerIconClasses" />
                    </span>
                    <span
                        v-else
                        aria-hidden="true"
                        :data-testid="`vertical-event-feed--marker-${index}`"
                        :class="[verticalEventFeedDotClasses, verticalEventFeedDotIntentClasses[intentOf(item)]]"
                    />
                </slot>
                <span
                    v-if="!isLast(index)"
                    aria-hidden="true"
                    :data-testid="`vertical-event-feed--connector-${index}`"
                    :class="verticalEventFeedConnectorClasses"
                />
            </div>

            <div class="min-w-0 flex-1" :class="isLast(index) ? 'pb-0' : 'pb-6'">
                <slot name="content" :item="item">
                    <p class="truncate text-sm text-foreground">{{ item.title }}</p>
                    <p v-if="item.meta" class="mt-0.5 text-xs text-muted-foreground">
                        <template v-for="(segment, segIndex) in normalizeMetaSegments(item.meta)" :key="segIndex">
                            <span v-if="segIndex > 0" aria-hidden="true"> · </span>
                            <span :class="segment.strong ? 'text-body-strong' : undefined">{{ segment.text }}</span>
                        </template>
                    </p>
                </slot>
            </div>
        </li>
    </ul>
</template>
