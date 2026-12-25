<script setup lang="ts">
/**
 * GuestFrame — the frame of a page for someone who is not signed in: one narrow column in the middle, the page's name, a line
 * that says what it is, and the body.
 *
 * Closest existing component: IndexFrame, the frame of a page inside the app (with its sidebar and trail). A page before sign-in
 * has neither, so it needs its own frame; the two share the header, so a guest page and an app page read alike.
 *
 * - `title` (required, the h1) and `description`.
 * - default: the body (a form, a message, a button).
 */
import { PageHeader } from '@/stock-components/patterns/PageHeader';

defineProps({
    title: { type: String, required: true },
    description: { type: String, default: undefined },
});
</script>

<template>
    <section class="mx-auto flex w-full max-w-md flex-col gap-6">
        <PageHeader :title="title" :description="description" />
        <div class="flex flex-col gap-4">
            <slot />
        </div>
    </section>
</template>
