<script lang="ts" setup>
/**
 * Canonical MarkerContent — the text inside a `Marker`. Picks up the
 * streaming shimmer treatment from the parent `Marker`'s `streaming` prop via
 * the `data-slot=marker-content` child selector (see `marker.styles.ts`) —
 * it has no streaming prop of its own.
 *
 * Thin wrap of the vendored `ui/marker` base; no semantic-token reskin needed
 * (text-muted-foreground / link-hover treatment already match upstream).
 */
import type { HTMLAttributes } from 'vue';
import { MarkerContent as UiMarkerContent } from '@/stock-components/ui/marker';

interface Props {
    class?: HTMLAttributes['class'];
}

const props = defineProps<Props>();
</script>

<template>
    <UiMarkerContent :class="props.class">
        <slot />
    </UiMarkerContent>
</template>
