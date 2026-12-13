<script setup lang="ts">
/**
 * DetailHeader — a generic detail-page / detail-modal header pattern.
 *
 * Composes an icon tile (via `#icon` slot), an optional eyebrow label,
 * a title (rendered at the configured heading level), an optional badge
 * chip (value rendered verbatim), and an optional right-aligned actions zone (`#actions`).
 *
 * Zero business knowledge — all content flows in via props and slots.
 * Consumers supply domain-specific icons, eyebrow text, and action buttons.
 */
import type { PropType } from 'vue';

defineProps({
    /** Optional small all-caps muted label above the title (e.g. "DOCUMENT · Invoices"). */
    eyebrow: {
        type: String,
        default: undefined,
    },
    /** The primary title text. Required. */
    title: {
        type: String,
        required: true,
    },
    /** Optional badge displayed inline after the title. Value is rendered verbatim. */
    badge: {
        type: [String, Number] as PropType<string | number | null>,
        default: null,
    },
    /**
     * Accessible label for the badge chip. When omitted, no aria-label is added —
     * the chip's visible text is self-describing for most use cases.
     */
    badgeLabel: {
        type: String,
        default: undefined,
    },
    /** Heading element level for the title. Defaults to h2. */
    headingLevel: {
        type: Number as PropType<1 | 2 | 3 | 4 | 5 | 6>,
        default: 2,
    },
});
</script>

<template>
    <div class="flex items-start justify-between gap-4">
        <!-- Left: icon tile + text block -->
        <div class="flex items-start gap-3 min-w-0">
            <!-- Icon tile (filled via #icon slot) -->
            <div
                v-if="$slots.icon"
                class="flex items-center justify-center size-10 rounded-lg bg-brand-subtle text-brand-subtle-foreground shrink-0 mt-0.5"
                aria-hidden="true"
            >
                <slot name="icon" />
            </div>

            <!-- Text block -->
            <div class="min-w-0">
                <!-- Eyebrow -->
                <p v-if="eyebrow" class="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-0.5">
                    {{ eyebrow }}
                </p>

                <!-- Title row: heading + optional badge chip -->
                <div class="flex items-center gap-2 flex-wrap">
                    <component :is="`h${headingLevel}`" class="text-xl font-semibold text-foreground leading-tight">
                        {{ title }}
                    </component>
                    <span
                        v-if="badge !== null && badge !== undefined"
                        class="inline-flex items-center px-2 py-0.5 rounded-full bg-neutral-subtle text-neutral-subtle-foreground text-xs font-medium shrink-0"
                        :aria-label="badgeLabel"
                    >
                        {{ badge }}
                    </span>
                </div>
            </div>
        </div>

        <!-- Right: actions slot -->
        <div v-if="$slots.actions" class="flex items-center gap-2 shrink-0">
            <slot name="actions" />
        </div>
    </div>
</template>
