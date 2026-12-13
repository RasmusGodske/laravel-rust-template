<script setup lang="ts" generic="T extends string | number">
/**
 * Canonical ListSelect primitive — an always-visible list to choose one option from, built on the UI SDK's Listbox
 * (`@ui-sdk/vue/listbox`). A bordered box with an optional heading, a scrolling list and a checkmark on the chosen
 * row; a row says what it is in the `#option` slot (a name with a line or two under it) and may be disabled.
 * A bare, styled control: NO label, hint or error message (those belong to FormField).
 *
 * Import as: import { ListSelect } from '@/stock-components/primitives/ListSelect'.
 */
import { computed } from 'vue';
import type { PropType } from 'vue';
import { Check } from 'lucide-vue-next';
import { Listbox, ListboxItem, ListboxItemIndicator } from '@ui-sdk/vue/listbox';
import { cn } from '@/stock-components/lib/cn';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';

interface ListSelectOption<V extends string | number = string | number> {
    value: V;
    label: string;
    disabled?: boolean;
}

defineOptions({ inheritAttrs: false });

const props = defineProps({
    options: { type: Array as PropType<ListSelectOption<T>[]>, required: true },
    ariaLabel: { type: String, required: true },
    heading: { type: String, default: undefined },
    height: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
});

const model = defineModel<T | null>({ default: null });

defineSlots<{
    option?: (props: { option: ListSelectOption<T> }) => unknown;
    header?: () => unknown;
}>();

// Inside a FormField the list is invalid and described by the field's error message, as any control is.
const field = useFormFieldContext();

// The SDK's values are text; a choice is looked up by its text and handed back as the option's own value.
const textOf = (value: T): string => String(value);
const sdkValue = computed<string | null>(() => (model.value === null || model.value === undefined ? null : textOf(model.value)));
function onValueChange(text: string | null): void {
    const option = props.options.find(candidate => textOf(candidate.value) === text);
    if (option && !option.disabled && !props.disabled) model.value = option.value;
}

// The look the PrimeVue list had: a bordered box on the card colour, the heading over a scrolling list, rows with the
// checkmark ahead of them, the focused row on the accent colour.
const rowClass =
    'flex cursor-pointer items-center rounded-[4px] px-3 py-2 text-body-strong outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50';
</script>

<template>
    <div data-slot="list-select" class="w-full rounded-[6px] border border-input bg-card text-body-strong shadow-xs" v-bind="$attrs">
        <div v-if="heading || $slots.header" class="px-4 pb-1 pt-2" data-slot="list-select-header">
            <slot name="header"
                ><span class="font-bold">{{ heading }}</span></slot
            >
        </div>
        <div class="max-h-56 overflow-y-auto" data-slot="list-select-scroller" :style="height ? { height } : undefined">
            <Listbox
                :value="sdkValue"
                activation="manual"
                :aria-label="ariaLabel"
                :aria-invalid="field?.invalid.value || undefined"
                :aria-describedby="field?.describedBy"
                :disabled="disabled"
                class="flex flex-col gap-0.5 p-1"
                @value-change="onValueChange"
            >
                <ListboxItem
                    v-for="option in options"
                    :key="String(option.value)"
                    :value="textOf(option.value)"
                    :disabled="option.disabled"
                    :label="option.label"
                    :aria-label="option.label"
                    :class="cn(rowClass)"
                >
                    <!-- The checkmark has its place on every row, so the rows line up whether or not one is chosen. -->
                    <span class="flex size-4 shrink-0 items-center justify-center" aria-hidden="true">
                        <ListboxItemIndicator><Check class="size-4" /></ListboxItemIndicator>
                    </span>
                    <slot name="option" :option="option">{{ option.label }}</slot>
                </ListboxItem>
            </Listbox>
        </div>
    </div>
</template>
