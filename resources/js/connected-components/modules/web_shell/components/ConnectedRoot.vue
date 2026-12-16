<script setup lang="ts">
// The one place the browser is read for the pure components: viewport, input, clock, locale and location.
// It builds the environment root every pure component reads, and hands them the app's SPA link.
import { Link, usePage } from '@inertiajs/vue3';
import { computed, provide } from 'vue';
import { ComponentEnvironmentRoot } from '@/stock-components/primitives/ComponentEnvironmentRoot';
import { DesignSystemLinkKey } from '@/stock-components/lib/link';
import { collectSources, createTranslator } from '@/stock-components/lib/translate';
import * as stockTranslations from '@/stock-components/lib/generated';
import { browserLocale, browserTimeZone, pointerKind, useClock } from './environment';

// Every module's own texts, found where the generator puts them: one Fluent source per module and language.
const moduleTranslations = import.meta.glob<{ translationSources: Record<string, string> }>(
    '@/domain-components/modules/**/generated/translations.ts',
    { eager: true },
);
const sources = collectSources({ ...moduleTranslations, stock: stockTranslations });

provide(DesignSystemLinkKey, Link);

const props = defineProps<{
    /** The language of the first page, from the page the server rendered: the root is drawn before Inertia has set the page. */
    initialLocale?: string;
}>();

const page = usePage();
const now = useClock();
// The server decides the language of the request (the person's setting, then the browser's, then the app's default).
const locale = computed(
    () => (page.props as { language?: string } | undefined)?.language ?? props.initialLocale ?? browserLocale(),
);
const translate = computed(() => createTranslator(locale.value, sources));
const location = computed(() => {
    const url = new URL(page.url ?? '/', 'http://localhost');
    return { path: url.pathname, query: Object.fromEntries(url.searchParams) };
});
</script>

<template>
    <ComponentEnvironmentRoot
        placement="layer"
        :input="pointerKind()"
        :locale="locale"
        :translate="translate"
        :time-zone="browserTimeZone()"
        :now="now"
        :location="location"
    >
        <slot />
    </ComponentEnvironmentRoot>
</template>
