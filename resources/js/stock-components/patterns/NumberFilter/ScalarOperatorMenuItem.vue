<script setup lang="ts">
import { MenuItem as SdkMenuItem } from '@ui-sdk/vue/menu';

const emit = defineEmits<{
    select: [];
}>();

function chooseOption(): void {
    emit('select');
}
</script>

<template>
    <SdkMenuItem @select="chooseOption"><slot /></SdkMenuItem>
</template>
