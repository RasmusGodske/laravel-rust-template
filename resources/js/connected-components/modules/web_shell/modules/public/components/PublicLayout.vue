<script setup lang="ts">
// The frame of the pages anyone may open: centered, with the one-time message on top. It never shows a person.
import { usePage } from '@inertiajs/vue3';
import { computed } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';

const page = usePage();
const shell = computed(() => (page.props.shell?.kind === 'public' ? page.props.shell : null));
</script>

<template>
    <main class="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 py-10 text-foreground">
        <p v-if="shell" class="text-sm font-semibold tracking-tight text-muted-foreground">{{ shell.app_name }}</p>
        <Banner v-if="page.props.status" intent="info" class="w-full max-w-md">{{ page.props.status }}</Banner>
        <div class="w-full max-w-md">
            <slot />
        </div>
    </main>
</template>
