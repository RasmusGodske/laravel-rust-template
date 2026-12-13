<script setup lang="ts">
/**
 * Canonical Select primitive — an ergonomic, options-driven wrapper around the
 * shadcn/reka-ui select family (ui/select/*). A bare, styled select control (NO
 * label, hint, or error message; those belong to FormField). "States, not
 * variants": the only axes are `invalid` (error STATE) and `disabled`. Callers
 * pass a flat `options` array instead of hand-composing SelectTrigger /
 * SelectContent / SelectItem.
 *
 * The trigger is styled to MATCH the TextInput bordered look (border-input,
 * rounded-md, h-9, text-sm, shadow-sm, bg-card + the shared focus-visible string,
 * border-destructive when invalid) so a Select sits flush beside a TextInput in a
 * form. The bare shadcn SelectTrigger's own bg-transparent/shadow-xs look is
 * deliberately overridden via the `class` prop (cn() lets later classes win).
 *
 * Auto-wiring: inside a <FormField> it injects FormFieldKey and binds the field's
 * generated id, reactive invalid state, required state, and aria-describedby onto
 * the trigger. Standalone it falls back to a stable useId() and honors its own
 * `invalid` prop — so a caller-supplied <label for> still pairs with the trigger.
 */
import { computed, ref, useId } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { overlayContainer } from '@/stock-components/lib/overlayContainer';
import { Check, ChevronDown } from 'lucide-vue-next';
import { Select as SdkSelect, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from '@ui-sdk/vue/select';

/** What a page's handler for this control's event looks like; a prop holds a list of them when a parent merges its own listener in. */

interface SelectOption {
    // null is an option of its own: picking it clears the value, and the trigger
    // then shows the placeholder (e.g. a "Please select" choice).
    value: string | number | null;
    label: string;
    disabled?: boolean;
}

defineOptions({ inheritAttrs: false });

const props = defineProps({
    options: { type: Array as PropType<SelectOption[]>, required: true },
    /** Where the list opens: inside the environment's viewport (or the dialog the select sits in). */
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    placeholder: { type: String, default: 'Select…' },
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    id: { type: String, default: undefined },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
});

const model = defineModel<string | number | null>({ default: null });

// Optional two-way open state for programmatic control (e.g. forcing the dropdown
// open in a story/screenshot). When omitted, reka-ui manages open from clicks.
const open = defineModel<boolean | undefined>('open', { default: undefined });

const emit = defineEmits<{
    change: [value: string | number | null];
}>();

// UI SDK's Select treats null as "nothing chosen" (the placeholder), so an option whose value is null
// ("Please select") travels under a sentinel and is mapped back on the way out.
const NULL_OPTION = '__select-null-option__';
const toSdkValue = (value: string | number | null): string | number | null => (value === null ? (hasNullOption.value ? NULL_OPTION : null) : value);
const hasNullOption = computed(() => props.options.some(option => option.value === null));
const sdkItems = computed(() =>
    props.options.map(option => ({
        value: option.value === null ? NULL_OPTION : option.value,
        label: option.label,
        disabled: option.disabled,
    })),
);
function onValueChange(value: string | number | null): void {
    const next = value === NULL_OPTION ? null : value;
    model.value = next;
    emit('change', next);
}

const trigger = ref<{ $el: HTMLElement } | null>(null);
const container = computed(() => overlayContainer(trigger.value?.$el, props.componentEnvironment));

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

// Trigger styling — matches TextInput's bordered input look (md size). Composed in
// the same order as TextInput: base → focus → invalid, so the design-system grep
// gate stays clean (semantic tokens only, no raw palette).
const triggerBase =
    'flex w-full min-w-0 items-center justify-between rounded-md border border-input bg-card h-9 px-3 text-sm text-foreground shadow-sm transition-[color,box-shadow] duration-200 outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';

const triggerFocus = 'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]';

const triggerInvalid = 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/30 aria-invalid:border-destructive';
</script>

<template>
    <!-- UI SDK's Select: the trigger is a combobox named by its aria-label (via $attrs) or the
         surrounding FormField's label; the list renders inline into the environment's viewport, not in the browser's top layer.
         `required` stays a root prop and the trigger's id/aria-* land on the trigger. -->
    <SdkSelect
        :value="toSdkValue(model)"
        :items="sdkItems"
        v-bind="open === undefined ? {} : { open }"
        @update:open="open = $event"
        :disabled="disabled"
        :required="isRequired"
        :placeholder="placeholder"
        @value-change="onValueChange"
    >
        <SelectTrigger
            ref="trigger"
            :id="resolvedId"
            :aria-invalid="isInvalid || undefined"
            :aria-describedby="resolvedDescribedBy"
            :class="cn(triggerBase, triggerFocus, isInvalid && triggerInvalid, props.class)"
            v-bind="{ ...$attrs }"
        >
            <SelectValue class="truncate data-[placeholder]:text-muted-foreground" />
            <ChevronDown aria-hidden="true" class="size-4 shrink-0 opacity-50" />
        </SelectTrigger>

        <SelectContent
            inline
            :container="container"
            class="pointer-events-auto z-popover max-h-[var(--available-height)] min-w-[var(--anchor-width)] overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
        >
            <SelectItem
                v-for="option in sdkItems"
                :key="String(option.value)"
                :value="option.value"
                :disabled="option.disabled"
                class="relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground"
            >
                <SelectItemText>{{ option.label }}</SelectItemText>
                <SelectItemIndicator class="absolute right-2 flex size-3.5 items-center justify-center">
                    <Check aria-hidden="true" class="size-4" />
                </SelectItemIndicator>
            </SelectItem>
        </SelectContent>
    </SdkSelect>
</template>
