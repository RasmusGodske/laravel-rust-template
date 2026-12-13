<script setup lang="ts">
/**
 * Canonical AvatarGroup primitive — stacked/overlapping avatar list.
 *
 * Composes the canonical Avatar. Renders `max` avatars (default: all, no
 * overflow) with a per-size overlap (`-space-x-*`), each wrapped in a ring
 * that separates it from the surface behind the group (`surface` prop).
 * Leftmost avatar sits on top — descending z-index across the row — and a
 * trailing "+N" chip renders when `items.length > max`, always on top of
 * every avatar. The chip is display-only (no tooltip/click) but its
 * `aria-label` names the hidden people for screen readers.
 *
 * Escape hatches: `#avatar="{ item }"` replaces a single avatar's rendering
 * (e.g. adding a corner badge) — the canonical still owns the ring/z-index
 * wrapper around whatever the slot renders. `#overflow="{ hidden }"`
 * replaces the "+N" chip entirely.
 *
 * Empty `items` renders nothing.
 */
import type { PropType, StyleValue } from 'vue';
import { computed } from 'vue';
import { Avatar } from '@/stock-components/primitives/Avatar';
import {
    avatarGroupOverlapClasses,
    avatarGroupRingClasses,
    avatarGroupChipClasses,
    avatarGroupChipSizeClasses,
    overflowAriaLabel,
    resolveItemLabel,
    type AvatarGroupSize,
    type AvatarGroupSurface,
} from './avatar-group.styles';

export interface AvatarGroupItem {
    /** Used as :key; falls back to the array index when omitted. */
    id?: string | number;
    src?: string | null;
    name?: string;
    initials?: string;
    alt?: string;
    /** Inline style passthrough — e.g. avatarColors(name) for colored initials. */
    style?: StyleValue;
}

export type { AvatarGroupSize, AvatarGroupSurface } from './avatar-group.styles';

const props = defineProps({
    items: { type: Array as PropType<AvatarGroupItem[]>, required: true },
    /** Ring token — the surface the group sits on. */
    surface: { type: String as PropType<AvatarGroupSurface>, default: 'card' },
    /** Avatar tile size, also sizes the "+N" chip identically. */
    size: { type: String as PropType<AvatarGroupSize>, default: 'md' },
    /** Avatars to show before collapsing the rest into a "+N" chip. undefined = show all. */
    max: { type: Number as PropType<number | undefined>, default: undefined },
});

const visibleItems = computed(() => (props.max !== undefined && props.items.length > props.max ? props.items.slice(0, props.max) : props.items));

const hiddenItems = computed(() => (props.max !== undefined && props.items.length > props.max ? props.items.slice(props.max) : []));

const chipAriaLabel = computed(() => overflowAriaLabel(hiddenItems.value.map(resolveItemLabel)));

// Everyone in the group, the ones the "+N" chip hides included: a person can only read the chip's count.

// Leftmost avatar on top: descending z-index. The chip always sits above every avatar.
function zIndexFor(index: number): number {
    return visibleItems.value.length - index;
}
const chipZIndex = computed(() => visibleItems.value.length + 1);
</script>

<template>
    <ul v-if="items.length > 0" :class="['flex', avatarGroupOverlapClasses[size]]">
        <li
            v-for="(item, index) in visibleItems"
            :key="item.id ?? index"
            :class="['relative rounded-full', avatarGroupRingClasses[surface]]"
            :style="{ zIndex: zIndexFor(index) }"
        >
            <slot name="avatar" :item="item">
                <Avatar :src="item.src" :name="item.name" :initials="item.initials" :alt="item.alt" :size="size" :style="item.style" />
            </slot>
        </li>

        <li v-if="hiddenItems.length > 0" class="relative" :style="{ zIndex: chipZIndex }">
            <slot name="overflow" :hidden="hiddenItems">
                <span
                    role="img"
                    :aria-label="chipAriaLabel"
                    :class="[avatarGroupChipClasses, avatarGroupChipSizeClasses[size], avatarGroupRingClasses[surface]]"
                >
                    <span aria-hidden="true">+{{ hiddenItems.length }}</span>
                </span>
            </slot>
        </li>
    </ul>
</template>
