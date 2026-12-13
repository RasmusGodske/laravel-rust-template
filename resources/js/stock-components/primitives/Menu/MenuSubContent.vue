<script setup lang="ts">
import type { PropType } from 'vue';
import { MenuSubContent as SdkMenuSubContent } from '@ui-sdk/vue/menu';
import { cn } from '@/stock-components/lib/cn';
import { menuPanelBaseClass, menuPanelSubExtraClass } from './menuStyles';

const props = defineProps({
    class: {
        type: String as PropType<string>,
        default: undefined,
    },
});
</script>

<template>
    <!-- alignOffset 0: the panel's top edge lines up with its trigger row, as submenus here have always sat (the SDK's own default lines up the first item instead, 5px higher). -->
    <SdkMenuSubContent :alignOffset="0" :class="cn(menuPanelBaseClass, menuPanelSubExtraClass, props.class)">
        <slot />
    </SdkMenuSubContent>
</template>

<style>
[role='menu']:has([aria-haspopup='menu']) {
    overflow: visible;
}
</style>
