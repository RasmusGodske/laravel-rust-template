<script setup lang="ts">
/**
 * Canonical NumberInput primitive — a styled numeric control (NO label, hint, or
 * error message; those belong to FormField). It is "states, not variants": the
 * only behavioral axes are `min`, `max`, `step`, `formatOptions`, `locale`,
 * `invalid`, `disabled`, and `steppers` (opt-in stepper buttons).
 *
 * Built on shadcn-vue `ui/number-field` (reka-ui NumberField root). Reka handles
 * `beforeinput` blocking of non-numeric characters, locale-aware formatting, and
 * keyboard / wheel / stepper increments.
 *
 * Model contract: `defineModel<number | null>()`. Empty field emits `null` (reka
 * emits `undefined` on clear — we normalise to `null` in the watcher). Callers
 * MUST NEVER receive a string or NaN.
 *
 * Step snapping behaviour (reka NumberFieldRoot):
 *   - NO `step` prop (default): `stepSnapping` is bound to `false`. Typed values
 *     are accepted verbatim; only clamped to min/max. Arrow/stepper increments
 *     still use step=1 as reka's own default. This is the correct mode for free
 *     decimal entry (e.g. price, measurement) — DO NOT add :step="0.00001" at
 *     the call site to work around snapping.
 *   - WITH explicit `step`: `stepSnapping` is bound to `true` and the step is
 *     forwarded. Typed values snap to the nearest multiple of `step`. This is
 *     the opted-in behaviour when the caller wants constrained increments.
 *
 * Auto-wiring: when rendered inside a <FormField>, it injects FormFieldContext
 * and binds the field's generated id, reactive invalid state, aria-required, and
 * aria-describedby onto the NumberFieldInput element — mirroring TextInput.
 * Standalone (no FormField ancestor): generates its own id via useId() and
 * honours its own `invalid` prop. Callers supply `aria-label` in that mode.
 *
 * @canonical
 */
import { computed, useId } from 'vue';
import type { PropType } from 'vue';
import { Minus, Plus } from 'lucide-vue-next';
import {
    NumberInput as SdkNumberInput,
    NumberInputControl,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
} from '@ui-sdk/vue/number-input';
import { cn } from '@/stock-components/lib/cn';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import { inputBase, inputFocus, inputInvalid } from '@/stock-components/lib/inputStyles';
import { useDesignSystemLocale } from '@/stock-components/lib/locale';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

/** What a page's handler for this control's event looks like; a prop holds a list of them when a parent merges its own listener in. */

defineOptions({ inheritAttrs: false });

const props = defineProps({
    /** Minimum allowed value (passed through to reka). */
    min: { type: Number, default: undefined },
    /** Maximum allowed value (passed through to reka). */
    max: { type: Number, default: undefined },
    /** Step size for keyboard/wheel/stepper increments. */
    step: { type: Number, default: undefined },
    /**
     * Intl.NumberFormatOptions passed through to reka's formatter.
     * Integer behavior: `{ maximumFractionDigits: 0 }`.
     * Decimal behavior: `{ minimumFractionDigits: 2, maximumFractionDigits: 5 }`.
     */
    formatOptions: {
        type: Object as PropType<Intl.NumberFormatOptions>,
        default: undefined,
    },
    /**
     * BCP 47 locale string for number formatting.
     * Defaults to the locale the host provides (useDesignSystemLocale). Pass an explicit value to override.
     */
    locale: { type: String, default: undefined },
    /** Whether the field is in an invalid / error state. */
    invalid: { type: Boolean, default: false },
    /** Whether the field is disabled. */
    disabled: { type: Boolean, default: false },
    /** Explicit id prop — overrides field / standalone id. */
    id: { type: String, default: undefined },
    /**
     * Show increment / decrement stepper buttons.
     * Keyboard/wheel increments always work regardless of this prop.
     */
    steppers: { type: Boolean, default: false },
});
const t = useInjectedTranslate();


// Model contract: number | null. Reka emits undefined on clear; we normalise below.
const model = defineModel<number | null>({ default: null });

const emit = defineEmits<{
    change: [value: number | null];
}>();

// The UI SDK snaps a committed value to the step, and its step defaults to 1, which would round a typed 250,75 to
// 251. A caller that gives no step wants the typed number kept as it is, so the grid is made fine enough to keep
// any number a person types (Shift and the large step still jump by 1). A caller that gives a step opts into snapping.
const NO_SNAPPING_STEP = 0.000001;

// FormField context when present; null standalone (inject never throws).
const field = useFormFieldContext();

// Stable unique id so a standalone control still pairs with <label for>.
const useIdFallback = useId();

// Prop-override-wins → field → standalone-default (same resolution as TextInput).
const resolvedId = computed(() => props.id ?? field?.id ?? useIdFallback);

// OR-combined: force-invalid prop | field error state.
const isInvalid = computed(() => props.invalid || (field?.invalid.value ?? false));

// Required propagated from the field; undefined standalone (no aria-required).
const isRequired = computed(() => field?.required || undefined);

// aria-describedby from the field; undefined standalone.
const resolvedDescribedBy = computed(() => field?.describedBy);

// Resolved locale: explicit prop → the locale the host provides (the browser's when none is).
const hostLocale = useDesignSystemLocale();
const resolvedLocale = computed(() => props.locale ?? hostLocale);

// Input class — matches TextInput's frame exactly via shared tokens.
const inputClass = computed(() => cn(inputBase, inputFocus, 'h-9 px-3', props.steppers && 'px-9', isInvalid.value && inputInvalid));

function changeModel(value: number | null): void {
    model.value = value;
    emit('change', value);
}
</script>

<template>
    <SdkNumberInput
        :value="model"
        :min="min"
        :max="max"
        :step="step ?? NO_SNAPPING_STEP"
        :largeStep="step === undefined ? 1 : undefined"
        :format="formatOptions"
        :locale="resolvedLocale"
        :disabled="disabled"
        class="w-full"
        @value-change="changeModel($event)"
    >
        <NumberInputGroup class="relative">
            <NumberInputDecrement v-if="steppers" :aria-label="t('stock-number-input-decrease')" class="absolute start-0 top-0 z-10 flex h-full w-9 items-center justify-center"
                ><Minus aria-hidden="true" class="size-4"
            /></NumberInputDecrement>

            <NumberInputControl
                :id="resolvedId"
                :aria-invalid="isInvalid || undefined"
                :aria-required="isRequired"
                :aria-describedby="resolvedDescribedBy"
                :class="inputClass"
                v-bind="{ ...$attrs }"
            />

            <NumberInputIncrement
                v-if="steppers"
                :aria-label="t('stock-number-input-increase')"
                class="absolute end-0 top-0 z-10 flex h-full w-9 items-center justify-center"
                ><Plus aria-hidden="true" class="size-4"
            /></NumberInputIncrement>
        </NumberInputGroup>
    </SdkNumberInput>
</template>
