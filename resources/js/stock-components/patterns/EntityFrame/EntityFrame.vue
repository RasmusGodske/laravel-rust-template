<script setup lang="ts">
/**
 * EntityFrame: the frame every page about one record renders. A header that
 * says what the record is and what you can do with it (avatar, title, tags,
 * meta line, description, actions, a ⋮ menu, one notice), a sticky underline
 * tab bar, and the active tab's body in the default slot.
 *
 * Every tab is a link, so the server renders the page with that tab active;
 * the frame holds no tab state and no permission logic (tabs arrive already
 * filtered for the viewer). The frame owns the hard parts: tabs that do not
 * fit move into a "More" menu, and the tab bar sticks while the header
 * scrolls away. The root is a real wrapper (not a fragment) so the sticky
 * bar's containing block spans the whole body.
 *
 * Isolated pattern: props/slots in, no app context. Links render through the
 * injected design-system link (Inertia `<Link>` in the app).
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ComponentPublicInstance, PropType } from 'vue';
import { Badge } from '@/stock-components/primitives/Badge';
import { DropdownMenu, ActionMenu } from '@/stock-components/primitives/DropdownMenu';
import type { MenuItemDescriptor } from '@/stock-components/primitives/DropdownMenu';
import { HorizontalNavigation, HorizontalNavigationOption } from '@/stock-components/primitives/HorizontalNavigation';
import { MenuItem } from '@/stock-components/primitives/Menu';
import { useDesignSystemLink } from '@/stock-components/lib/link';
import { cn } from '@/stock-components/lib/cn';
import EntityFrameActionButton from './EntityFrameActionButton.vue';
import EntityFrameMoreTrigger from './EntityFrameMoreTrigger.vue';
import type { EntityFrameAction, EntityFrameMetaItem, EntityFrameTab, EntityFrameTag } from './entityFrame.types';
import { countVisibleTabs } from './visibleTabCount';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/generated';

const props = defineProps({
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    /** The page h1. Wraps; never truncated. */
    title: { type: String, required: true },
    /** Badges after the title, in the given order. The #tags slot overrides them. */
    tags: { type: Array as PropType<EntityFrameTag[]>, default: () => [] },
    /** Short facts on one line, joined by a muted `·`. */
    meta: { type: Array as PropType<EntityFrameMetaItem[]>, default: () => [] },
    /** Muted text under the meta line. Nothing renders when null or empty. */
    description: { type: String as PropType<string | null>, default: null },
    /** Tabs already filtered for the viewer. Zero or one tab renders no bar. */
    tabs: { type: Array as PropType<EntityFrameTab[]>, default: () => [] },
    /** The `value` of the active tab. */
    activeTab: { type: String, required: true },
    /** Accessible name of the tab bar landmark. */
    tabsLabel: { type: String, required: true },
    /** The rightmost header button (default variant). The #actions slot overrides it and the secondaries. */
    primaryAction: { type: Object as PropType<EntityFrameAction | null>, default: null },
    /** Outline buttons left of the primary. At most two. */
    secondaryActions: { type: Array as PropType<EntityFrameAction[]>, default: () => [] },
    /** Items of the ⋮ menu after the buttons. The menu renders only when non-empty. */
    menuItems: { type: Array as PropType<MenuItemDescriptor[]>, default: () => [] },
    /** Accessible name of the ⋮ menu trigger. */
    menuLabel: { type: String, default: 'Actions' },
    /**
     * Drop the body's padding and gap so the default slot runs edge to edge and
     * fills the height (a list with an inspector beside it). The slot then owns
     * its own spacing; `--entity-frame-tabs-height` and `--entity-frame-pane-height`
     * let it stick under the tab bar.
     */
    flushBody: { type: Boolean, default: false },
});
const t = useTranslate(() => props.componentEnvironment);


const slots = defineSlots<{
    avatar?: () => unknown;
    tags?: () => unknown;
    actions?: () => unknown;
    notice?: () => unknown;
    /** Something small after a tab's label and count, drawn per tab (a marker, a dot). Not in the measuring row or the More menu. */
    tab?: (props: { tab: EntityFrameTab }) => unknown;
    default?: () => unknown;
}>();

const LinkComponent = useDesignSystemLink();

const showTabBar = computed(() => props.tabs.length > 1);
const hasActions = computed(
    () => Boolean(slots.actions) || props.primaryAction !== null || props.secondaryActions.length > 0 || props.menuItems.length > 0,
);

// HorizontalNavigationOption renders any non-null badge, 0 included.
function countBadge(tab: EntityFrameTab): number | null {
    return tab.count ? tab.count : null;
}

