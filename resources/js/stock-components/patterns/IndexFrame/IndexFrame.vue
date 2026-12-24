<script setup lang="ts">
/**
 * IndexFrame — the frame of a list page: an icon tile, the page's name, a line that says what the page is, the page's
 * action at the top right, and a body below.
 *
 * It is the frame and nothing more. The body is whatever the page puts there: usually the stock TablePanel (search and
 * filters, the table, the count at the foot) or its EmptyState, but equally a grid of cards or a short explanation. The
 * frame holds no table, owns no state, and knows nothing of what the page lists.
 *
 * The page's name is the frame's `title`, rendered once as the page `h1` (by PageHeader). On a page built on it the shell's
 * top bar should not say it again: give AppShell `:titleInBar="false"`, and `breadcrumbs` only when there is a trail above.
 *
 * Zero business knowledge — all content flows in via props and slots:
 * - `title` (required) and `description` (optional, one or two sentences).
 * - `#icon` a Lucide glyph, shown in the brand tile; leave it out for a header with the name alone.
 * - `#actions` the page's action(s), usually one primary "New X" button; leave it out when there is none.
 * - default: the body.
 */
import { PageHeader } from '@/stock-components/patterns/PageHeader';

defineProps({
    /** The page's name. Required; the page's `h1`. */
    title: {
        type: String,
        required: true,
    },
    /** What the page is, in a sentence or two. */
    description: {
        type: String,
        default: undefined,
    },
});
</script>

<template>
    <div class="flex flex-col gap-6 pb-8">
        <PageHeader :title="title" :description="description">
            <template v-if="$slots.icon" #icon><slot name="icon" /></template>
            <template v-if="$slots.actions" #actions><slot name="actions" /></template>
        </PageHeader>
        <div class="flex min-w-0 flex-col gap-4">
            <slot />
        </div>
    </div>
</template>
