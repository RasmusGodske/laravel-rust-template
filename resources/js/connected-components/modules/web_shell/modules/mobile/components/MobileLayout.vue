<script setup lang="ts">
// The frame of the phone's pages: a title bar, the page, and a tab bar at the bottom. It serves the public and the
// signed-in part of the mobile area, so the person may be missing. One instance lives across navigation.
import { Link, router, usePage } from '@inertiajs/vue3';
import { computed } from 'vue';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { mobileSignOut } from '@/domain-components/modules/identity/modules/authentication/generated/actions/handlers/web';

import { useTranslate } from '@/domain-components/modules/web_shell/modules/mobile/generated/translations';

const props = defineProps<{ title: string }>();
const environment = useComponentEnvironment();
const t = useTranslate(() => environment);

const page = usePage();
const shell = computed(() => (page.props.shell?.kind === 'mobile' ? page.props.shell : null));
</script>

<template>
    <div class="flex min-h-screen flex-col bg-background text-foreground">
        <header class="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h1 class="truncate text-base font-semibold">{{ title }}</h1>
            <Button v-if="shell?.signed_in_as" variant="ghost" size="sm" @click="router.visit(mobileSignOut())">
                {{ t('web-shell-mobile-layout-sign-out') }}
            </Button>
        </header>
        <Banner v-if="page.props.status" intent="info" class="m-4">{{ page.props.status }}</Banner>
        <main class="flex-1 overflow-y-auto px-4 py-4">
            <slot />
        </main>
        <nav v-if="shell?.signed_in_as" class="flex border-t border-border">
            <Link
                v-for="tab in shell.tabs"
                :key="tab.href"
                :href="tab.href"
                class="flex-1 px-3 py-3 text-center text-sm text-foreground hover:bg-accent"
            >
                {{ tab.label }}
            </Link>
        </nav>
    </div>
</template>
