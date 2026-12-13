<script setup lang="ts">
/**
 * PageHeader — the canonical page-level header for an index / list / show page.
 *
 * The page-altitude counterpart to DetailHeader (which headers a detail card or
 * modal). It renders the page's `h1` title, an optional one-to-two-sentence
 * description that says what the page IS, an optional brand icon tile, and an
 * optional right-aligned actions zone (usually a single "New X" button).
 *
 * The description is the point: index pages routinely drop the user onto a table
 * with no explanation of the domain concept. PageHeader makes "what is this and
 * why would I add one" a first-class, self-explaining part of the page.
 *
 * Zero business knowledge — all content flows in via props and slots. The
 * `#icon` slot takes a Lucide glyph (rendered ~20px inside a 44px brand tile);
 * the `#actions` slot takes the page's primary action(s).
 *
 * Two variants, driven purely by the presence of the `#icon` slot: an icon-tile
 * header and a plain (title-only) header. There is deliberately NO eyebrow and
 * NO count badge — both were considered and rejected for the page altitude.
 */

defineProps({
    /** The page title. Required. Always rendered as the page `h1`. */
    title: {
        type: String,
        required: true,
    },
    /**
     * Optional supporting sentence(s) describing what the page is — rendered
     * muted, constrained to a readable measure, directly under the title.
     */
    description: {
        type: String,
        default: undefined,
    },
});
</script>

<template>
    <div class="flex flex-wrap items-start justify-between gap-4">
        <!-- Left: optional icon tile + title/description block -->
        <div class="flex min-w-0 flex-1 basis-[300px] items-start gap-3">
            <!-- Icon tile (filled via #icon slot). 44px brand tile; the glyph is ~20px. -->
            <div
                v-if="$slots.icon"
                class="flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand-subtle-foreground"
                aria-hidden="true"
            >
                <slot name="icon" />
            </div>

            <!-- Text block: title + optional description -->
            <div class="min-w-0">
                <h1 class="text-2xl font-semibold tracking-tight text-foreground leading-tight">
                    {{ title }}
                </h1>
                <p v-if="description" class="mt-1 max-w-prose text-pretty text-sm text-muted-foreground">
                    {{ description }}
                </p>
            </div>
        </div>

        <!-- Right: actions zone (e.g. a "New X" button) -->
        <div v-if="$slots.actions" class="flex shrink-0 items-center gap-2">
            <slot name="actions" />
        </div>
    </div>
</template>
