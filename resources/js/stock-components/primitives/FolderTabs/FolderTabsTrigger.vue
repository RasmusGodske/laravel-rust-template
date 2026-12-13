<script setup lang="ts">
/**
 * FolderTabsTrigger — a single folder-style tab button.
 *
 * The "folder opens into the panel" effect is achieved by:
 *   - `-mb-px` so the trigger sits 1px below the list's border-b baseline
 *   - `border-b-card` (card-colour bottom border) on the active state covers
 *     the baseline under the active tab, visually connecting tab to panel
 *   - `border-border` top/left/right borders + `rounded-t-md` on active create
 *     the raised card look
 *
 * Props:
 *   - `value` (required) — forwarded to TabsTrigger
 *   - `count` (optional) — when non-null, renders a neutral Badge after the label
 */
import type { HTMLAttributes } from 'vue';
import { TabsTab } from '@ui-sdk/vue/tabs';
import { cn } from '@/stock-components/lib/cn';
import { Badge } from '@/stock-components/primitives/Badge';

const props = defineProps<{
    /** Identifies the tab and pairs it with the panel of the same value. */
    value: string;
    /** Keeps the tab focusable but stops it from being opened. */
    disabled?: boolean;
    class?: HTMLAttributes['class'];
    /** When non-null, renders a count Badge after the label. */
    count?: number | null;
}>();
</script>

<template>
    <TabsTab
        :value="props.value"
        :disabled="props.disabled"
        :class="
            cn(
                // Base layout — -mb-px pulls the trigger down to overlap the list border-b
                'relative -mb-px inline-flex items-center gap-1.5 rounded-t-md border px-4 py-2 text-sm font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                // Inactive — subtle border so tabs are always visible, not just on active
                'border-border/40 text-muted-foreground hover:text-foreground hover:border-border/70',
                // Active — card background, full border on top/left/right; card-coloured bottom border covers the list's border-b
                'data-[selected]:bg-card data-[selected]:text-foreground data-[selected]:border-border data-[selected]:border-b-card',
                props.class,
            )
        "
    >
        <slot />
        <Badge v-if="count != null" intent="neutral" variant="subtle" class="tabular-nums" aria-hidden="true">{{ count }}</Badge>
    </TabsTab>
</template>
