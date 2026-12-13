<script setup lang="ts">
/**
 * Canonical Switch primitive — a bare, styled boolean toggle. The accessible
 * pattern is a native <button role="switch"> (NOT a checkbox): a native button
 * already handles Space/Enter activation for free, so a single @click handler is
 * all the keyboard wiring it needs. "States, not variants": the only axes are
 * the boolean value (the model), `invalid` (error STATE), and `disabled`.
 *
 * PURE PRIMITIVE: it renders NO label/hint/error text (that is FormField's /
 * Label's job). For an inline label, the CONSUMER composes a <Label> beside the
 * control in a flex gap-2 row — the label is never baked into this component.
 *
 * Every native attribute (name, value, data-testid, explicit aria-*) falls
 * through via $attrs onto the <button> (inheritAttrs is false; $attrs is bound
 * LAST so a caller can deliberately override the computed attrs, matching
 * TextInput/Textarea).
 *
 * Auto-wiring: inside a <FormField> it injects FormFieldKey and binds the
 * field's generated id, reactive invalid state, required state, and
 * aria-describedby. Standalone it falls back to a stable useId() and honors its
 * own `invalid` prop, so a caller-supplied <label for> still works.
 */
import { computed, useId } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { Switch as SdkSwitch, SwitchThumb } from '@ui-sdk/vue/switch';
import { cn } from '@/stock-components/lib/cn';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import { switchBase, switchFocus, switchInvalid, switchTrackOn, switchTrackOff, switchThumb, switchThumbOn, switchThumbOff } from './switch.styles';

/** What a page's handler for this control's event looks like; a prop holds a list of them when a parent merges its own listener in. */

defineOptions({ inheritAttrs: false });

const props = defineProps({
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    id: { type: String, default: undefined },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
});

const model = defineModel<boolean>({ default: false });

const emit = defineEmits<{
    toggle: [value: boolean];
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

// Visual class strings live in the framework-neutral switch.styles.ts
//.
const base = switchBase;
const focus = switchFocus;
const invalidClass = switchInvalid;
const thumb = switchThumb;

// The switch was a native button, which Enter presses as well as Space; the UI SDK's switch answers Space only, so Enter is a click here.

function changeModel(checked: boolean): void {
    model.value = checked;
    emit('toggle', checked);
}
</script>

<template>
    <SdkSwitch
        :modelValue="model"
        @update:modelValue="changeModel"
        :id="resolvedId"
        :disabled="disabled"
        :aria-invalid="isInvalid || undefined"
        :aria-required="isRequired"
        :aria-describedby="resolvedDescribedBy"
        :class="cn(base, focus, model ? switchTrackOn : switchTrackOff, isInvalid && invalidClass, props.class)"
        v-bind="{ ...$attrs }"
        @keydown.enter.prevent="($event.currentTarget as HTMLElement).click()"
    >
        <SwitchThumb :class="cn(thumb, model ? switchThumbOn : switchThumbOff)" />
    </SdkSwitch>
</template>
