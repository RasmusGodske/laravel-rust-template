<script setup lang="ts">
// The one place the browser is read for the pure components: viewport, input, clock, locale and location.
// It builds the environment root every pure component reads, and hands them the app's SPA link.
import { Link, usePage } from '@inertiajs/vue3';
import { computed, provide } from 'vue';
import { ComponentEnvironmentRoot } from '@/stock-components/primitives/ComponentEnvironmentRoot';
import { DesignSystemLinkKey } from '@/stock-components/lib/link';
import { browserLocale, browserTimeZone, pointerKind, useClock } from './environment';

provide(DesignSystemLinkKey, Link);

const page = usePage();
const now = useClock();
const location = computed(() => {
    const url = new URL(page.url, 'http://localhost');
    return { path: url.pathname, query: Object.fromEntries(url.searchParams) };
});
</script>

<template>
    <ComponentEnvironmentRoot
        placement="layer"
        :input="pointerKind()"
        :locale="browserLocale()"
        :time-zone="browserTimeZone()"
        :now="now"
        :location="location"
    >
        <slot />
    </ComponentEnvironmentRoot>
</template>
