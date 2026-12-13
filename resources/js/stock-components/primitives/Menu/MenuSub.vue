<script setup lang="ts">
import { MenuSub as SdkMenuSub } from '@ui-sdk/vue/menu';

/** A nested menu: hover or the arrow key toward its trigger opens it beside the parent. */
const open = defineModel<boolean | undefined>('open');
</script>

<template>
    <SdkMenuSub :open="open" @open-change="(isOpen: boolean) => (open = isOpen)">
        <slot />
    </SdkMenuSub>
</template>
