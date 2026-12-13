<script lang="ts" setup>
/**
 * Canonical MarkerIcon — the decorative icon slot inside a `Marker`. Always
 * `aria-hidden` (enforced by the vendored `ui/marker` base, not
 * overridable) so it never reaches assistive tech; the marker's announced
 * content is its `MarkerContent` text. May slot in the existing `Spinner`
 * primitive for a leading "in progress" indicator — Spinner's own
 * `role="status"` is correctly suppressed for assistive tech by this
 * wrapper's `aria-hidden` ancestor, no extra prop needed on Spinner.
 *
 * Thin wrap of the vendored `ui/marker` base, purely structural (`size-4`),
 * no semantic-token reskin needed. Still wrapped here (rather than re-exported
 * directly) so app code only ever imports from the design-system layer,
 * never `Components/ui/` (ARCHITECTURE.md §3).
 */
import type { HTMLAttributes } from 'vue';
import { MarkerIcon as UiMarkerIcon } from '@/stock-components/ui/marker';

interface Props {
    class?: HTMLAttributes['class'];
}

const props = defineProps<Props>();
</script>

<template>
    <UiMarkerIcon :class="props.class">
        <slot />
    </UiMarkerIcon>
</template>
