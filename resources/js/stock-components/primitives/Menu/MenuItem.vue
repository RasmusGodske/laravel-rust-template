<script setup lang="ts">
import type { PropType } from 'vue';
import { computed } from 'vue';
import { MenuItem as SdkMenuItem } from '@ui-sdk/vue/menu';
import { cn } from '@/stock-components/lib/cn';
import { menuItemBaseClass, menuItemDestructiveClass, type MenuItemIntent } from './menuStyles';

export type { MenuItemIntent };

/**
 * One choice in a menu, built on the UI SDK's menu item (it owns the highlight, the keyboard and typeahead); the look is the one menus have always had.
 */
const props = defineProps({
    intent: {
        type: String as PropType<MenuItemIntent>,
        default: 'default',
    },
    disabled: {
        type: Boolean,
        default: false,
    },
    inset: {
        type: Boolean,
        default: false,
    },
});

const emit = defineEmits<{
    select: [event: Event];
}>();

function handleSelect(event: Event): void {
    emit('select', event);
}

const itemClass = computed(() => cn(menuItemBaseClass, props.intent === 'destructive' && menuItemDestructiveClass));
</script>

<template>
    <SdkMenuItem :data-inset="props.inset ? '' : undefined" :class="itemClass" :disabled="props.disabled" @select="handleSelect">
        <slot />
    </SdkMenuItem>
</template>
