<script setup lang="ts">
/**
 * Canonical Pagination pattern — Laravel paginator links rendered as a
 * page-navigation control.
 *
 * Props-in; zero business knowledge. Accepts the standard Laravel paginator
 * `links` array (`{ url: string | null, label: string, active: boolean }[]`)
 * and renders previous / numbered (with ellipsis truncation) / next controls.
 *
 * Those components appended search/filter params to the URL themselves. The
 * canonical does NOT — callers pass already-built URLs (the paginator `links`
 * array already contains the correct hrefs when filters are set server-side, or
 * callers should pass a `links` array rebuilt with the desired params).
 */
import { computed } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { Button } from '@/stock-components/primitives/Button';
import { paginationBase, paginationItemBase, paginationLink, paginationActive, paginationDisabled, paginationEllipsis } from './pagination.styles';
import { paginationWindow } from './paginationWindow';
import PaginationPageLink from './PaginationPageLink.vue';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

/** The page's handler for a chosen page; a prop holds a list of them when a parent merges its own listener in. */

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

defineOptions({ inheritAttrs: false });

const props = defineProps({
    /**
     * The Laravel paginator `links` array — passed directly from
     * `$paginator->links()` or the `links` key on a paginated resource.
     * Each entry has `{ url, label, active }`. A `null` url means the
     * control is disabled (prev on page 1, next on last page).
     * Omit it (and pass `page`) for controlled mode.
     */
    links: {
        type: Array as PropType<PaginationLink[]>,
        default: undefined,
    },
    /** Controlled mode: the current 1-based page. Clamped to the page count for rendering. */
    page: {
        type: Number,
        default: undefined,
    },
    /** Controlled mode: total number of pages. Wins over `total` / `perPage`. */
    pageCount: {
        type: Number,
        default: undefined,
    },
    /** Controlled mode: total item count; with `perPage` it derives the page count. */
    total: {
        type: Number,
        default: undefined,
    },
    /** Controlled mode: items per page; with `total` it derives the page count. */
    perPage: {
        type: Number,
        default: undefined,
    },
    /** Controlled mode: how many pages to show either side of the current one. */
    onEachSide: {
        type: Number,
        default: 1,
    },
    /** Controlled mode: show only « / » for previous / next. */
    compact: {
        type: Boolean,
        default: false,
    },
    /**
     * Accessible label for the `<nav>` landmark. Allows multiple pagination
     * controls on the same page to be distinguished by screen-readers.
     */
    ariaLabel: {
        type: String,
        default: 'Pagination',
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});
const t = useInjectedTranslate();


const emit = defineEmits<{
    page: [page: number];
}>();

const choosePage = (page: number): unknown => emit('page', page);

if (import.meta.env.DEV && props.links !== undefined && props.page !== undefined) {
    console.warn('[Pagination] Both `links` and `page` were passed; links mode wins. Pass only one.');
}

const isLinksMode = computed(() => props.links !== undefined);

const lastPage = computed(() => {
    if (props.pageCount !== undefined) return Math.max(1, props.pageCount);
    if (props.total !== undefined && props.perPage !== undefined && props.perPage > 0) {
        return Math.max(1, Math.ceil(props.total / props.perPage));
    }
    return 1;
});

const currentPage = computed(() => Math.min(Math.max(1, props.page ?? 1), lastPage.value));

const windowItems = computed(() => paginationWindow(currentPage.value, lastPage.value, props.onEachSide));

/**
 * Decode HTML entities used in Laravel's paginator labels:
 * `&laquo;` → «, `&raquo;` → », `&amp;` → &.
 */
function decodeLabel(label: string): string {
    return label
        .replace(/&laquo;/g, '«')
        .replace(/&raquo;/g, '»')
        .replace(/&amp;/g, '&');
}

/**
 * Return true when this link is the ellipsis placeholder emitted by Laravel's
 * paginator (`...` label with a null URL).
 */
function isEllipsis(link: PaginationLink): boolean {
    return link.url === null && link.label === '...';
}
</script>

<template>
    <!--
        Only render when there is more than one page. Laravel's paginator emits
        at minimum 3 entries (prev, page 1, next) even for a single page, so
        `links.length > 3` is the canonical "multi-page" check — identical to the
        two replaced components.
    -->
    <nav v-if="links && links.length > 3" v-bind="$attrs" :aria-label="ariaLabel" :class="cn(paginationBase, props.class)">
        <template v-for="(link, index) in links" :key="index">
            <!-- Active (current) page — checked before null-url so active page
                 renders correctly even when its URL is null (common with Laravel). -->
            <span v-if="link.active" :class="cn(paginationItemBase, paginationActive)" aria-current="page">
                {{ decodeLabel(link.label) }}
            </span>

            <!-- Ellipsis separator (null url + label "...") -->
            <span v-else-if="isEllipsis(link)" :class="cn(paginationItemBase, paginationEllipsis)" aria-hidden="true"> &hellip; </span>

            <!-- Disabled control: prev on page 1, next on last page -->
            <span v-else-if="link.url === null" :class="cn(paginationItemBase, paginationDisabled)" aria-disabled="true">
                {{ decodeLabel(link.label) }}
            </span>

            <!-- Navigable page link: the host's SPA link (Inertia <Link>), a plain <a> standalone. -->
            <PaginationPageLink v-else :href="link.url" :class="cn(paginationItemBase, paginationLink)">
                {{ decodeLabel(link.label) }}
            </PaginationPageLink>
        </template>
    </nav>

    <!-- Controlled mode: buttons + @page instead of navigation. -->
    <nav
        v-else-if="!isLinksMode && page !== undefined && lastPage > 1"
        v-bind="$attrs"
        :aria-label="ariaLabel"
        :class="cn(paginationBase, props.class)"
    >
        <span v-if="currentPage === 1" :class="cn(paginationItemBase, paginationDisabled)" aria-disabled="true">
            {{ compact ? '«' : t('stock-pagination-previous') }}
        </span>
        <Button
            v-else
            variant="ghost"
            :aria-label="t('stock-pagination-previous-page')"
            :class="cn(paginationItemBase, paginationLink)"
            @click="choosePage(currentPage - 1)"
        >
            {{ compact ? '«' : t('stock-pagination-previous') }}
        </Button>

        <template v-for="(item, index) in windowItems" :key="index">
            <span v-if="item === 'ellipsis'" :class="cn(paginationItemBase, paginationEllipsis)" aria-hidden="true"> &hellip; </span>
            <span v-else-if="item === currentPage" :class="cn(paginationItemBase, paginationActive)" aria-current="page">
                {{ item }}
            </span>
            <Button
                v-else
                variant="ghost"
                :aria-label="t('stock-pagination-go-to-page', { page: item })"
                :class="cn(paginationItemBase, paginationLink)"
                @click="choosePage(item)"
            >
                {{ item }}
            </Button>
        </template>

        <span v-if="currentPage === lastPage" :class="cn(paginationItemBase, paginationDisabled)" aria-disabled="true">
            {{ compact ? '»' : t('stock-pagination-next') }}
        </span>
        <Button v-else variant="ghost" :aria-label="t('stock-pagination-next-page')" :class="cn(paginationItemBase, paginationLink)" @click="choosePage(currentPage + 1)">
            {{ compact ? '»' : t('stock-pagination-next') }}
        </Button>
    </nav>
</template>
