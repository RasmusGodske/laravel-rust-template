<script setup lang="ts">
/**
 * Canonical CopyableCode pattern — a short machine value (a column key, a data
 * key, an ID) that copies itself when clicked.
 *
 * CopyButton is a labelled button next to a value; CopyableCode is the value
 * itself. At rest it reads as plain mono text; hover and keyboard focus reveal
 * a muted surface and a copy icon. After a copy the icon turns into a check and
 * a "Copied" tooltip shows for `feedbackMs`.
 *
 * When the browser refuses the clipboard write, the text itself is selected and
 * the tooltip tells the user which shortcut copies it, so the value can always
 * be copied.
 *
 * Click and Enter/Space do not propagate, so the value works inside a clickable
 * DataTable row without also activating the row. Other keys (Tab, Escape)
 * propagate as normal so focus movement and dialog dismissal keep working.
 *
 * Props:
 *   - `value`       — the copied string; also the visible text unless `label` is set
 *   - `label`       — optional visible text in place of `value`
 *   - `size`        — sm (11px, table cells) | md (12px, headers and panels); default md
 *   - `copiedLabel` — tooltip + announcement after a copy (default: 'Copied')
 *   - `feedbackMs`  — how long the feedback stays (default: 1200)
 *
 * Emits `copied(value)` after a successful copy and `error(err)` when the
 * clipboard write failed. Attributes fall through to the button.
 *
 * Clipboard access goes through the shared `design-system/lib/clipboard.ts`
 * (the same helper CopyButton uses).
 */
import { computed, onBeforeUnmount, ref } from 'vue';
import type { PropType } from 'vue';
import { Check, Copy } from 'lucide-vue-next';
import { Button as SdkButton } from '@ui-sdk/vue/button';
import { cn } from '@/stock-components/lib/cn';
import { manualCopyHint, writeToClipboard } from '@/stock-components/lib/clipboard';
import { Tooltip } from '@/stock-components/patterns/Tooltip';
import {
    copyableCodeBase,
    copyableCodeIcon,
    copyableCodeIconCopied,
    copyableCodeSizeClasses,
    copyableCodeText,
    type CopyableCodeSize,
} from './copyablecode.styles';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useTranslate } from '@/stock-components/lib/translations.generated';

export type { CopyableCodeSize } from './copyablecode.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    value: {
        type: String,
        required: true,
    },
    label: {
        type: String,
        default: undefined,
    },
    size: {
        type: String as PropType<CopyableCodeSize>,
        default: 'md',
    },
    copiedLabel: {
        type: String,
        default: 'Copied',
    },
    feedbackMs: {
        type: Number,
        default: 1200,
    },
});
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    copied: [value: string];
    error: [error: unknown];
}>();

type FeedbackState = 'idle' | 'copied' | 'failed';

const feedback = ref<FeedbackState>('idle');
const textElement = ref<HTMLElement | null>(null);
let resetTimer: ReturnType<typeof setTimeout> | null = null;

const feedbackMessage = computed(() => {
    if (feedback.value === 'copied') return props.copiedLabel;
    if (feedback.value === 'failed') return manualCopyHint();
    return '';
});

function showFeedback(state: FeedbackState): void {
    if (resetTimer !== null) clearTimeout(resetTimer);
    feedback.value = state;
    resetTimer = setTimeout(() => {
        feedback.value = 'idle';
        resetTimer = null;
    }, props.feedbackMs);
}

function selectText(): void {
    const selection = props.componentEnvironment.viewport?.ownerDocument.defaultView?.getSelection() ?? null;
    if (textElement.value === null || selection === null) return;
    selection.selectAllChildren(textElement.value);
}

async function copy(): Promise<void> {
    try {
        await writeToClipboard(props.value, props.componentEnvironment.viewport?.ownerDocument.defaultView);
    } catch (error) {
        selectText();
        showFeedback('failed');
        emit('error', error);
        return;
    }
    showFeedback('copied');
    emit('copied', props.value);
}

// The tooltip is feedback only: it opens when a copy finishes, never on hover,
// so hover/focus open requests from the tooltip are deliberately ignored.
function ignoreTooltipOpenRequest(): void {}

onBeforeUnmount(() => {
    if (resetTimer !== null) clearTimeout(resetTimer);
});
</script>

<template>
    <Tooltip
        :componentEnvironment="componentEnvironment"
        :content="feedbackMessage || copiedLabel"
        :open="feedback !== 'idle'"
        @update:open="ignoreTooltipOpenRequest"
    >
        <!-- The SDK's button is drawn as the native one below (its #render slot), so the click handlers the tooltip and
             this component each bring land on the element itself, where several can live, not on the SDK's one `onClick`. -->
        <SdkButton v-bind="{ ...$attrs }">
            <template #render="{ props: sdkProps }">
                <button
                    v-bind="sdkProps"
                    type="button"
                    :aria-label="t('stock-copyable-code-copy', { value })"
                    :class="cn(copyableCodeBase, copyableCodeSizeClasses[size])"
                    @click.stop="copy"
                    @keydown.enter.stop
                    @keydown.space.stop
                >
                    <span ref="textElement" :class="copyableCodeText">{{ label ?? value }}</span>
                    <Check v-if="feedback === 'copied'" :class="copyableCodeIconCopied" aria-hidden="true" />
                    <Copy v-else :class="copyableCodeIcon" aria-hidden="true" />
                </button>
            </template>
        </SdkButton>
    </Tooltip>
    <span class="sr-only" aria-live="polite">{{ feedbackMessage }}</span>
</template>
