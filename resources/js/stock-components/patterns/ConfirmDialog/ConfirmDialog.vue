<script setup lang="ts">
import type { HTMLAttributes, PropType } from 'vue';
import { computed, ref, useSlots } from 'vue';
import MarkdownIt from 'markdown-it';
import { AlertDialog, AlertDialogBackdrop, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@ui-sdk/vue/alert-dialog';
import { Button } from '@/stock-components/primitives/Button';
import { ModalClose } from '@/stock-components/primitives/Modal';
import { cn } from '@/stock-components/lib/cn';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { SituationsAnsweredBy } from '@/stock-components/ux-decisions';


/**
 * The confirm dialog, built on the UI SDK's alert dialog. It is used in the page's own template and nowhere else:
 *
 *     <ConfirmDialog v-model:open="deleteOpen" destructive title="Delete this?" @confirm="remove" />
 *
 * Two optional extras exist for confirms that always had them: `closable` (a close X in the corner, which answers like
 * Cancel) and the `#confirmIcon` slot (an icon before the Confirm label).
 *
 * `@confirm` (the `onConfirm` prop) is the page's handler. It may return nothing or a promise. While it runs both buttons
 * are disabled and Confirm shows its loading state. When it settles the dialog closes; when it throws or rejects, the dialog
 * stays open so the person can retry or cancel.
 */

defineOptions({
    // The root is a portal; the attributes the page gives are not applied to it.
    inheritAttrs: false,
});

const props = defineProps({
    /** The UX decision this component is the answer to (the list: `ux-decisions/uxDecisions.ts`); it accepts only the situations it answers. */
    uxDecision: {
        type: String as PropType<SituationsAnsweredBy<'confirmation-dialog' | 'confirmation-dialog-with-consequences'>>,
        required: true,
    },
    /** Where the dialog opens: into `componentEnvironment.viewport`, sized against it. Required: a dialog never guesses what it is shown on. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    title: {
        type: String,
        default: undefined,
    },
    description: {
        type: String,
        default: undefined,
    },
    markdown: {
        type: String,
        default: undefined,
    },
    confirmLabel: {
        type: String,
        default: 'Confirm',
    },
    cancelLabel: {
        type: String,
        default: 'Cancel',
    },
    destructive: {
        type: Boolean,
        default: false,
    },
    loading: {
        type: Boolean,
        default: false,
    },
    /** A close X in the corner, which answers like Cancel. For the few confirms that always had one. */
    closable: {
        type: Boolean,
        default: false,
    },
    contentClass: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
    /** The page's handler for Confirm; a promise keeps the dialog busy until it settles. */
    onConfirm: {
        type: Function as PropType<(event: MouseEvent) => unknown>,
        default: undefined,
    },
});

const open = defineModel<boolean>('open', { default: false });

const emit = defineEmits<{
    cancel: [];
}>();

const slots = useSlots();
const isProcessing = ref(false);

const md = new MarkdownIt({ html: false });

const renderedMarkdown = computed(() => (props.markdown ? md.renderInline(props.markdown) : ''));

// Body-mode precedence: slot > markdown > description > none.
const bodyMode = computed<'slot' | 'markdown' | 'description' | 'none'>(() => {
    if (slots.default) return 'slot';
    if (props.markdown) return 'markdown';
    if (props.description) return 'description';
    return 'none';
});

const isBusy = computed(() => isProcessing.value || props.loading);

const confirmVariant = computed(() => (props.destructive ? 'destructive' : 'default'));

// Escape and the like arrive here; while the handler runs the dialog cannot be dismissed.
const handleOpenUpdate = (next: boolean) => {
    if (!next && isBusy.value) return;
    if (!next) emit('cancel');
    open.value = next;
};

const handleCancelClick = () => {
    if (isBusy.value) return;
    emit('cancel');
    open.value = false;
};

const handleConfirmClick = async (event: MouseEvent): Promise<void> => {
    if (isBusy.value) return;

    if (!props.onConfirm) {
        open.value = false;
        return;
    }

    isProcessing.value = true;
    try {
        await props.onConfirm(event);
        open.value = false;
    } catch (error) {
        // The dialog stays open so the person can retry or cancel; the failure is reported, never swallowed.
        console.error("The confirm dialog's handler failed:", error);
    } finally {
        isProcessing.value = false;
    }
};
</script>

<template>
    <AlertDialog :open="open" @update:open="handleOpenUpdate">
        <Teleport v-if="componentEnvironment.viewport !== null" :to="componentEnvironment.viewport">
            <AlertDialogBackdrop
                class="pointer-events-auto fixed inset-0 z-modal bg-black/80 transition-opacity duration-200 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
            />
            <AlertDialogContent
                :data-ux-decision="props.uxDecision"
                inline
                data-slot="alert-dialog-content"
                :class="
                    cn(
                        'pointer-events-auto fixed top-[50%] left-[50%] z-modal grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border bg-background p-6 shadow-lg duration-200 transition data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 @min-[640px]:max-w-lg',
                        contentClass,
                    )
                "
            >
                <ModalClose v-if="closable" look="corner" @close="handleCancelClick" />
                <div data-slot="alert-dialog-header" class="flex flex-col gap-2 text-center @min-[640px]:text-start">
                    <AlertDialogTitle data-slot="alert-dialog-title" class="text-lg font-semibold">
                        <slot name="title">{{ title }}</slot>
                    </AlertDialogTitle>

                    <AlertDialogDescription
                        v-if="bodyMode === 'description'"
                        data-slot="alert-dialog-description"
                        class="text-muted-foreground text-sm"
                    >
                        {{ description }}
                    </AlertDialogDescription>
                    <AlertDialogDescription
                        v-else-if="bodyMode === 'markdown'"
                        data-slot="alert-dialog-description"
                        class="text-muted-foreground text-sm"
                    >
                        <!-- eslint-disable-next-line vue/no-v-html -- Sanitized markdown-it output (html:false), not raw user input -->
                        <span v-html="renderedMarkdown" />
                    </AlertDialogDescription>
                </div>

                <div v-if="bodyMode === 'slot'">
                    <slot />
                </div>

                <div data-slot="alert-dialog-footer" class="flex flex-col-reverse gap-2 @min-[640px]:flex-row @min-[640px]:justify-end">
                    <Button variant="outline" :disabled="isBusy" data-testid="confirm-dialog--cancel" @click="handleCancelClick">
                        {{ cancelLabel }}
                    </Button>
                    <Button :variant="confirmVariant" :loading="isBusy" data-testid="confirm-dialog--confirm" @click="handleConfirmClick">
                        <slot name="confirmIcon" />
                        {{ confirmLabel }}
                    </Button>
                </div>
            </AlertDialogContent>
        </Teleport>
    </AlertDialog>
</template>
