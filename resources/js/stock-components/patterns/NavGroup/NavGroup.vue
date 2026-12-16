<script setup lang="ts">
import { directionalIcon } from '@/stock-components/lib/directionalIcon';
/**
 * NavGroup — a labelled group of sidebar rows (the "Navigation" family; grouped
 * by metadata, not a folder — see ADR 001). A PATTERN: it composes the nav
 * primitives (NavItem / NavAction / NavSeparator, supplied via the default slot)
 * under an optional group label, optionally wrapped in a collapsible section.
 *
 * It assembles shadcn's `SidebarGroup` + `SidebarGroupLabel` + `SidebarGroupContent`
 * + `SidebarMenu` (and, when `collapsible`, `Collapsible`), so it inherits the
 * sidebar's exact group treatment — including the label fading out in the
 * collapsed icon rail. Pure: it owns no app context; the wrapper decides which
 * rows go inside and computes their `active`.
 *
 * - `label` — the group heading (omit for an unlabelled group).
 * - `collapsible` — make the group expand/collapse from its label; controlled by
 *   the caller via `v-model:open` (a section whose expanded state the wrapper
 *   persists). Defaults to false (always-open group).
 *
 * Slots: default = the rows (NavItem/NavAction/NavSeparator).
 */
import type { HTMLAttributes, PropType } from 'vue';
import { ChevronRight } from 'lucide-vue-next';
import { SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu } from '@/stock-components/ui/sidebar';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/vue/collapsible';

defineOptions({ inheritAttrs: false });

defineProps({
    /** The group heading. Omit for an unlabelled group. */
    label: {
        type: String,
        default: undefined,
    },
    /** When true, the group expands/collapses from its label. */
    collapsible: {
        type: Boolean,
        default: false,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

// Collapsible open state is owned by the caller (the wrapper persists it, e.g. in
// localStorage). Two-way bound; defaults to open so a collapsible group with no
// explicit model still renders expanded.
const open = defineModel<boolean>('open', { default: true });
</script>

<template>
    <!-- Collapsible group: the label is the trigger; the rows live in the panel. -->
    <Collapsible v-if="collapsible" :modelValue="open" class="group/collapsible" @open-change="(isOpen: boolean) => (open = isOpen)">
        <SidebarGroup v-bind="$attrs" :class="$props.class">
            <SidebarGroupLabel v-if="label" asChild>
                <CollapsibleTrigger>
                    {{ label }}
                    <ChevronRight :class="directionalIcon" class="ms-auto transition-transform group-data-[open]/collapsible:rotate-90" />
                </CollapsibleTrigger>
            </SidebarGroupLabel>
            <CollapsiblePanel>
                <SidebarGroupContent>
                    <SidebarMenu>
                        <slot />
                    </SidebarMenu>
                </SidebarGroupContent>
            </CollapsiblePanel>
        </SidebarGroup>
    </Collapsible>

    <!-- Always-open group. -->
    <SidebarGroup v-else v-bind="$attrs" :class="$props.class">
        <SidebarGroupLabel v-if="label">{{ label }}</SidebarGroupLabel>
        <SidebarGroupContent>
            <SidebarMenu>
                <slot />
            </SidebarMenu>
        </SidebarGroupContent>
    </SidebarGroup>
</template>
