<script setup lang="ts">
// The frame of every signed-in page: sidebar, header, breadcrumbs and the user menu. One instance lives across
// navigation (Inertia layout props), so a visit swaps only the page. Its data is the `shell` the app shell shares;
// the title and breadcrumbs come from the page that is shown.
import { Link, usePage } from '@inertiajs/vue3';
import { computed } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import UserAccountMenu from '@/connected-components/modules/identity/modules/user/components/UserAccountMenu.vue';
import { AppShell } from '@/stock-components/shells/AppShell';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { Breadcrumb } from '@/domain-components/modules/web_shell/modules/breadcrumb/generated/pages';

// `titleInBar`: false on a page whose own header (an `IndexFrame`) says its name, so the top bar holds only the toggle (and a trail when there is one).
const props = withDefaults(defineProps<{ title: string; breadcrumbs: Breadcrumb[]; titleInBar?: boolean }>(), {
    titleInBar: true,
});

const page = usePage();
const environment = useComponentEnvironment();
const shell = computed(() => (page.props.shell?.kind === 'app' ? page.props.shell : null));
const trail = computed(() => props.breadcrumbs.map((crumb) => ({ name: crumb.label, link: crumb.href ?? undefined })));
</script>

<template>
    <AppShell :component-environment="environment" :title="title" :title-in-bar="titleInBar" :breadcrumbs="trail">
        <template #logo>
            <div class="flex h-full items-center px-4 font-semibold tracking-tight text-foreground">
                {{ shell?.app_name }}
            </div>
        </template>
        <template #nav>
            <nav class="flex flex-col gap-1 p-2">
                <Link
                    v-for="entry in shell?.navigation ?? []"
                    :key="entry.href"
                    :href="entry.href"
                    class="rounded-md px-3 py-2 text-sm text-foreground hover:bg-accent"
                >
                    {{ entry.label }}
                </Link>
            </nav>
        </template>
        <template #sidebar-footer>
            <UserAccountMenu v-if="shell" :person="shell.signed_in_as" />
        </template>
        <Banner v-if="page.props.status" intent="info" class="mb-4">{{ page.props.status }}</Banner>
        <slot />
    </AppShell>
</template>
