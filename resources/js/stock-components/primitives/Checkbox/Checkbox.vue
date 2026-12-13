<script setup lang="ts">
/**
 * Canonical Checkbox primitive — a single, styled native
 * <input type="checkbox"> (the BOX ONLY; NO label, hint, or error message;
 * those belong to FormField / a sibling <Label>). "States, not variants": the
 * only axes are `invalid` (error STATE) and `disabled`. The native attributes
 * (name, value, checked, data-testid, explicit aria-*) fall through via $attrs
 * onto the <input> — $attrs is bound LAST so a caller can deliberately override
 * the computed attrs, matching TextInput/Textarea.
 *
 * The inline label is composed by the CONSUMER beside the control — a <Label>
 * and this control in a flex gap-2 — so this primitive bakes in no text. The
 * resolved id lets that sibling <Label for> pair with the box.
 *
 * Styling relies on @tailwindcss/forms, which makes the native checkbox
 * style-able: `text-primary` sets the checked fill the plugin renders.
 *
 * v-model: `defineModel<boolean>` is the canonical single checkbox. Group/array
 * v-model (binding to an array of selected values) is deferred — a caller that
 * needs it can still pass `value` via $attrs.
 *
 * Auto-wiring: inside a <FormField> it injects FormFieldKey and binds the
 * field's generated id, reactive invalid state, required state, and
 * aria-describedby. Standalone it falls back to a stable useId() and honors its
 * own `invalid` prop, so a caller-supplied <Label for> still works.
 */
import { computed, useId } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { Check, Minus } from 'lucide-vue-next';
import { Checkbox as SdkCheckbox, CheckboxIndicator } from '@ui-sdk/vue/checkbox';
import { cn } from '@/stock-components/lib/cn';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import { checkboxBase, checkboxFocus, checkboxInvalid } from './checkbox.styles';

/** What a page's handler for this control's event looks like; a prop holds a list of them when a parent merges its own listener in. */

defineOptions({ inheritAttrs: false });

const props = defineProps({
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    id: { type: String, default: undefined },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
    /**
     * Indeterminate state — renders the "mixed" indicator (a dash, not a tick).
     * This is a DOM *property*, not an HTML attribute, so it must be set via a
     * ref + watch; it cannot be set with `:indeterminate="..."` in the template.
     */
    indeterminate: { type: Boolean, default: false },
});

const model = defineModel<boolean>({ default: false });

const emit = defineEmits<{
    toggle: [value: boolean];
}>();

// FormField context when present; explicit null default standalone (never throws).
const field = useFormFieldContext();

// Stable unique id computed once so a standalone control still pairs with <Label for>.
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

// Visual class strings live in the framework-neutral checkbox.styles.ts
//.
const base = checkboxBase;
const focus = checkboxFocus;
const invalidClass = checkboxInvalid;

// The box shows the dash while indeterminate, whatever the value.
const checkedState = computed(() => (props.indeterminate ? 'indeterminate' : model.value));

function changeModel(checked: boolean): void {
    model.value = checked;
    emit('toggle', checked);
}
</script>

<template>
    <SdkCheckbox
        :checked="checkedState"
        :id="resolvedId"
        :disabled="disabled"
        :aria-invalid="isInvalid || undefined"
        :aria-required="isRequired"
        :aria-describedby="resolvedDescribedBy"
        :class="cn(base, focus, isInvalid && invalidClass, props.class)"
        v-bind="{ ...$attrs }"
        @checked-change="(checked: boolean | 'indeterminate') => changeModel(checked === true)"
    >
        <CheckboxIndicator class="flex items-center justify-center text-primary-foreground">
            <Minus v-if="indeterminate" class="size-3 stroke-[3]" aria-hidden="true" />
            <Check v-else class="size-3 stroke-[3]" aria-hidden="true" />
        </CheckboxIndicator>
    </SdkCheckbox>
</template>

<style>
/* The box the native checkbox was drawn as (the forms plugin's: a white box with a border, filled with the text colour when ticked), on the SDK's button. It is a global rule on the SDK's checkbox (a scoped one does not reach it: the checkbox is a button and a hidden input side by side), in the base layer, as the plugin's was, so the utility classes (border-input, border-destructive) still win; and out of the class list, which is the look the component has always had. */
@layer base {
    [data-slot='checkbox'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        vertical-align: middle;
        padding: 0;
        border-width: 1px;
        border-style: solid;
        background-color: #fff;
    }
    [data-slot='checkbox'][aria-checked='true'],
    [data-slot='checkbox'][aria-checked='mixed'] {
        border-color: transparent;
        background-color: currentColor;
    }
}
</style>
