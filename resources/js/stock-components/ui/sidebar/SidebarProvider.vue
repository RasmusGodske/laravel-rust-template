<script setup lang="ts">
import type { HTMLAttributes } from 'vue';
import { useEventListener, useLocalStorage, useMediaQuery } from '@vueuse/core';
import { TooltipProvider } from 'reka-ui';
import { computed } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { provideSidebarContext, SIDEBAR_KEYBOARD_SHORTCUT, SIDEBAR_WIDTH, SIDEBAR_WIDTH_ICON } from './utils';

const props = defineProps<{
    class?: HTMLAttributes['class'];
}>();

const isMobile = useMediaQuery('(max-width: 768px)');

// Persist both desktop and mobile sidebar state in localStorage
const open = useLocalStorage('sidebar-desktop-open', true);
const openMobile = useLocalStorage('sidebar-mobile-open', false);

function setOpen(value: boolean) {
    open.value = value;
}

function setOpenMobile(value: boolean) {
    openMobile.value = value;
}

// Helper to toggle the sidebar.
function toggleSidebar() {
    return isMobile.value ? setOpenMobile(!openMobile.value) : setOpen(!open.value);
}

useEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === SIDEBAR_KEYBOARD_SHORTCUT && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggleSidebar();
    }
});

// We add a state so that we can do data-state="expanded" or "collapsed".
// This makes it easier to style the sidebar with Tailwind classes.
const state = computed(() => (open.value ? 'expanded' : 'collapsed'));

provideSidebarContext({
    state,
    open,
    setOpen,
    isMobile,
    openMobile,
    setOpenMobile,
    toggleSidebar,
});
</script>

<template>
    <TooltipProvider :delayDuration="0">
        <div
            data-slot="sidebar-wrapper"
            :style="{
                '--sidebar-width': SIDEBAR_WIDTH,
                '--sidebar-width-icon': SIDEBAR_WIDTH_ICON,
            }"
            :class="cn('group/sidebar-wrapper has-data-[variant=inset]:bg-sidebar flex min-h-svh w-full', props.class)"
            v-bind="$attrs"
        >
            <slot />
        </div>
    </TooltipProvider>
</template>