// ── Tab overflow ──────────────────────────────────────────────────────────────
// A hidden row renders every tab plus both possible triggers at natural width;
// the visible count is recomputed from those widths and the bar's width.

const rootRef = ref<HTMLElement | null>(null);
const tabBarRef = ref<HTMLElement | null>(null);
const navRef = ref<ComponentPublicInstance | null>(null);
const measureRow = ref<HTMLElement | null>(null);

const available = ref(0);
const tabWidths = ref<number[]>([]);
const moreWidth = ref(0);
const activeMoreWidth = ref(0);

// Exposed to the body as CSS variables: the sticky bar's height, and the height
// of the visible area under it (the scroll container's height minus the bar).
const tabsHeight = ref(0);
const paneHeight = ref<number | null>(null);

const frameStyle = computed(() => ({
    '--entity-frame-tabs-height': `${tabsHeight.value}px`,
    ...(paneHeight.value === null ? {} : { '--entity-frame-pane-height': `${paneHeight.value}px` }),
}));

const activeIndex = computed(() => props.tabs.findIndex(tab => tab.value === props.activeTab));

const visibleCount = computed(() => {
    // Until the first measurement, render every tab rather than flash a menu.
    if (available.value === 0 || tabWidths.value.length !== props.tabs.length) {
        return props.tabs.length;
    }
    return countVisibleTabs({
        tabWidths: tabWidths.value,
        moreWidth: moreWidth.value,
        activeMoreWidth: activeMoreWidth.value,
        activeIndex: activeIndex.value,
        available: available.value,
    });
});

const shownTabs = computed(() => props.tabs.slice(0, visibleCount.value));
const overflowTabs = computed(() => props.tabs.slice(visibleCount.value));
const activeInOverflow = computed(() => activeIndex.value >= visibleCount.value);
const triggerLabel = computed(() => (activeInOverflow.value ? props.tabs[activeIndex.value].label : 'More'));

function widthOf(element: Element | null): number {
    return element?.getBoundingClientRect().width ?? 0;
}

function measureLayout(): void {
    tabsHeight.value = tabBarRef.value?.getBoundingClientRect().height ?? 0;
    const scroller = rootRef.value?.parentElement;
    paneHeight.value = scroller ? Math.max(scroller.clientHeight - tabsHeight.value, 0) : null;
}

function measure(): void {
    measureLayout();
    const row = measureRow.value;
    const nav = navRef.value?.$el as HTMLElement | undefined;
    if (!row || !nav) {
        return;
    }
    available.value = widthOf(nav);
    tabWidths.value = props.tabs.map(tab => widthOf(row.querySelector(`[data-measure="tab:${tab.value}"]`)));
    moreWidth.value = widthOf(row.querySelector('[data-measure="more"]'));
    activeMoreWidth.value = widthOf(row.querySelector('[data-measure="active-more"]'));
}

let observer: ResizeObserver | null = null;

function observe(): void {
    observer?.disconnect();
    observer ??= new ResizeObserver(measure);
    if (rootRef.value?.parentElement) {
        observer.observe(rootRef.value.parentElement);
    }
    if (tabBarRef.value) {
        observer.observe(tabBarRef.value);
    }
    const nav = navRef.value?.$el as HTMLElement | undefined;
    if (!nav || !measureRow.value) {
        return;
    }
    observer.observe(nav);
    observer.observe(measureRow.value);
}

onMounted(() => {
    observe();
    measure();
});

onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
});

watch([() => props.tabs, () => props.activeTab, showTabBar], async () => {
    await nextTick();
    observe();
    measure();
});

// A menu item is a plain row, so it follows its tab's link by clicking the
// anchor it contains (keyboard selection fires `select` on the row, not the anchor).
// The anchor's click is stopped so it does not bubble back into the row and loop.
const menuLinkRows = new Map<string, HTMLElement>();

function setMenuLinkRow(value: string, element: unknown): void {
    if (element instanceof HTMLElement) {
        menuLinkRows.set(value, element);
    } else {
        menuLinkRows.delete(value);
    }
}

function followLink(value: string): void {
    menuLinkRows.get(value)?.querySelector('a')?.click();
}
</script>

