<script setup lang="ts">
/**
 * AppShell — the canonical desktop page FRAME (shells/ tier; see ADR 001). The
 * chrome 78 pages render inside, expressed as pure props + slots: a collapsible
 * sidebar (logo, nav, footer) and a topbar (sidebar toggle, breadcrumbs,
 * page-specific actions) wrapping the page content.
 *
 * Props (uniform topbar parts):
 *   - title       page title; the trailing breadcrumb when no `breadcrumbs` given.
 *   - breadcrumbs? the breadcrumb trail ({ name, link? }[]); uniform data.
 *   - fillHeight? height-constrain the content so children can claim/scroll it.
 *   - fullWidth?  opt out of the shell's default content padding (edge-to-edge).
 *                 Default false: AppShell applies `pt-4 mx-3 sm:mx-5 lg:mx-9` around
 *                 the default slot so content is legible with zero consumer props —
 *                 this is what a host with no other layout (e.g. Claude Design) gets
 *                 for free. Pass `fullWidth` to render the content region edge-to-edge.
 *
 * Slots:
 *   - #banner          optional full-width region rendered ABOVE the sidebar+content
 *                      frame; reserves its own height so the frame sits below it with
 *                      no overlap (compose a <Banner> primitive here).
 *   - #logo            the sidebar header brand region. Canonical filling is a plain
 *                      wordmark:
 *                      `<div class="flex h-full items-center px-4 font-semibold tracking-tight text-foreground">Acme</div>`
 *                      — no icon tiles, gradients, or custom marks; text only.
 *   - #nav             the sidebar navigation (the nav vocabulary).
 *   - #sidebar-footer  the sidebar footer region (org switcher, user menu).
 *   - #topbar-actions  page-specific buttons on the right of the topbar.
 *   - default          the page content. Padded by default (`pt-4 mx-3 sm:mx-5
 *                      lg:mx-9`, see `fullWidth`).
 */
import type { PropType } from 'vue';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarProvider } from '@/stock-components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/stock-components/ui/tooltip';
import AppShellBreadcrumbs, { type Breadcrumb } from './AppShellBreadcrumbs.vue';
import AppShellSidebarToggle from './AppShellSidebarToggle.vue';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/generated';

export type { Breadcrumb } from './AppShellBreadcrumbs.vue';

const props = defineProps({
    /** The environment this component is shown in (viewport, input, clock, locale): everything it would otherwise ask the browser. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    title: {
        type: String,
        required: true,
    },
    breadcrumbs: {
        type: Array as PropType<Breadcrumb[]>,
        default: () => [],
    },
    fillHeight: {
        type: Boolean,
        default: false,
    },
    /**
     * Whether the top bar shows the title when no `breadcrumbs` are given. A page whose own header says its name (an
     * IndexFrame) passes false so the name reads once; the bar then holds only the toggle, and a trail when there is one.
     */
    titleInBar: {
        type: Boolean,
        default: true,
    },
    fullWidth: {
        type: Boolean,
        default: false,
    },
    /**
     * Drop the default content padding below the `sm` breakpoint only (a phone-sized window), keeping it from `sm`
     * up: for a page whose own design runs edge to edge on a phone. Ignored when `fullWidth` is set.
     */
    edgeToEdgeOnPhone: {
        type: Boolean,
        default: false,
    },
});
const t = useTranslate(() => props.componentEnvironment);

</script>

<template>
    <div class="flex flex-col h-screen overflow-hidden m-0">
        <div v-if="$slots.banner" class="w-full shrink-0">
            <slot name="banner" />
        </div>
        <!--
            transform-gpu (translateZ(0)) makes this div a CSS containing block
            for position:fixed descendants. The shadcn desktop sidebar is
            `fixed inset-y-0 h-svh`, so without a containing block it anchors
            to the viewport and paints over the #banner region. With this div as
            the containing block the sidebar's inset-y-0 resolves against the
            frame (which starts below the banner) rather than the viewport.
            h-full on <Sidebar :componentEnvironment="componentEnvironment"> overrides h-svh so the sidebar fills the frame
            height, not the full viewport height.

            No-banner case: the frame equals full viewport height (flex-1 in a
            h-screen column with nothing else), so the sidebar's h-full ==
            h-svh == unchanged behaviour.

            Mobile sidebar: uses shadcn's Sheet (teleported to document.body),
            which is outside this containing block — unaffected.
        -->
        <div class="flex-1 min-h-0 w-full bg-background-app overflow-hidden transform-gpu">
            <SidebarProvider class="h-full min-h-0">
                <Sidebar :componentEnvironment="componentEnvironment" variant="inset" collapsible="icon" class="m-0 p-0 h-full">
                    <SidebarHeader class="h-16 border-b border-border p-0">
                        <slot name="logo" />
                    </SidebarHeader>
                    <SidebarContent class="ms-2">
                        <nav :aria-label="t('stock-app-shell-main-navigation')">
                            <slot name="nav" />
                        </nav>
                    </SidebarContent>
                    <SidebarFooter class="ms-2 group-data-[collapsible=icon]:ms-0">
                        <slot name="sidebar-footer" />
                    </SidebarFooter>
                </Sidebar>

                <SidebarInset
                    class="h-full relative z-20 border-s border-border flex-1 flex flex-col overflow-hidden bg-background-app rounded-none! m-0! shadow-none!"
                >
                    <div class="flex-1 grid grid-cols-1 grid-rows-[auto_1fr] h-full">
                        <header class="w-full h-16 block border-b border-border bg-white overflow-hidden relative z-40">
                            <div class="h-full relative px-6">
                                <div class="h-full flex w-full items-center gap-3">
                                    <Tooltip :delayDuration="2000">
                                        <TooltipTrigger asChild>
                                            <AppShellSidebarToggle />
                                        </TooltipTrigger>
                                        <TooltipContent :componentEnvironment="componentEnvironment" side="bottom">
                                            <span>{{ t('stock-app-shell-toggle-sidebar') }}</span>
                                        </TooltipContent>
                                    </Tooltip>
                                    <AppShellBreadcrumbs v-if="titleInBar || breadcrumbs.length > 0" :crumbs="breadcrumbs" :fallbackTitle="title" class="flex-1 min-w-0" />
                                    <div v-else class="flex-1" />
                                    <div v-if="$slots['topbar-actions']" class="flex items-center gap-2 shrink-0">
                                        <slot name="topbar-actions" />
                                    </div>
                                </div>
                            </div>
                        </header>
                        <!--
                            Content region — a neutral scroll container. The shell
                            applies default content padding (legible by default; see
                            `fullWidth`) but imposes no headers: those are page
                            concerns the Connected wrapper composes into this slot
                            (so every page keeps full control of its content DOM).
                            `fillHeight` is the other frame-level affordance: it
                            height-constrains the region so children using flex-1 /
                            h-full claim and scroll the remaining space.
                        -->
                        <div class="h-full bg-background-app overflow-auto">
                            <main id="content" :class="fillHeight ? 'flex flex-col h-full min-h-0' : 'h-full'">
                                <div
                                    :class="[
                                        'flex flex-col',
                                        fillHeight ? 'h-full min-h-0' : '',
                                        fullWidth ? '' : edgeToEdgeOnPhone ? 'sm:pt-4 sm:mx-5 lg:mx-9' : 'pt-4 mx-3 sm:mx-5 lg:mx-9',
                                    ]"
                                >
                                    <slot />
                                </div>
                            </main>
                        </div>
                    </div>
                </SidebarInset>
            </SidebarProvider>
        </div>
    </div>
</template>
