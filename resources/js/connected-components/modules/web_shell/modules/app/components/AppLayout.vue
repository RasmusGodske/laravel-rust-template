<script setup lang="ts">
// The frame of every signed-in page: sidebar, header, breadcrumbs and the user menu. One instance lives across
// navigation (Inertia layout props), so a visit swaps only the page. Its data is the `shell` the app shell shares;
// the title and breadcrumbs come from the page that is shown.
import { usePage } from '@inertiajs/vue3';
import { Car, Circle, Settings } from 'lucide-vue-next';
import { computed, watch } from 'vue';
import { NavItem } from '@/stock-components/primitives/NavItem';
import { ToastRegion } from '@/stock-components/patterns/ToastRegion';
import { useToasts } from '@/stock-components/lib/toasts';
import UserAccountMenu from '@/connected-components/modules/identity/modules/user/components/UserAccountMenu.vue';
import { AppShell } from '@/stock-components/shells/AppShell';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useTranslate } from '@/domain-components/modules/web_shell/modules/app/generated/translations';
import type { Breadcrumb } from '@/domain-components/modules/web_shell/modules/breadcrumb/generated/pages';

// `titleInBar`: false on a page whose own header (an `IndexFrame`) says its name, so the top bar holds only the toggle (and a trail when there is one).
const props = withDefaults(defineProps<{ title: string; breadcrumbs: Breadcrumb[]; titleInBar?: boolean }>(), {
    titleInBar: true,
});

const page = usePage();
const environment = useComponentEnvironment();
const t = useTranslate(() => environment);
// What a person did and what came of it ("Saved.") is a toast in the corner, never a banner in the page (UX decision `action-feedback.worked`).
const toasts = useToasts();
// Watched by the props of each visit, not by the message: the same "Saved." twice in a row is two answers, and each is a toast.
watch(
    () => page.props,
    (props) => {
        const status = props.status;
        if (typeof status === 'string' && status !== '') toasts.show(status);
    },
    { immediate: true },
);
const icons = { car: Car, settings: Settings } as const;
/** The icon of a place in the navigation: the module that owns the place names it (the `icon` of its entry); this map is where the icon names a service uses meet components. */
const iconFor = (name: string) => icons[name as keyof typeof icons] ?? Circle;
const isActive = (href: string) =>
    page.url === href || page.url.startsWith(`${href}/`) || page.url.startsWith(`${href}?`);
const shell = computed(() => (page.props.shell?.kind === 'app' ? page.props.shell : null));
// A trail of one is only the page itself: where the page's own header says its name, the bar does not say it a second time (a phone showed it twice).
const trail = computed(() =>
    (props.titleInBar === false && props.breadcrumbs.length <= 1 ? [] : props.breadcrumbs).map((crumb) => ({
        name: crumb.label,
        link: crumb.href ?? undefined,
    })),
);
</script>

<template>
    <AppShell :component-environment="environment" :title="title" :title-in-bar="titleInBar" :breadcrumbs="trail">
        <template #logo>
            <div class="flex h-full items-center px-4 font-semibold tracking-tight text-foreground">
                {{ shell?.app_name }}
            </div>
        </template>
        <template #nav>
            <div class="flex flex-col gap-1 p-2">
                <NavItem
                    v-for="entry in shell?.navigation ?? []"
                    :key="entry.href"
                    :component-environment="environment"
                    :href="entry.href"
                    :active="isActive(entry.href)"
                    :tooltip="entry.label"
                >
                    <template #icon><component :is="iconFor(entry.icon)" /></template>
                    {{ entry.label }}
                </NavItem>
            </div>
        </template>
        <template #sidebar-footer>
            <UserAccountMenu v-if="shell" :person="shell.signed_in_as" />
        </template>
        <slot />
        <ToastRegion :component-environment="environment" :dismiss-label="t('web-shell-app-layout-close-notice')" />
    </AppShell>
</template>
