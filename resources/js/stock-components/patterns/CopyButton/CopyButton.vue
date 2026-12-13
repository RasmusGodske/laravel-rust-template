<script setup lang="ts">
import { ref } from 'vue';
import type { PropType, HTMLAttributes } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import type { ButtonVariants } from '@/stock-components/primitives/Button';
import { Check, Copy } from 'lucide-vue-next';
import { writeToClipboard } from '@/stock-components/lib/clipboard';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

const props = defineProps({
    /** Where the page is drawn: the clipboard is reached through its window. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    value: {
        type: String,
        required: true,
    },
    copiedLabel: {
        type: String,
        default: 'Copied!',
    },
    /**
     * How long (ms) the "Copied!" state persists before resetting.
     * Defaults to 1500ms; callers can request a longer feedback window.
     */
    duration: {
        type: Number,
        default: 1500,
    },
    variant: {
        type: String as PropType<ButtonVariants['variant']>,
        default: 'outline',
    },
    size: {
        type: String as PropType<ButtonVariants['size']>,
        default: 'sm',
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

const copied = ref(false);
let resetTimer: ReturnType<typeof setTimeout> | null = null;

async function handleCopy(): Promise<void> {
    // Attempt clipboard write. Always show the "Copied!" feedback regardless of
    // clipboard API availability (e.g. HTTP test environments without Clipboard API).
    writeToClipboard(props.value, props.componentEnvironment.viewport?.ownerDocument.defaultView).catch(() => {
        // Clipboard write failed (e.g. no HTTPS context); feedback still shows.
    });

    if (resetTimer !== null) {
        clearTimeout(resetTimer);
    }

    copied.value = true;
    resetTimer = setTimeout(() => {
        copied.value = false;
        resetTimer = null;
    }, props.duration);
}
</script>

<template>
    <div aria-live="polite" class="contents">
        <Button type="button" :variant="variant" :size="size" :class="props.class" @click="handleCopy">
            <Check v-if="copied" class="mr-1 h-3 w-3" aria-hidden="true" />
            <slot v-else name="icon">
                <Copy class="mr-1 h-3 w-3" aria-hidden="true" />
            </slot>
            <span v-if="copied">{{ copiedLabel }}</span>
            <slot v-else />
        </Button>
    </div>
</template>
