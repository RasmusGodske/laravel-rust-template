<script setup lang="ts">
/**
 * Canonical TextInput primitive — a bare, styled text control (NO label, hint,
 * or error message; those belong to FormField). It is "states, not variants":
 * the only axes are `size`, `invalid` (error STATE), and `disabled`. Every
 * native attribute (type, placeholder, min, max, step, readonly, autocomplete,
 * inputmode, name, data-testid, explicit aria-*) falls through via $attrs onto
 * the inner <input> — NOT the wrapper div (inheritAttrs is false).
 *
 * Auto-wiring: when rendered inside a <FormField>, it injects FormFieldKey and
 * binds the field's generated id, reactive invalid state, and aria-describedby.
 * Standalone (no field) it falls back to a stable useId() and honors its own
 * `invalid` prop — so a caller-supplied <label for> still works.
 */
import { computed, useAttrs, useId, useSlots } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { Input as SdkInput } from '@ui-sdk/vue/input';
import { cn } from '@/stock-components/lib/cn';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import { inputBase, inputFocus, inputInvalid } from '@/stock-components/lib/inputStyles';

/** What a page's handler for this control's event looks like; a prop holds a list of them when a parent merges its own listener in. */

defineOptions({ inheritAttrs: false });

const props = defineProps({
    size: { type: String as PropType<'sm' | 'md'>, default: 'md' },
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    id: { type: String, default: undefined },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
});

const model = defineModel<string | number | null>({ default: null });

const emit = defineEmits<{
    change: [value: string | number | null];
}>();

const slots = useSlots();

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
// Exposes the required state programmatically so screen readers announce it
// without the caller passing `required` as a separate native attr.
const isRequired = computed(() => field?.required || undefined);

// FormField owns describedBy content; standalone => undefined.
const resolvedDescribedBy = computed(() => field?.describedBy);

const hasLeading = computed(() => !!slots.leading);
const hasTrailing = computed(() => !!slots.trailing);

const sizeClass = computed(() => (props.size === 'sm' ? 'h-8' : 'h-9'));

// Horizontal padding composed separately from size so the two concerns don't collide.
const paddingClass = computed(() => {
    const sm = props.size === 'sm';
    const left = hasLeading.value ? (sm ? 'pl-8' : 'pl-9') : 'px-3';
    const right = hasTrailing.value ? (sm ? 'pr-8' : 'pr-9') : '';
    return cn(left, right);
});

// Visual frame classes are shared with NumberInput via lib/inputStyles.ts
// so that both primitives stay visually identical without duplication.
const base = inputBase;

// The browser hands a number input's text over as a number, as v-model on a native input does;
// the SDK input always speaks text.
const attrs = useAttrs();
function onInput(text: string): void {
    const next = attrs.type === 'number' ? (text === '' || Number.isNaN(parseFloat(text)) ? null : parseFloat(text)) : text;
    model.value = next;
    emit('change', next);
}
const focus = inputFocus;
const invalidClass = inputInvalid;
</script>

<template>
    <div class="relative">
        <span v-if="hasLeading" class="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground pointer-events-none [&_svg]:size-4">
            <slot name="leading" />
        </span>

        <SdkInput
            :modelValue="model === null || model === undefined ? '' : String(model)"
            @update:modelValue="onInput"
            :id="resolvedId"
            :disabled="disabled"
            :aria-invalid="isInvalid || undefined"
            :aria-required="isRequired"
            :aria-describedby="resolvedDescribedBy"
            :class="cn(base, focus, sizeClass, paddingClass, isInvalid && invalidClass, props.class)"
            v-bind="{ ...$attrs }"
        />

        <span v-if="hasTrailing" class="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground pointer-events-none [&_svg]:size-4">
            <slot name="trailing" />
        </span>
    </div>
</template>
