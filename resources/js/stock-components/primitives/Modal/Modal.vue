<script setup lang="ts">
import type { HTMLAttributes, PropType, VNode } from 'vue';
import { computed, useSlots } from 'vue';
import { Dialog, DialogBackdrop, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@ui-sdk/vue/dialog';
import { CircleX } from 'lucide-vue-next';
import { Button } from '@/stock-components/primitives/Button';
import ModalClose from './ModalClose.vue';
import { cloneSdkTrigger } from '@/stock-components/lib/cloneSdkTrigger';
import { cn } from '@/stock-components/lib/cn';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
type ModalScroll = 'body' | 'page';
/** Where the modal sits: centered over the page, or as a panel down the right edge of the page (a form that stays beside what it edits). */
type ModalPlacement = 'center' | 'side';

const props = defineProps({
    title: {
        type: String,
        default: undefined,
    },
    description: {
        type: String,
        default: undefined,
    },
    srOnlyDescription: {
        type: String,
        default: undefined,
    },
    size: {
        type: String as PropType<ModalSize>,
        default: 'md',
    },
    placement: {
        type: String as PropType<ModalPlacement>,
        default: 'center',
    },
    scroll: {
        type: String as PropType<ModalScroll>,
        default: 'body',
    },
    closeOnEscape: {
        type: Boolean,
        default: true,
    },
    closeOnInteractOutside: {
        type: Boolean,
        default: true,
    },
    hideClose: {
        type: Boolean,
        default: false,
    },
    closeable: {
        type: Boolean,
        default: true,
    },
    contentClass: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
    /**
     * Where the dialog opens: it renders into `componentEnvironment.viewport` and sizes against it, so a dialog inside a
     * preview stays inside the preview. Required: a dialog never guesses what it is shown on.
     */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
});
const t = useTranslate(() => props.componentEnvironment);


const open = defineModel<boolean>({ default: false });

// Each preset carries BOTH the unprefixed cap and its container-query twin: the dialog's base classes ship the twin, and an
// unprefixed `max-w-md` alone would lose to it at 640px and wider, so the size prop would be dead on a desktop.
// The `@min-[640px]` twin is the container query of the viewport the dialog sits in (the base classes ship it).
const SIZE_CLASSES: Record<ModalSize, string> = {
    sm: 'max-w-md @min-[640px]:max-w-md',
    md: 'max-w-lg @min-[640px]:max-w-lg',
    lg: 'max-w-2xl @min-[640px]:max-w-2xl',
    xl: 'max-w-4xl @min-[640px]:max-w-4xl',
    '2xl': 'max-w-6xl @min-[640px]:max-w-6xl',
    full: 'max-w-[90%] @min-[640px]:max-w-[90%] max-h-[90%]',
};

const slots = useSlots();

const isSide = computed(() => props.placement === 'side');
const isModal = computed(() => !isSide.value && open.value);
// Over the whole window (the app) a modal dialog locks the page's scrolling and makes the page inert, as it always did;
// inside a preview only focus is trapped, so the page around the preview stays usable.
const dialogModality = computed(() => (!isModal.value ? false : props.componentEnvironment.viewportCoversWindow ? true : 'trap-focus'));
const isPageScroll = computed(() => !isSide.value && props.scroll === 'page');

// The dialog's own classes, as the dialog has always drawn them (the animations are the SDK's `data-open`/`data-closed`).
const ANIMATION = 'data-[open]:animate-in data-[closed]:animate-out data-[closed]:fade-out-0 data-[open]:fade-in-0';
const CENTER_CLASSES = `bg-background ${ANIMATION} data-[closed]:zoom-out-95 data-[open]:zoom-in-95 pointer-events-auto fixed top-[50%] left-[50%] z-modal grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg duration-200 @min-[640px]:max-w-lg`;
// A page-scrolling dialog is a card inside a full-window scroller (the dim layer is the scroller, as it was).
const SCROLLER_CLASSES = `pointer-events-auto fixed inset-0 z-modal grid place-items-center overflow-y-auto bg-black/80 ${ANIMATION}`;
const SCROLL_CARD_CLASSES =
    'relative z-modal grid w-full max-w-lg my-8 gap-4 border border-border bg-background p-6 shadow-lg duration-200 @min-[640px]:rounded-lg @min-[768px]:w-full';
// The side panel: fixed down the right edge, a blue gradient header with the title and a close button, a scrolling body
// and a footer for the buttons. The page behind stays usable, so there is no overlay and nothing traps focus.
const SIDE_CLASSES = `${ANIMATION} pointer-events-auto fixed top-0 right-0 left-auto z-modal flex h-full w-96 max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 border-l-2 border-blue bg-white p-0 shadow-sm duration-500 @min-[640px]:max-w-none data-[open]:slide-in-from-right data-[closed]:slide-out-to-right data-[open]:zoom-in-100 data-[closed]:zoom-out-100`;

const mergedContentClass = computed(() => cn(SIZE_CLASSES[props.size], 'w-full', props.contentClass));

// The centred dialog has the X in its corner, except with a custom header (which has its own) or when the page hid it.
const showCornerClose = computed(() => !slots.header && (props.scroll === 'page' || !props.hideClose));

const bodyScrollClass = computed(() => (props.scroll === 'body' ? 'overflow-y-auto' : undefined));

/**
 * Whether the dialog may be closed from outside it. Escape and a press on the dim layer are the page's to allow
 * (`closeOnEscape`, `closeOnInteractOutside`); a dialog that is not `closeable` has no way out but the page's own buttons.
 * The side panel never closes from a press outside it: the page behind stays usable.
 */
function onOpenChange(next: boolean, details: { reason?: string; cancel?: () => void }): void {
    if (
        !next &&
        (!props.closeable ||
            (details.reason === 'escape-key' && !props.closeOnEscape) ||
            (details.reason === 'outside-press' && (!props.closeOnInteractOutside || isSide.value)))
    ) {
        details.cancel?.();
        return;
    }
    open.value = next;
}

// A press on the dim layer of a page-scrolling dialog: the scroller holds the card, so the press is "inside" the dialog for the SDK.
function onScrollerPress(event: MouseEvent): void {
    if (event.target !== event.currentTarget || !props.closeable || !props.closeOnInteractOutside) return;
    open.value = false;
}

// The trigger is the element the page gives, as it always was.
function renderTrigger(sdkProps: Record<string, unknown>): VNode | null {
    return cloneSdkTrigger(slots.trigger?.() ?? [], sdkProps, {});
}
const TriggerNode = (nodeProps: { sdkProps: Record<string, unknown> }) => renderTrigger(nodeProps.sdkProps);
</script>

<template>
    <Dialog :open="open" :modal="dialogModality" :dismissible="true" :closeOnOutsidePress="!isSide" @open-change="onOpenChange">
        <DialogTrigger v-if="$slots.trigger">
            <template #render="{ props: sdkProps }">
                <TriggerNode :sdkProps="sdkProps" />
            </template>
        </DialogTrigger>

        <!-- The backdrop and the panel open inside the viewport (inline keeps them where they are rendered, the teleport puts that in the viewport). -->
        <Teleport v-if="componentEnvironment.viewport !== null" :to="componentEnvironment.viewport">
            <DialogBackdrop v-if="!isSide && !isPageScroll" :class="`${ANIMATION} pointer-events-auto fixed inset-0 z-modal bg-black/80`" />

            <!-- The side panel -->
            <DialogContent v-if="isSide" inline :class="cn(SIDE_CLASSES, props.contentClass)">
                <div class="mb-8 flex w-full justify-between bg-brand-gradient p-5 text-white shadow">
                    <DialogTitle class="text-lg font-bold">
                        <slot name="title">{{ title }}</slot>
                    </DialogTitle>
                    <DialogDescription class="sr-only text-muted-foreground text-sm">{{
                        srOnlyDescription ?? description ?? title
                    }}</DialogDescription>
                    <Button v-if="closeable" variant="ghost" size="icon-sm" :aria-label="t('stock-modal-close')" class="inline-flex" @click="open = false">
                        <CircleX aria-hidden="true" class="w-5 text-white" />
                    </Button>
                </div>

                <div class="h-full overflow-auto px-5">
                    <slot />
                </div>

                <div class="flex flex-grow flex-col justify-end py-4">
                    <div class="flex w-full justify-center gap-3">
                        <slot name="footer" />
                    </div>
                </div>
            </DialogContent>

            <!-- The centred dialog, and the one that scrolls with the page -->
            <DialogContent
                v-else
                inline
                :class="isPageScroll ? SCROLLER_CLASSES : cn(CENTER_CLASSES, mergedContentClass)"
                @click="isPageScroll ? onScrollerPress($event) : undefined"
            >
                <!-- The centred dialog is itself the grid; its parts sit in it through a wrapper that draws nothing (`contents`). -->
                <div :class="isPageScroll ? cn(SCROLL_CARD_CLASSES, mergedContentClass) : 'contents'">
                    <!-- Custom #header slot: full-bleed rich header with inline close button -->
                    <template v-if="$slots.header">
                        <!-- Accessible name + description for header mode -->
                        <DialogTitle class="sr-only text-lg leading-none font-semibold">{{ title }}</DialogTitle>
                        <DialogDescription v-if="srOnlyDescription" class="sr-only text-muted-foreground text-sm">{{
                            srOnlyDescription
                        }}</DialogDescription>
                        <DialogDescription v-else-if="description" class="text-muted-foreground text-sm">{{ description }}</DialogDescription>

                        <div class="flex items-start gap-4 px-6 pt-6 pb-4 border-b border-border -mx-6 -mt-6">
                            <div class="flex-1 min-w-0">
                                <slot name="header" />
                            </div>
                            <ModalClose v-if="closeable && !hideClose" look="header" @close="open = false" />
                        </div>
                    </template>

                    <!-- Default chrome: title + description header -->
                    <template v-else>
                        <div class="flex flex-col gap-2 text-center @min-[640px]:text-start">
                            <DialogTitle class="text-lg leading-none font-semibold">
                                <slot name="title">{{ title }}</slot>
                            </DialogTitle>

                            <DialogDescription v-if="slots.description || description" class="text-muted-foreground text-sm">
                                <slot name="description">{{ description }}</slot>
                            </DialogDescription>
                            <DialogDescription v-else-if="srOnlyDescription" class="sr-only text-muted-foreground text-sm">{{
                                srOnlyDescription
                            }}</DialogDescription>
                        </div>
                    </template>

                    <div :class="bodyScrollClass">
                        <slot />
                    </div>

                    <div v-if="$slots.footer" class="flex flex-col-reverse gap-2 @min-[640px]:flex-row @min-[640px]:justify-end">
                        <slot name="footer" />
                    </div>

                    <ModalClose v-if="showCornerClose && closeable" :look="scroll === 'page' ? 'scroll' : 'corner'" @close="open = false" />
                </div>
            </DialogContent>
        </Teleport>
    </Dialog>
</template>
