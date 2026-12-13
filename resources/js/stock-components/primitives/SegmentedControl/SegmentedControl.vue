<script setup lang="ts" generic="T extends string | number | boolean">
import { computed } from 'vue';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import { SegmentedControl as SdkSegmentedControl, SegmentedControlItem } from '@ui-sdk/vue/segmented-control';

/** What a page's handler for a change looks like; a prop holds a list of them when a parent merges its own listener in. */

interface Option {
    value: T;
    label: string;
    disabled?: boolean;
}

const props = defineProps({
    options: {
        type: Array as () => Option[],
        required: true,
    },
    ariaLabel: {
        type: String,
        required: true,
    },
    size: {
        type: String as () => 'sm' | 'default',
        default: 'default',
    },
    disabled: {
        type: Boolean,
        default: false,
    },
});

const model = defineModel<T>({ required: true });

const emit = defineEmits<{
    change: [value: T];
}>();

// Inside a FormField the group is invalid and described by the field's error message, as any control is.
const field = useFormFieldContext();

function isOptionDisabled(option: Option): boolean {
    return props.disabled || option.disabled === true;
}

// The SDK's value is a string; the canonical's options may be numbers or booleans, so a choice is
// looked up by its text and handed back as the option's own value.
const textOf = (value: T): string => String(value);
const sdkValue = computed(() => textOf(model.value));
function onValueChange(text: string | null): void {
    const option = props.options.find(candidate => textOf(candidate.value) === text);
    if (!option || isOptionDisabled(option)) return;
    model.value = option.value;
    emit('change', option.value);
}

const containerClasses = computed(() => {
    const base = 'inline-flex items-center gap-0.5 rounded-[7px] border border-border bg-muted';
    const padding = props.size === 'sm' ? 'p-0.5' : 'p-0.5';
    const disabledClass = props.disabled ? 'opacity-50 cursor-not-allowed' : '';
    return [base, padding, disabledClass].filter(Boolean).join(' ');
});

const buttonHeightClass = computed(() => (props.size === 'sm' ? 'h-[22px]' : 'h-[26px]'));
</script>

<template>
    <!-- UI SDK's SegmentedControl: a radio group with one tab stop, arrow-key movement and a checked
         item per value. The look is the canonical's own, driven by the SDK's data-checked attribute. -->
    <SdkSegmentedControl
        :value="sdkValue"
        :aria-label="ariaLabel"
        :aria-invalid="field?.invalid.value || undefined"
        :aria-describedby="field?.describedBy"
        :disabled="disabled"
        :class="containerClasses"
        @value-change="onValueChange"
    >
        <SegmentedControlItem
            v-for="option in options"
            :key="String(option.value)"
            :value="textOf(option.value)"
            :disabled="isOptionDisabled(option)"
            :class="[
                [
                    buttonHeightClass,
                    'rounded-[5px] px-2.5 text-[12px] transition-all',
                    'font-[500] text-muted-foreground hover:text-muted-foreground-hover',
                    'data-[checked]:bg-segment-thumb data-[checked]:font-[550] data-[checked]:text-foreground data-[checked]:shadow-sm',
                ],
                isOptionDisabled(option) ? 'cursor-not-allowed' : 'cursor-pointer',
            ]"
        >
            {{ option.label }}
        </SegmentedControlItem>
    </SdkSegmentedControl>
</template>
