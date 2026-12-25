<script setup lang="ts">
/**
 * ListRow — one row of a RowList: a title, a quieter second line, a status and the action at the right.
 *
 * Closest existing: a DataTable row, which has columns; a ListRow reads top to bottom on a phone: the title (and the status beside it), the line under it,
 * and the action at the end. Props in, slots out; no business knowledge.
 *
 * - `title` (required), `description` (the quiet second line, may be long and wraps).
 * - slot `status`: a Badge or a StatusMark beside the title ("This device", "Revoked", "On").
 * - slot `actions`: the buttons at the right.
 */
defineProps({
    title: { type: String, required: true },
    description: { type: String, default: undefined },
});
</script>

<template>
    <li class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <div class="min-w-0 flex-1 basis-56">
            <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-medium text-foreground break-words">{{ title }}</p>
                <slot name="status" />
            </div>
            <p v-if="description" class="mt-0.5 text-sm text-muted-foreground break-words">{{ description }}</p>
            <slot />
        </div>
        <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2">
            <slot name="actions" />
        </div>
    </li>
</template>
