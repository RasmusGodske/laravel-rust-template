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
    <!-- Icon, title and the action sit on one row; the description is under them, as wide as the page on a phone (a narrow column beside the button squeezed it)
         and under the title on a wide screen. -->
    <div class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2">
        <!-- Icon tile (filled via #icon slot). 44px brand tile; the glyph is ~20px. -->
        <div
            v-if="$slots.icon"
            class="col-start-1 row-start-1 flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand-subtle-foreground @md:row-span-2"
            aria-hidden="true"
        >
            <slot name="icon" />
        </div>

        <h1
            class="row-start-1 min-w-0 self-center text-2xl font-semibold tracking-tight leading-tight text-foreground"
            :class="$slots.icon ? 'col-start-2' : 'col-span-2 col-start-1'"
        >
            {{ title }}
        </h1>

        <!-- Right: actions zone (e.g. a "Create X" button) -->
        <div v-if="$slots.actions" class="col-start-3 row-start-1 flex shrink-0 items-center gap-2 self-center">
            <slot name="actions" />
        </div>

        <p
            v-if="description"
            class="col-span-3 col-start-1 row-start-2 max-w-prose text-pretty text-sm text-muted-foreground"
            :class="$slots.icon ? '@md:col-span-2 @md:col-start-2 @md:-mt-1' : '@md:col-span-2'"
        >
            {{ description }}
        </p>
    </div>
</template>
