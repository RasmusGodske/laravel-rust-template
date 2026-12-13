<script setup lang="ts">
/**
 * InlineTextEditor — text that is edited where it stands. It reads as the text around it; pointing at it shows a faint
 * field, and a click puts the cursor in it at once. It is always a field styled as text, so nothing is swapped on a click
 * and the cursor is never lost. Enter or Escape leaves it; every keystroke is reported (`v-model`), so there is no
 * separate save: whoever owns the value decides when it is kept.
 *
 * It takes the font, size and colour of where it is put, and grows with what is typed up to the width it is given: a
 * hidden copy of the text beside the field gives the field exactly the text's width, in whatever font it is in.
 */
import { mergeProps, ref, useAttrs, watch } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { Input as SdkInput } from '@ui-sdk/vue/input';
import { cn } from '@/stock-components/lib/cn';

/** What a page's handler for this control's event looks like; a prop holds a list of them when a parent merges its own listener in. */

defineOptions({ inheritAttrs: false });

const props = defineProps({
    ariaLabel: { type: String, required: true },
    /** Whether the text may be emptied. A name may not; a description may. */
    required: { type: Boolean, default: true },
    /** Shown when an optional text is empty. */
    placeholder: { type: String, default: '' },
    /** Classes for the box around the field: its width, its place in a line. */
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
});

const model = defineModel<string>({ default: '' });

const emit = defineEmits<{
    change: [value: string];
}>();

const attrs = useAttrs();
const control = ref<{ $el: HTMLInputElement } | null>(null);

// The text last taken from the field. The host's v-model catches up with it only when it renders again, and the field
// reports one edit twice (on its `input` event, and through the UI SDK a moment later): the second is not new.
let latestText = model.value;
watch(model, text => {
    latestText = text;
});

/**
 * Takes a new text from the field, or refuses it. A required text refuses to become empty: the field is given its last
 * text back and nothing is reported. A text that is not new reports nothing either.
 */
function changeText(text: string): void {
    if (props.required && text.trim() === '') {
        if (control.value) control.value.$el.value = latestText;
        return;
    }
    if (text === latestText) return;
    latestText = text;
    model.value = text;
    emit('change', text);
}

// The UI SDK's input reports an edit only after the `input` event has finished. The model follows the element on
// `input` itself, so a refused edit is undone before the browser draws the emptied field, and a caller's own `input`
// listener (mergeProps puts ours first) reads the new text at once.
function changeTextFromElement(event: Event): void {
    changeText((event.target as HTMLInputElement).value);
}

function leaveField(): void {
    control.value?.$el.blur();
}

function elementAttributes(): Record<string, unknown> {
    return mergeProps({ onInput: changeTextFromElement }, attrs);
}
</script>

<template>
    <span :class="cn('inline-grid max-w-full min-w-0 align-baseline', props.class)">
        <span aria-hidden="true" class="invisible col-start-1 row-start-1 overflow-hidden px-1 whitespace-pre"
            >{{ model === '' ? placeholder : model }}&#8203;</span
        >
        <!-- A click on the text is for the text: it does not reach a clickable row or card the text sits in. -->
        <SdkInput
            ref="control"
            size="1"
            :modelValue="model"
            :aria-label="ariaLabel"
            :placeholder="placeholder"
            class="col-start-1 row-start-1 -mx-1 w-[calc(100%+0.5rem)] min-w-0 cursor-text truncate rounded-md border-0 bg-transparent px-1 py-0 [font:inherit] [letter-spacing:inherit] [text-align:inherit] [text-transform:inherit] text-inherit outline-none transition-[box-shadow,background-color] placeholder:text-muted-foreground hover:bg-muted/70 focus:bg-card focus:ring-2 focus:ring-ring"
            v-bind="elementAttributes()"
            @update:modelValue="changeText($event)"
            @keydown.enter.prevent="leaveField"
            @keydown.escape.prevent="leaveField"
            @click.stop
        />
    </span>
</template>
