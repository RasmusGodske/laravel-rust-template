<script setup lang="ts">
/**
 * FormDialog: a small form (up to 3 fields) in a dialog, opened by a button on the page that needs it.
 *
 * It is the answer to the UX decision `form-placement.small`: on a wide screen a dialog, on a phone a dialog that fills the screen.
 * A form with more than 3 fields is a page of its own (`form-placement.large`), and so is a page whose first reason is the form.
 *
 * It is the `Modal` made for this one use: the title says what is made ("Create car"), the default slot holds the form's fields, and
 * `#footer` the one button that finishes it, named as the decision on making new things says ("Create car"). A failure stays at the
 * field and the dialog stays open.
 *
 * - A Cancel button is always there, beside the button that finishes.
 * - `v-model` open or closed, `title`, `componentEnvironment` as for `Modal`.
 * - `uxDecision` (required): only the situation this answers.
 */
import { computed } from 'vue';
import type { PropType } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { useTranslate } from '@/stock-components/lib/generated';
import { Modal } from '@/stock-components/primitives/Modal';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { SituationsAnsweredBy } from '@/stock-components/ux-decisions';

const props = defineProps({
    uxDecision: {
        type: String as PropType<SituationsAnsweredBy<'dialog'>>,
        required: true,
    },
    title: { type: String, required: true },
    description: { type: String, default: undefined },
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
});

const open = defineModel<boolean>({ default: false });
const t = useTranslate(() => props.componentEnvironment);

/** On a phone the dialog fills the screen (`form-placement.small@phone`); on a wide screen it is a card over the page. */
const onPhone = computed(() => props.componentEnvironment.width < 640);
const PHONE_CLASSES = 'inset-0 h-full max-h-full w-full max-w-full translate-x-0 translate-y-0 content-start overflow-y-auto rounded-none border-0';
</script>

<template>
    <Modal
        v-model="open"
        :title="title"
        :description="description"
        :component-environment="componentEnvironment"
        :data-ux-decision="uxDecision"
        :size="onPhone ? 'full' : 'md'"
        :content-class="onPhone ? PHONE_CLASSES : undefined"
    >
        <div class="flex flex-col gap-4">
            <slot />
            <div class="flex justify-end gap-2">
                <Button type="button" variant="outline" @click="open = false">{{ t('stock-form-dialog-cancel') }}</Button>
                <slot name="footer" />
            </div>
        </div>
    </Modal>
</template>
