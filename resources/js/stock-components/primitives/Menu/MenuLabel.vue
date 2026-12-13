<script setup lang="ts">
import { menuLabelClass } from './menuStyles';

/**
 * A heading line in a menu. A plain element, as it always was: it works inside a group or on its own, which the
 * UI SDK's group label (only valid inside a group) does not.
 */
const props = defineProps({
    inset: {
        type: Boolean,
        default: false,
    },
});
</script>

<template>
    <div data-slot="menu-label" :data-inset="props.inset ? '' : undefined" :class="menuLabelClass">
        <slot />
    </div>
</template>
