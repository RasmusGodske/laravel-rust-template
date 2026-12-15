<script setup lang="ts">
// The frame of the administration pages: the admin navigation and a way back to the app. One instance lives across
// navigation; its data is the `shell` the admin shell shares.
import { Link, router, usePage } from '@inertiajs/vue3';
import { computed } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { AppShell } from '@/stock-components/shells/AppShell';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { index as cars } from '@/domain-components/modules/car/generated/actions/handlers/web';
import { signOut } from '@/domain-components/modules/identity/modules/authentication/generated/actions/handlers/web';
import type { Breadcrumb } from '@/domain-components/modules/web_shell/modules/breadcrumb/generated/pages';

import { useTranslate } from '@/domain-components/modules/web_shell/modules/admin/generated/translations';

const props = defineProps<{ title: string; breadcrumbs: Breadcrumb[] }>();
const t = useTranslate(() => environment);

const page = usePage();
const environment = useComponentEnvironment();
const shell = computed(() => (page.props.shell?.kind === 'admin' ? page.props.shell : null));
const trail = computed(() => props.breadcrumbs.map((crumb) => ({ name: crumb.label, link: crumb.href ?? undefined })));
</script>

<template>
    <AppShell :component-environment="environment" :title="title" :breadcrumbs="trail">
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
            <div v-if="shell" class="flex flex-col gap-2 p-3">
                <p class="truncate text-sm font-medium text-foreground">{{ shell.signed_in_as.name }}</p>
                <Link :href="cars()" class="text-sm text-foreground hover:underline">{{
                    t('web-shell-admin-layout-back-to-the-app')
                }}</Link>
                <Button variant="outline" size="sm" @click="router.visit(signOut())">{{
                    t('web-shell-admin-layout-sign-out')
                }}</Button>
            </div>
        </template>
        <Banner v-if="page.props.status" intent="info" class="mb-4">{{ page.props.status }}</Banner>
        <slot />
    </AppShell>
</template>
