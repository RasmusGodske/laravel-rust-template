<script setup lang="ts">
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import type { SidebarMenuButtonVariants } from '.';
import { Primitive, useForwardExpose } from 'reka-ui';
import { cn } from '@/stock-components/lib/cn';
import { sidebarMenuButtonVariants } from '.';

export interface SidebarMenuButtonProps extends PrimitiveProps {
    variant?: SidebarMenuButtonVariants['variant'];
    size?: SidebarMenuButtonVariants['size'];
    isActive?: boolean;
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<SidebarMenuButtonProps>(), {
    as: 'button',
    variant: 'default',
    size: 'default',
});

// Forward the underlying DOM element ref so that when TooltipTrigger renders
// with as-child pointing at this component, its forwardRef resolves through
// the double-asChild chain (TooltipTrigger → this → Primitive → <Link>/<a>)
// and PopperAnchor gets a valid reference element for hover positioning.
const { forwardRef } = useForwardExpose();
</script>

<template>
    <Primitive
        :ref="forwardRef"
        data-slot="sidebar-menu-button"
        data-sidebar="menu-button"
        :data-size="size"
        :data-active="isActive"
        :class="cn(sidebarMenuButtonVariants({ variant, size }), props.class)"
        :as="as"
        :asChild="asChild"
        v-bind="$attrs"
    >
        <slot />
    </Primitive>
</template>
