<script setup lang="ts">
import { MenuSeparator as SdkMenuSeparator } from '@ui-sdk/vue/menu';
import { menuSeparatorClass } from './menuStyles';
</script>

<template>
    <SdkMenuSeparator :class="menuSeparatorClass" />
</template>
