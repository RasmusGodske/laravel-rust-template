<script setup lang="ts">
/**
 * NavSeparator — a divider between groups of sidebar rows (the "Navigation"
 * family; grouped by metadata, not a folder — see ADR 001). Atomic primitive,
 * no app context.
 *
 * It wraps shadcn's `SidebarSeparator` so it inherits the sidebar's exact divider
 * treatment (the `--sidebar-border` token, rail margins). Purely decorative by
 * default (`role="none"`) — it carries no semantics for assistive tech; the nav
 * landmark + group labels do that. Unlike NavItem it reads no sidebar context, so
 * it renders standalone.
 *
 * `class` falls through via $attrs for spacing tweaks without breaking
 * encapsulation.
 */
import type { HTMLAttributes, PropType } from 'vue';
import { SidebarSeparator } from '@/stock-components/ui/sidebar';

defineOptions({ inheritAttrs: false });

defineProps({
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});
</script>

<template>
    <SidebarSeparator role="none" v-bind="$attrs" :class="$props.class" />
</template>
