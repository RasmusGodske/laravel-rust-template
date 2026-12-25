<script setup lang="ts">
/**
 * DetailPanel — the card of facts about one thing: a label and its value, one pair under the other.
 *
 * It is the body of a detail page (under IndexFrame). Closest existing component: DetailHeader, which headers a card or modal;
 * DetailPanel holds the facts themselves, so no page draws a definition list by hand. A value is plain text or whatever the
 * slot puts there (a badge, a link).
 *
 * - `rows`: `{ key, label, value }`; a row with no value is left out, so an empty fact does not show as a blank.
 * - `#value-<key>` optional: replaces the text of one row's value (a badge with a word, say).
 * - `title` optional: names the group when a page holds more than one panel.
 */
import type { PropType } from 'vue';

export interface DetailPanelRow {
    key: string;
    label: string;
    value?: string | null;
}

defineProps({
    rows: { type: Array as PropType<DetailPanelRow[]>, required: true },
    title: { type: String, default: undefined },
});
</script>

<template>
    <section class="flex max-w-xl flex-col gap-3">
        <h2 v-if="title" class="text-base font-semibold text-foreground">{{ title }}</h2>
        <dl class="grid grid-cols-[auto_1fr] gap-x-8 gap-y-3 rounded-lg border border-border bg-card p-6 text-sm">
            <template v-for="row in rows" :key="row.key">
                <template v-if="row.value || $slots[`value-${row.key}`]">
                    <dt class="text-muted-foreground">{{ row.label }}</dt>
                    <dd class="min-w-0 break-words text-foreground">
                        <slot :name="`value-${row.key}`">{{ row.value }}</slot>
                    </dd>
                </template>
            </template>
        </dl>
    </section>
</template>
