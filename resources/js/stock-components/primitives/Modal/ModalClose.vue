<script setup lang="ts">
/**
 * The close button of a Modal (the X). It is the
 * UI SDK's button drawn with the classes the dialog's own close button had.
 *
 * `corner` is the X in the corner of the centred dialog, `scroll` the X of the page-scrolling one, `header` the X
 * beside a custom header.
 */
import type { PropType } from 'vue';
import { X } from 'lucide-vue-next';
import { Button as SdkButton } from '@ui-sdk/vue/button';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

type CloseLook = 'corner' | 'scroll' | 'header';

defineProps({
    look: { type: String as PropType<CloseLook>, required: true },
});

const emit = defineEmits<{
    close: [];
}>();

/** A press of the X: the holder closes the dialog in `@close`. */
function pressClose(): void {
    emit('close');
}

const CLASSES: Record<CloseLook, string> = {
    corner: "ring-offset-background focus:ring-ring data-[open]:bg-accent data-[open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    scroll: 'absolute top-4 right-4 p-0.5 transition-colors rounded-md hover:bg-secondary',
    header: "shrink-0 rounded-xs opacity-70 hover:opacity-100 transition-opacity focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 ring-offset-background disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
};

const t = useInjectedTranslate();
</script>

<template>
    <SdkButton type="button" :class="CLASSES[look]" :onClick="pressClose">
        <X :class="look === 'scroll' ? 'w-4 h-4' : undefined" />
        <span class="sr-only">{{ t('stock-modal-close-close') }}</span>
    </SdkButton>
</template>
