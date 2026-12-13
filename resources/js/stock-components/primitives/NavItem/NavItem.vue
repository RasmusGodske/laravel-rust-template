<script setup lang="ts">
import { runPageClickHandlers } from '@/stock-components/lib/pageClickHandlers';
import { useDesignSystemLink } from '@/stock-components/lib/link';
/**
 * NavItem — a single navigation row in a sidebar (the "Navigation" family;
 * grouped by metadata, not a folder — see ADR 001). Atomic primitive: it owns no
 * app context. The wrapper that hosts the sidebar computes `active` (it owns
 * routing) and passes it in; NavItem just paints the row.
 *
 * The link is the INJECTED `useDesignSystemLink` (the same inject-don't-import
 * pattern as LinkButton), so NavItem keeps Inertia SPA navigation without
 * importing the router. Standalone it degrades to a plain `<a>`.
 *
 * Isolation note: depending on the sidebar's `useSidebar` context (via the
 * wrapped `SidebarMenuButton`) does NOT breach the app boundary — it is a
 * DESIGN-SYSTEM context provided by the shell (like `useFormField` /
 * `useDesignSystemLink`), not app context. NavItem imports nothing from the app.
 *
 * Slots: default = the label; `#icon` = the leading icon (no icon-name registry —
 * the consumer passes whatever icon component it wants); `#badge` = an optional
 * trailing badge (count / status), which the shadcn `SidebarMenuBadge` hides in
 * the collapsed icon rail.
 */
import type { HTMLAttributes, PropType } from 'vue';
import { Button as SdkButton } from '@ui-sdk/vue/button';
import { SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem } from '@/stock-components/ui/sidebar';
import { cn } from '@/stock-components/lib/cn';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    /** The environment this component is shown in (viewport, input, clock, locale): everything it would otherwise ask the browser. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    /** Destination href. Rendered through the injected link (SPA) or a plain <a>. */
    href: {
        type: String,
        required: true,
    },
    /**
     * Whether this row is the active route. The wrapper owns routing and computes
     * this (e.g. `route().current(...)`); NavItem never reads the router itself.
     */
    active: {
        type: Boolean,
        default: false,
    },
    /**
     * Tooltip label shown when the sidebar is collapsed to the icon rail. Defaults
     * to nothing; pass the row's label so the collapsed rail stays navigable.
     */
    tooltip: {
        type: String,
        default: undefined,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
    onClick: {
        type: [Function, Array] as PropType<((event: MouseEvent) => unknown) | ((event: MouseEvent) => unknown)[]>,
        default: undefined,
    },
});

const LinkComponent = useDesignSystemLink();

const runPageHandlers = (event: MouseEvent): void => runPageClickHandlers(props.onClick, event);

// Active row = subtle brand tint (`--sidebar-active`), distinct from the neutral
// hover (`--sidebar-accent`). Overrides the active classes baked into
// `sidebarMenuButtonVariants` via tailwind-merge (SidebarMenuButton cn()-merges
// this after the variant, so the later token wins). Token-driven — no palette.
const ACTIVE_CLASS = 'data-[active=true]:bg-sidebar-active data-[active=true]:text-sidebar-active-foreground';
</script>

<template>
    <SidebarMenuItem>
        <SidebarMenuButton
            :componentEnvironment="componentEnvironment"
            asChild
            :isActive="active"
            :tooltip="tooltip"
            :class="cn(ACTIVE_CLASS, props.class)"
        >
            <SdkButton v-bind="{ ...$attrs }">
                <template #render="{ props: sdkProps }">
                    <component :is="LinkComponent" :href="href" v-bind="{ ...sdkProps, onClickCapture: runPageHandlers }">
                        <slot name="icon" />
                        <span class="inline-block align-middle"><slot /></span>
                    </component>
                </template>
            </SdkButton>
        </SidebarMenuButton>
        <SidebarMenuBadge v-if="$slots.badge">
            <slot name="badge" />
        </SidebarMenuBadge>
    </SidebarMenuItem>
</template>
