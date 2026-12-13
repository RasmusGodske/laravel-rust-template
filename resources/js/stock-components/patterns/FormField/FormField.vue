<script setup lang="ts">
// FormField — a Pattern that owns a single form control's label, required
// marker, hint, error MESSAGE, and all accessibility wiring. It generates the
// id, renders the <label for>, derives aria-describedby, and flips the
// control's invalid/aria-invalid state — all delivered to the wrapped control
// through provide(FormFieldKey, ...). The control injects that context and
// auto-wires itself; outside a FormField it falls back to standalone defaults.
//
// The default slot is the control (e.g. <TextInput>). FormField passes NO props
// to the slot — wiring flows exclusively through provide/inject.
import { computed, provide, useId } from 'vue';
import type { PropType } from 'vue';
import { Label } from '@/stock-components/primitives/Label';
import { FormFieldKey } from '@/stock-components/lib/useFormField';

const props = defineProps({
    label: {
        type: String,
        required: true,
    },
    required: {
        type: Boolean,
        default: false,
    },
    hint: {
        type: String,
        default: undefined,
    },
    error: {
        type: [String, Array] as PropType<string | string[]>,
        default: undefined,
    },
    id: {
        type: String,
        default: undefined,
    },
});

const generatedId = useId();
const resolvedId = computed(() => props.id ?? generatedId);
const hintId = computed(() => `${resolvedId.value}-hint`);
const errorId = computed(() => `${resolvedId.value}-error`);

const errors = computed<string[]>(() => {
    if (props.error == null) {
        return [];
    }

    return Array.isArray(props.error) ? props.error.filter(Boolean) : [props.error].filter(Boolean);
});

const hasError = computed(() => errors.value.length > 0);
const firstError = computed(() => errors.value[0] ?? '');

// describedBy: error id when an error is present, else hint id when a hint is
// present, else undefined. Explicit mutually-exclusive branches — no cascade.
const describedBy = computed<string | undefined>(() => {
    if (hasError.value) {
        return errorId.value;
    }

    if (props.hint) {
        return hintId.value;
    }

    return undefined;
});

// Provide the contract. id/describedBy use getters so a late id override (or an
// error/hint toggle) propagates to the control's computeds without re-calling
// provide. `invalid` is the `hasError` ComputedRef, which satisfies the
// contract's Ref<boolean> for the control's read-only use.
provide(FormFieldKey, {
    get id() {
        return resolvedId.value;
    },
    invalid: hasError,
    get required() {
        return props.required;
    },
    get describedBy() {
        return describedBy.value;
    },
});
</script>

<template>
    <div class="space-y-2">
        <Label :for="resolvedId" :required="required">{{ label }}</Label>

        <slot />

        <p v-if="hint && !hasError" :id="hintId" class="text-xs text-muted-foreground">
            {{ hint }}
        </p>
        <p v-if="hasError" :id="errorId" class="text-xs text-destructive" role="alert">
            {{ firstError }}
        </p>
    </div>
</template>
