<script setup lang="ts">
// The frame of the administration pages: the admin navigation, and the account menu at the foot of the sidebar with a way back to the app as an entry of it. One instance lives across
// navigation; its data is the `shell` the admin shell shares.
import { Link, router, usePage } from '@inertiajs/vue3';
import { ArrowLeft } from 'lucide-vue-next';
import { computed } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import { AppShell } from '@/stock-components/shells/AppShell';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { index as cars } from '@/domain-components/modules/car/generated/actions/handlers/web';
import UserAccountMenu from '@/connected-components/modules/identity/modules/user/components/UserAccountMenu.vue';
import type { Breadcrumb } from '@/domain-components/modules/web_shell/modules/breadcrumb/generated/pages';

import { useTranslate } from '@/domain-components/modules/web_shell/modules/admin/generated/translations';

const props = withDefaults(
    defineProps<{
        title: string;
        breadcrumbs: Breadcrumb[];
        /** False on a page whose own header (an IndexFrame) says its name: the top bar then holds only the toggle and a trail when there is one. */
        titleInBar?: boolean;
    }>(),
    { titleInBar: true },
);
const t = useTranslate(() => environment);

const page = usePage();
const environment = useComponentEnvironment();
const shell = computed(() => (page.props.shell?.kind === 'admin' ? page.props.shell : null));
const trail = computed(() => props.breadcrumbs.map((crumb) => ({ name: crumb.label, link: crumb.href ?? undefined })));
</script>

<template>
    <AppShell :component-environment="environment" :title="title" :title-in-bar="titleInBar" :breadcrumbs="trail">
        <template #logo>
            <div class="flex h-full items-center px-4 font-semibold tracking-tight text-foreground">
                {{ t('web-shell-admin-admin-layout-administration', { app: shell?.app_name ?? '' }) }}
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
            <UserAccountMenu
                v-if="shell"
                :person="shell.signed_in_as"
                :offer-administration="false"
                :extra-entries="[
                    { id: 'back-to-the-app', label: t('web-shell-admin-layout-back-to-the-app'), icon: ArrowLeft },
                ]"
                @choose="(id) => id === 'back-to-the-app' && router.visit(cars())"
            />
        </template>
        <Banner v-if="page.props.status" intent="info" class="mb-4">{{ page.props.status }}</Banner>
        <slot />
    </AppShell>
</template>
