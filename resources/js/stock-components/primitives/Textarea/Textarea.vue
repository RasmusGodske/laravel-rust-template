<script setup lang="ts">
/**
 * Canonical Textarea primitive — TextInput's multi-line twin. A bare, styled
 * <textarea> (NO label, hint, or error message; those belong to FormField).
 * "States, not variants": the only axes are `invalid` (error STATE) and
 * `disabled`. There is no `size` (height comes from content / the native `rows`
 * attr) and no adornment slots (leading/trailing icons don't apply to multi-line).
 *
 * Height: auto-grows with content via `field-sizing-content` from a `min-h-16`
 * floor, so it needs no JS auto-grow. Pass `rows` (via $attrs) for an explicit
 * initial size; override resize/height through the `class` prop if needed.
 *
 * Every native attribute (rows, placeholder, maxlength, readonly, name,
 * data-testid, explicit aria-*) falls through via $attrs onto the <textarea>
 * (inheritAttrs is false; $attrs is bound LAST so a caller can deliberately
 * override the computed attrs, matching TextInput).
 *
 * Auto-wiring: inside a <FormField> it injects FormFieldKey and binds the
 * field's generated id, reactive invalid state, required state, and
 * aria-describedby. Standalone it falls back to a stable useId() and honors its
 * own `invalid` prop, so a caller-supplied <label for> still works.
 */
import { computed, mergeProps, useAttrs, useId } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { Textarea as SdkTextarea } from '@ui-sdk/vue/textarea';
import { cn } from '@/stock-components/lib/cn';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import { textareaBase, textareaFocus, textareaInvalid } from './textarea.styles';

/** What a page's handler for this control's event looks like; a prop holds a list of them when a parent merges its own listener in. */

defineOptions({ inheritAttrs: false });

const props = defineProps({
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    id: { type: String, default: undefined },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
    /**
     * No look of its own: none of the base, focus or invalid classes is applied and the caller's `class` draws the field. For a
     * field that is part of a surface with its own look (a phone card's reason box); a field that should look like the others
     * leaves this off.
     */
    bare: { type: Boolean, default: false },
});

const model = defineModel<string | null>({ default: null });

const emit = defineEmits<{
    change: [value: string | null];
}>();

// FormField context when present; explicit null default standalone (never throws).
const field = useFormFieldContext();

// Stable unique id computed once so a standalone control still pairs with <label for>.
const useIdFallback = useId();

// Explicit prop-override-wins → field → standalone-default. Each is a single
// mutually-exclusive resolve (no cascading-fallback smell).
const resolvedId = computed(() => props.id ?? field?.id ?? useIdFallback);

// Prop `invalid` is a per-call force-invalid (OR-combined with the field's error
// state) — it can force invalid TRUE but cannot force it FALSE inside a FormField
// that already has an error. Powers BOTH aria-invalid and the invalid classes.
const isInvalid = computed(() => props.invalid || (field?.invalid.value ?? false));

// FormField owns the required STATE; standalone => undefined (no aria-required).
const isRequired = computed(() => field?.required || undefined);

// FormField owns describedBy content; standalone => undefined.
const resolvedDescribedBy = computed(() => field?.describedBy);

// The UI SDK's textarea reads an edit only after the `input` event has finished (it waits for the event to reach the
// window, or a tick), and reports it as `update:modelValue` then. It is controlled, so a caller that re-renders in
// its own `input` listener (the expression editors open a suggestion list) makes it write the stale model back over
// what was typed. A native <textarea v-model> followed every `input` event at once, whatever made it, and callers
// rely on that: they read the value and caret of the element right away. So the model follows the element
// synchronously on `input`, before the caller's own listener runs (mergeProps puts ours first).
const attrs = useAttrs();

/** The model follows what was typed; a page's handler hears of a value that is new only. */
function changeModel(value: string | null): void {
    if (value === model.value) return;
    model.value = value;
    emit('change', value);
}

function syncFromElement(event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    if (value === (model.value ?? '')) return;
    model.value = value;
    emit('change', value);
}

function elementAttributes(): Record<string, unknown> {
    return mergeProps({ onInput: syncFromElement }, attrs);
}

// Visual class strings live in the framework-neutral textarea.styles.ts
//.
const base = textareaBase;
const focus = textareaFocus;
const invalidClass = textareaInvalid;
</script>

<template>
    <SdkTextarea
        :modelValue="model ?? ''"
        :id="resolvedId"
        :disabled="disabled"
        :aria-invalid="isInvalid || undefined"
        :aria-required="isRequired"
        :aria-describedby="resolvedDescribedBy"
        :class="bare ? cn(props.class) : cn(base, focus, isInvalid && invalidClass, props.class)"
        v-bind="elementAttributes()"
        @update:modelValue="changeModel($event)"
    />
</template>
