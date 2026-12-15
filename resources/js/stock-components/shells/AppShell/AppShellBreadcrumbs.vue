<script setup lang="ts">
/**
 * AppShellBreadcrumbs — the topbar breadcrumb trail for AppShell. Co-located,
 * pure sub-part (extracted so AppShell stays within the component-size guideline;
 * it is not a separately-cataloged component). The page TITLE is the trailing
 * crumb when no explicit trail is given; otherwise the trail renders with the
 * last entry styled as the current page.
 */
import { computed } from 'vue';
import type { PropType } from 'vue';
import { ShellLink } from '@/stock-components/shells/ShellLink';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

export interface Breadcrumb {
    /** The crumb label. */
    name: string;
    /** Optional link target; omitted on the trailing (current-page) crumb. */
    link?: string;
}

const props = defineProps({
    crumbs: {
        type: Array as PropType<Breadcrumb[]>,
        default: () => [],
    },
    /** Used as the single (current-page) crumb when no trail is supplied. */
    fallbackTitle: {
        type: String,
        required: true,
    },
});
const t = useInjectedTranslate();


const resolvedCrumbs = computed<Breadcrumb[]>(() => {
    if (props.crumbs.length > 0) {
        return props.crumbs;
    }
    return [{ name: props.fallbackTitle }];
});
</script>

<template>
    <nav :aria-label="t('stock-app-shell-breadcrumbs-breadcrumb')" data-testid="app-layout--breadcrumb-trail" class="min-w-0 overflow-hidden whitespace-nowrap">
        <ol class="flex items-center min-w-0">
            <template v-for="(crumb, idx) in resolvedCrumbs" :key="idx">
                <!-- Separator before every crumb except the first -->
                <li
                    v-if="idx > 0"
                    aria-hidden="true"
                    :class="[
                        'flex items-center shrink-0',
                        idx === resolvedCrumbs.length - 1 ? 'px-[9px]' : 'px-2',
                        idx < resolvedCrumbs.length - 1 ? 'hidden md:inline-flex' : '',
                    ]"
                >
                    <svg
                        width="10"
                        height="10"
                        viewBox="0 0 10 10"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.5"
                        stroke-linecap="round"
                        xmlns="http://www.w3.org/2000/svg"
                        class="text-border-strong"
                    >
                        <path d="M3.5 2L6.5 5L3.5 8" />
                    </svg>
                </li>

                <!-- Trailing crumb: page-title styling, not a link -->
                <li v-if="idx === resolvedCrumbs.length - 1" class="min-w-0 inline-flex">
                    <span
                        aria-current="page"
                        data-testid="app-layout--breadcrumb-current"
                        :title="crumb.name"
                        class="block truncate text-[16px] font-semibold text-foreground tracking-[-0.02em] cursor-default"
                    >
                        {{ crumb.name }}
                    </span>
                </li>

                <!-- Non-trailing crumb: link if href present, else plain text. Hidden on mobile. -->
                <li v-else class="hidden md:inline-flex shrink-0">
                    <ShellLink
                        v-if="crumb.link"
                        :href="crumb.link"
                        class="text-[13px] font-normal text-body tracking-[-0.005em] hover:text-foreground cursor-pointer"
                    >
                        {{ crumb.name }}
                    </ShellLink>
                    <span v-else class="text-[13px] font-normal text-body tracking-[-0.005em]">
                        {{ crumb.name }}
                    </span>
                </li>
            </template>
        </ol>
    </nav>
</template>
