<script setup lang="ts">
/**
 * TablePanelFooter — the conventional footer for a TablePanel: a left-aligned
 * range summary ("Showing 1–8 of 18") and a right-aligned canonical Pagination.
 *
 * A convenience sub-pattern so the 90% table-footer case is one component, not a
 * hand-rolled flex row every page re-derives. Drop it in TablePanel's `#footer`
 * slot. Either half is optional: pass only `summary`, only `links`, or both.
 *
 * Zero business knowledge — `summary` is pre-formatted text and `links` is the
 * Laravel paginator `links` array passed straight through to Pagination.
 */
import { computed } from 'vue';
import type { PropType } from 'vue';
import { Pagination, type PaginationLink } from '@/stock-components/patterns/Pagination';
import { useDesignSystemLocale } from '@/stock-components/lib/locale';

/** The page's handler for a chosen page; a prop holds a list of them when a parent merges its own listener in. */

const props = defineProps({
    /**
     * A plain count of what the panel lists ("6 projects"): `count` is the number, `countLabel` the word after it, in the
     * right singular or plural, which the page knows and the footer does not. Used when there is no `summary` and no page.
     */
    count: {
        type: Number,
        default: undefined,
    },
    countLabel: {
        type: String,
        default: undefined,
    },
    /** Pre-formatted range summary, e.g. "Showing 1–8 of 18". */
    summary: {
        type: String,
        default: undefined,
    },
    /**
     * The Laravel paginator `links` array, passed straight to Pagination. When
     * omitted, no pagination control renders.
     */
    links: {
        type: Array as PropType<PaginationLink[]>,
        default: undefined,
    },
    /** Controlled mode: the current 1-based page. */
    page: {
        type: Number,
        default: undefined,
    },
    /** Controlled mode: total item count — drives the page count and the default summary. */
    total: {
        type: Number,
        default: undefined,
    },
    /** Controlled mode: items per page. */
    perPage: {
        type: Number,
        default: undefined,
    },
});

const emit = defineEmits<{
    page: [page: number];
}>();

const locale = useDesignSystemLocale();

const defaultSummary = computed(() => {
    if (props.total === undefined || props.perPage === undefined || props.total === 0) return undefined;
    const lastPage = Math.max(1, Math.ceil(props.total / props.perPage));
    const page = Math.min(Math.max(1, props.page ?? 1), lastPage);
    const format = new Intl.NumberFormat(locale);
    const from = (page - 1) * props.perPage + 1;
    const to = Math.min(page * props.perPage, props.total);
    return `Showing ${format.format(from)}–${format.format(to)} of ${format.format(props.total)}`;
});

const countSummary = computed(() =>
    props.count === undefined ? undefined : `${new Intl.NumberFormat(locale).format(props.count)}${props.countLabel ? ` ${props.countLabel}` : ''}`,
);

const showControlled = computed(() => props.page !== undefined && props.total !== undefined && props.perPage !== undefined);
</script>

<template>
    <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-muted-foreground">
            <slot name="summary">{{ summary ?? countSummary ?? defaultSummary }}</slot>
        </p>
        <Pagination v-if="links && links.length > 0" :links="links" />
        <Pagination v-else-if="showControlled" :page="page" :total="total" :perPage="perPage" @page="emit('page', $event)" />
    </div>
</template>
