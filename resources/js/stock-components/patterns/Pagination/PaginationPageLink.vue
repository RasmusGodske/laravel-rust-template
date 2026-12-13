<script setup lang="ts">
/**
 * One page link of Pagination's links mode: a link drawn with the host's link component. The look is Pagination's; it is internal to Pagination.
 */
import { useDesignSystemLink } from '@/stock-components/lib/link';

defineProps({
    /** The page's address, as the Laravel paginator built it. */
    href: {
        type: String,
        required: true,
    },
});

const LinkComponent = useDesignSystemLink();
</script>

<template>
    <component :is="LinkComponent" :href="href"><slot /></component>
</template>