<template>
    <div ref="rootRef" class="flex min-h-full flex-col" :style="frameStyle">
        <header class="bg-card px-6 pb-4 pt-5">
            <div class="flex flex-wrap items-start justify-between gap-4">
                <div :class="cn('flex min-w-[240px] flex-1 basis-[320px] gap-4', description ? 'items-start' : 'items-center')">
                    <div v-if="slots.avatar" class="shrink-0">
                        <slot name="avatar" />
                    </div>
                    <div class="flex min-w-0 flex-col gap-1.5">
                        <div class="flex flex-wrap items-center gap-2.5">
                            <h1 class="text-2xl font-bold leading-tight text-foreground">{{ title }}</h1>
                            <slot name="tags">
                                <Badge v-for="tag in tags" :key="tag.label" :intent="tag.intent">{{ tag.label }}</Badge>
                            </slot>
                        </div>
                        <div v-if="meta.length > 0" class="flex flex-wrap items-center gap-x-2 text-sm text-body">
                            <template v-for="(item, index) in meta" :key="item.label">
                                <span v-if="index > 0" aria-hidden="true" class="text-muted-foreground">·</span>
                                <component :is="LinkComponent" v-if="item.href" :href="item.href" class="text-body hover:underline">{{
                                    item.label
                                }}</component>
                                <span v-else>{{ item.label }}</span>
                            </template>
                        </div>
                        <p v-if="description" class="max-w-[80ch] text-pretty text-sm text-muted-foreground">{{ description }}</p>
                    </div>
                </div>
                <div v-if="hasActions" class="flex shrink-0 items-center gap-2">
                    <slot name="actions">
                        <EntityFrameActionButton v-for="action in secondaryActions" :key="action.label" :action="action" variant="outline" />
                        <EntityFrameActionButton v-if="primaryAction" :action="primaryAction" />
                    </slot>
                    <ActionMenu ux-decision="page-actions-placement.rest" :componentEnvironment="componentEnvironment" v-if="menuItems.length > 0" :items="menuItems" :label="menuLabel" />
                </div>
            </div>
            <div v-if="slots.notice" class="mt-4">
                <slot name="notice" />
            </div>
        </header>

        <div v-if="showTabBar" ref="tabBarRef" class="sticky top-0 z-30 border-b border-border bg-card px-6">
            <!-- The baseline is drawn on the full-width bar above, so the nav's own border is dropped. -->
            <HorizontalNavigation ref="navRef" :modelValue="activeTab" :ariaLabel="tabsLabel" class="border-b-0">
                <HorizontalNavigationOption
                    v-for="tab in shownTabs"
                    :key="tab.value"
                    :value="tab.value"
                    :href="tab.href"
                    :badge="countBadge(tab)"
                    class="shrink-0 whitespace-nowrap"
                >
                    {{ tab.label }}<slot name="tab" :tab="tab" />
                </HorizontalNavigationOption>
                <DropdownMenu :componentEnvironment="componentEnvironment" v-if="overflowTabs.length > 0" align="start">
                    <template #trigger>
                        <EntityFrameMoreTrigger :label="triggerLabel" :active="activeInOverflow" />
                    </template>
                    <MenuItem v-for="tab in overflowTabs" :key="tab.value" @select="followLink(tab.value)">
                        <span
                            :ref="element => setMenuLinkRow(tab.value, element)"
                            :class="
                                cn('pointer-events-none flex w-full items-center justify-between gap-4', tab.value === activeTab && 'font-semibold')
                            "
                        >
                            <component
                                :is="LinkComponent"
                                :href="tab.href"
                                tabindex="-1"
                                :aria-current="tab.value === activeTab ? 'true' : undefined"
                                @click.stop
                                >{{ tab.label }}</component
                            >
                            {{ ' ' }}
                            <span v-if="countBadge(tab) !== null" class="text-xs tabular-nums text-muted-foreground">{{ countBadge(tab) }}</span>
                        </span>
                    </MenuItem>
                </DropdownMenu>
            </HorizontalNavigation>

            <!-- Natural widths of every tab and both triggers, never seen or focused. -->
            <div
                ref="measureRow"
                aria-hidden="true"
                class="pointer-events-none invisible absolute start-6 top-0 flex h-0 w-max gap-1 overflow-hidden whitespace-nowrap"
            >
                <HorizontalNavigationOption
                    v-for="tab in tabs"
                    :key="tab.value"
                    :value="tab.value"
                    :href="tab.href"
                    :badge="countBadge(tab)"
                    tabindex="-1"
                    :data-measure="`tab:${tab.value}`"
                    class="shrink-0"
                >
                    {{ tab.label }}
                </HorizontalNavigationOption>
                <EntityFrameMoreTrigger :label="t('stock-entity-frame-more')" tabindex="-1" data-measure="more" />
                <EntityFrameMoreTrigger v-if="activeIndex >= 0" :label="tabs[activeIndex].label" tabindex="-1" data-measure="active-more" />
            </div>
        </div>

        <div :class="cn('flex flex-1 flex-col', !flushBody && 'gap-4 px-6 pb-12 pt-6')">
            <slot />
        </div>
    </div>
</template>
