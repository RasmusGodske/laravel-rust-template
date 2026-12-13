<script setup lang="ts">
/**
 * FolderTabsContent — the panel a FolderTabs tab opens into.
 *
 * By default renders the connected panel surface: card background with
 * left/right/bottom borders and a rounded bottom, but NO top border — the
 * FolderTabsList's border-b serves as the panel's top edge, so the active tab
 * visually opens into this panel (the three-piece folder effect).
 *
 * Props:
 *   - `panel`  (default true)  — render the bordered card surface. `:panel="false"`
 *     gives line-only tabs with no box.
 *   - `padded` (default true)  — apply the default `p-4` inner padding when panelled.
 *   Pass `class` to override/extend (e.g. custom padding).
 */
import { computed } from 'vue';
import type { HTMLAttributes } from 'vue';
import { TabsPanel } from '@ui-sdk/vue/tabs';
import { cn } from '@/stock-components/lib/cn';

const props = withDefaults(
    defineProps<{
        /** The value of the tab this panel belongs to. */
        value: string;
        class?: HTMLAttributes['class'];
        panel?: boolean;
        padded?: boolean;
    }>(),
    { panel: true, padded: true },
);

const panelClass = computed((): string => (props.panel ? cn('bg-card border-x border-b border-border rounded-b-lg', props.padded && 'p-4') : ''));
</script>

<template>
    <TabsPanel :value="props.value" :class="cn('focus-visible:outline-none', panelClass, props.class)">
        <slot />
    </TabsPanel>
</template>
