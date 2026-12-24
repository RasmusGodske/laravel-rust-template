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
 * - `v-model` open or closed, `title`, `componentEnvironment` as for `Modal`.
 * - `uxDecision` (required): only the situation this answers.
 */
import type { PropType } from 'vue';
import { Modal } from '@/stock-components/primitives/Modal';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { SituationsAnsweredBy } from '@/stock-components/ux-decisions';

defineProps({
    uxDecision: {
        type: String as PropType<SituationsAnsweredBy<'dialog'>>,
        required: true,
    },
    title: { type: String, required: true },
    description: { type: String, default: undefined },
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
});

const open = defineModel<boolean>({ default: false });
</script>

<template>
    <Modal
        v-model="open"
        :title="title"
        :description="description"
        :component-environment="componentEnvironment"
        :data-ux-decision="uxDecision"
        size="md"
    >
        <div class="flex flex-col gap-4">
            <slot />
            <div v-if="$slots.footer" class="flex justify-end gap-2">
                <slot name="footer" />
            </div>
        </div>
    </Modal>
</template>
