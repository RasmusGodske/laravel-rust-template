<script setup lang="ts">
import type { PropType } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import GoogleMark from './_components/GoogleMark.vue';
import MicrosoftMark from './_components/MicrosoftMark.vue';
import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

const t = useInjectedTranslate();

defineProps({
    /** The identity provider the person signs in with. */
    provider: { type: String as PropType<'google' | 'microsoft'>, required: true },
    /** The provider's sign-in address on the app's own server; followed with a full page load, not an app visit. */
    href: { type: String, required: true },
});
</script>

<template>
    <Button asChild variant="outline" size="lg" class="w-full gap-2.5 bg-white font-semibold hover:bg-muted">
        <a :href="href">
            <GoogleMark v-if="provider === 'google'" class="size-[18px] shrink-0" />
            <MicrosoftMark v-else class="size-[18px] shrink-0" />
            <span>{{ provider === 'google' ? t('stock-provider-sign-in-button-google') : t('stock-provider-sign-in-button-microsoft') }}</span>
        </a>
    </Button>
</template>
