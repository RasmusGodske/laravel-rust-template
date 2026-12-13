<script setup lang="ts">
defineProps({
    /** The row the lane belongs to. */
    rowKey: { type: String, required: true },
    label: { type: String, required: true },
});
</script>

<template>
    <ul :aria-label="label">
        <slot />
    </ul>
</template>
