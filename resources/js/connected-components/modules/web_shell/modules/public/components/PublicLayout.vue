<script setup lang="ts">
// The frame of the pages anyone may open: centered, with the one-time message on top. It never shows a person.
import { usePage } from '@inertiajs/vue3';
import { computed } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';

const page = usePage();
const shell = computed(() => (page.props.shell?.kind === 'public' ? page.props.shell : null));
</script>

<template>
    <main class="flex min-h-screen flex-col items-center justify-center gap-4 bg-background-app px-4 py-10 text-foreground max-sm:px-0 max-sm:py-0">
        <Banner v-if="page.props.status" intent="info" class="w-full max-w-md">{{ page.props.status }}</Banner>
        <!-- Every page for a guest stands in one card, the service's name at its top-left, on the same edge as the title (on a phone the card fills the width, with no side borders). -->
        <div
            class="w-full max-w-md rounded-xl border border-border bg-card px-8 py-8 shadow-sm max-sm:flex-1 max-sm:rounded-none max-sm:border-transparent max-sm:px-5 max-sm:shadow-none"
        >
            <p v-if="shell" class="mb-3 text-sm font-semibold tracking-tight text-muted-foreground">{{ shell.app_name }}</p>
            <slot />
        </div>
    </main>
</template>
