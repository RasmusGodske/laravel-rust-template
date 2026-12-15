<script setup lang="ts">
/**
 * Canonical PickerInput pattern — the box in a form that picks one record. It looks and behaves
 * like Select: a 36 px bordered box, a chevron that flips while the popover is open, a placeholder
 * until something is chosen. The chosen record shows through the same slots as PickerOption
 * (`#leading`, the name with its second line beside it in smaller text, `#trailing`); the name
 * truncates first and the trailing slot stays.
 *
 * It holds no records and fetches nothing. The entity gives it the chosen record's `name` (a saved
 * value shows from the record the form already has, with no lookup) and fills `#popover` with its
 * PickerPopover, which draws without a trigger inside the popover this input supplies. Bind the
 * same `v-model:open` to both.
 *
 * Clear follows required: an optional field with a value shows a `Clear selection` button, a
 * required field has none. FormField already says which, so there is no prop. Clearing emits
 * `clear` and keeps focus on the input.
 *
 * Opens on click, on Up or Down, or on typing a letter, which starts the search with that letter
 * (`initialSearch` on the `#popover` slot). Goes inside a <FormField> and takes its id, invalid
 * state and description like TextInput and Select do; standalone it falls back to its own id.
 */
import type { PropType } from 'vue';
import { computed, ref, useId, watch } from 'vue';
import { ChevronDown, X } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import { inputFocus, inputInvalid } from '@/stock-components/lib/inputStyles';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import { Button } from '@/stock-components/primitives/Button';
import { Popover } from '@/stock-components/primitives/Popover';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

import { useTranslate } from '@/stock-components/lib/translations.generated';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    /** The chosen record's display name; nothing chosen when absent. */
    name: { type: String, default: undefined },
    /** Shown beside the name, smaller. */
    secondary: { type: String, default: undefined },
    placeholder: { type: String, default: 'Select…' },
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    id: { type: String, default: undefined },
});
const t = useTranslate(() => props.componentEnvironment);


const open = defineModel<boolean>('open', { default: false });

const emit = defineEmits<{
    clear: [];
}>();

defineSlots<{
    leading?(): unknown;
    trailing?(): unknown;
    popover?(props: { initialSearch: string }): unknown;
}>();

const field = useFormFieldContext();
const useIdFallback = useId();

const resolvedId = computed(() => props.id ?? field?.id ?? useIdFallback);
const isInvalid = computed(() => props.invalid || (field?.invalid.value ?? false));
const isRequired = computed(() => field?.required ?? false);
const resolvedDescribedBy = computed(() => field?.describedBy);

const hasValue = computed(() => props.name !== undefined);
const showClear = computed(() => hasValue.value && !isRequired.value && !props.disabled);

const initialSearch = ref('');
const box = ref<HTMLButtonElement | null>(null);

watch(open, isOpen => {
    if (!isOpen) {
        initialSearch.value = '';
    }
});

function onKeydown(event: KeyboardEvent): void {
    if (props.disabled || open.value) {
        return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        open.value = true;
        return;
    }
    // A printable character, but not a space (which presses the button) nor a shortcut.
    if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        initialSearch.value = event.key;
        open.value = true;
    }
}

function clear(): unknown {
    const answer = emit('clear');
    // The clear button disappears with the value, so focus has to be moved off it by hand.
    box.value?.focus();

    return answer;
}
</script>

<template>
    <div class="relative">
        <Popover
            :componentEnvironment="componentEnvironment"
            v-model:open="open"
            align="start"
            contentClass="w-[var(--anchor-width)] min-w-72"
            initialFocus="input"
        >
            <template #trigger>
                <button
                    :id="resolvedId"
                    ref="box"
                    type="button"
                    :disabled="disabled"
                    :aria-invalid="isInvalid || undefined"
                    :aria-required="isRequired || undefined"
                    :aria-describedby="resolvedDescribedBy"
                    :class="
                        cn(
                            'flex h-9 w-full min-w-0 items-center gap-2 rounded-md border border-input bg-card px-3 text-start text-sm text-foreground shadow-sm outline-none transition-[color,box-shadow] duration-200 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
                            inputFocus,
                            isInvalid && inputInvalid,
                            showClear ? 'pe-14' : 'pe-9',
                        )
                    "
                    v-bind="$attrs"
                    @keydown="onKeydown"
                >
                    <slot v-if="hasValue" name="leading" />

                    <span v-if="hasValue" class="flex min-w-0 flex-1 items-baseline gap-2">
                        <span class="min-w-0 shrink-[2] truncate">{{ name }}</span>
                        <span v-if="secondary" class="min-w-0 truncate text-xs text-muted-foreground">{{ secondary }}</span>
                    </span>
                    <span v-else class="min-w-0 flex-1 truncate text-muted-foreground">{{ placeholder }}</span>

                    <span v-if="hasValue && $slots.trailing" class="shrink-0">
                        <slot name="trailing" />
                    </span>
                </button>
            </template>

            <slot name="popover" :initialSearch="initialSearch" />
        </Popover>

        <Button
            v-if="showClear"
            type="button"
            variant="ghost"
            size="icon-sm"
            :aria-label="t('stock-picker-input-clear-selection')"
            class="absolute end-8 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:bg-transparent hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
            @click="clear"
        >
            <X aria-hidden="true" class="size-3.5" />
        </Button>

        <ChevronDown
            aria-hidden="true"
            :class="cn('pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 opacity-50 transition-transform', open && 'rotate-180')"
        />
    </div>
</template>
