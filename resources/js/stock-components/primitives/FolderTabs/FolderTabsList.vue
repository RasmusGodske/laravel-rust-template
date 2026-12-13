<script setup lang="ts">
/**
 * FolderTabsList — the tab row container.
 *
 * Renders the UI SDK's TabsList with a full-width border-b baseline that individual
 * FolderTabsTriggers "break" when active (via -mb-px + card-colour bottom border).
 *
 * @see FolderTabs.vue
 */
import type { HTMLAttributes } from 'vue';
import { TabsList } from '@ui-sdk/vue/tabs';
import { cn } from '@/stock-components/lib/cn';

const props = defineProps<{ class?: HTMLAttributes['class'] }>();
</script>

<template>
    <TabsList :class="cn('flex items-end gap-1 w-full border-b border-border', props.class)">
        <slot />
    </TabsList>
</template>
