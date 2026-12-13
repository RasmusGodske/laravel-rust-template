<script setup lang="ts" generic="T extends string | number | boolean">
import { computed } from 'vue';
import { Check } from 'lucide-vue-next';
import { Radio, RadioGroup } from '@ui-sdk/vue/radio';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';

interface Option {
    value: T;
    label: string;
    description?: string;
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
    columns: {
        type: Number,
        default: 3,
    },
    disabled: {
        type: Boolean,
        default: false,
    },
});

const model = defineModel<T>({ required: true });

// Roving tabindex: only the currently-selected (or first) option is tabbable.
const rovingIndex = computed<number>(() => {
    const idx = props.options.findIndex(o => o.value === model.value);
    return idx >= 0 ? idx : 0;
});

function isOptionDisabled(option: Option): boolean {
    return props.disabled || option.disabled === true;
}

function selectOption(option: Option): void {
    if (!isOptionDisabled(option)) {
        model.value = option.value;
    }
}

// 2-D arrow-key navigation across the grid.
function handleKeydown(event: KeyboardEvent): void {
    if (props.disabled) return;

    const cols = props.columns;
    const total = props.options.length;
    const current = rovingIndex.value;
    let next = current;

    if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        next = (current + 1) % total;
    } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        next = (current - 1 + total) % total;
    } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        event.stopPropagation();
        next = current + cols < total ? current + cols : current;
    } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        next = current - cols >= 0 ? current - cols : current;
    } else if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        if (!isOptionDisabled(props.options[current])) {
            model.value = props.options[current].value;
        }
        return;
    } else {
        return;
    }

    // Skip disabled options in linear nav (ArrowLeft/Right); clamp in grid nav (ArrowUp/Down).
    if (!isOptionDisabled(props.options[next])) {
        model.value = props.options[next].value;
    }
}

// Inside a FormField the group is invalid and described by the field's error message, as any control is.
const field = useFormFieldContext();

const textOf = (value: T): string => String(value);
function onValueChange(text: string | null): void {
    const option = props.options.find(candidate => textOf(candidate.value) === text);
    if (option) selectOption(option);
}

const gridClass = computed<string>(() => `grid grid-cols-${props.columns} gap-4`);
</script>

<template>
    <RadioGroup
        :value="model === undefined || model === null ? null : textOf(model)"
        :aria-label="ariaLabel"
        :aria-invalid="field?.invalid.value || undefined"
        :aria-describedby="field?.describedBy"
        :disabled="disabled"
        :aria-disabled="disabled ? 'true' : undefined"
        :class="gridClass"
        @keydown.capture="handleKeydown"
        @value-change="onValueChange"
    >
        <Radio
            v-for="option in options"
            :key="String(option.value)"
            :value="textOf(option.value)"
            :disabled="isOptionDisabled(option)"
            :data-option-label="option.label"
            :data-option-value="textOf(option.value)"
            :data-testid="`card-selector--option-${String(option.value)}`"
            :class="[
                'relative w-full text-left rounded-lg border shadow-sm p-5 transition-all focus:outline-none focus:ring-2 focus:ring-ring/50',
                model === option.value
                    ? 'border-slate-700 bg-slate-700 text-white'
                    : 'border-border bg-white text-body-strong hover:border-slate-400 hover:bg-slate-50',
                isOptionDisabled(option) ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
            ]"
        >
            <!-- Icon slot (top-left) -->
            <div v-if="$slots.icon" class="mb-3">
                <slot name="icon" :option="option" :selected="model === option.value" />
            </div>

            <!-- Label -->
            <span class="block font-semibold text-sm">{{ option.label }}</span>

            <!-- Optional description -->
            <span v-if="option.description" class="block mt-1 text-xs" :class="model === option.value ? 'text-muted-foreground' : 'text-body'">
                {{ option.description }}
            </span>

            <!-- Selected check affordance (top-right) -->
            <Check v-if="model === option.value" class="absolute top-3 right-3 h-4 w-4" aria-hidden="true" />
        </Radio>
    </RadioGroup>
</template>
