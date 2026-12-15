<script setup lang="ts">
/**
 * API summary:
 *   - v-model       the formula text
 *   - :suggestions  [{ label, value, searchText }]: what can be inserted. `label` is shown, `value` is inserted
 *                   (followed by a space), `searchText` is what the typed word is matched against
 *   - :placeholder, :disabled, :invalid
 *
 * Import as: import { FormulaInput } from '@/stock-components/primitives/FormulaInput'.
 */
import { computed, onMounted, ref, useAttrs } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import {
    Autocomplete as SdkAutocomplete,
    AutocompleteContent,
    AutocompleteEmpty,
    AutocompleteInput,
    AutocompleteItem,
    AutocompleteList,
} from '@ui-sdk/vue/autocomplete';
import { cn } from '@/stock-components/lib/cn';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { overlayContainer } from '@/stock-components/lib/overlayContainer';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import { inputBase, inputFocus, inputInvalid } from '@/stock-components/lib/inputStyles';
import { lastWordOf, suggestionsFor, textWithSuggestion } from './formulaWords';
import type { FormulaSuggestion } from './formulaWords';

import { useTranslate } from '@/stock-components/lib/translations.generated';

export type { FormulaSuggestion };

defineOptions({ inheritAttrs: false });

const props = defineProps({
    /** Where the suggestions open: inside the environment's viewport (or the dialog the input sits in). */
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    suggestions: { type: Array as PropType<FormulaSuggestion[]>, default: () => [] },
    placeholder: { type: String, default: '' },
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    id: { type: String, default: undefined },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
});
const t = useTranslate(() => props.componentEnvironment);


const model = defineModel<string>({ default: '' });

const attrs = useAttrs();
const root = ref<HTMLElement | null>(null);
// The suggestions hang from the field itself.
const inputElement = ref<HTMLElement | null>(null);
onMounted(() => (inputElement.value = root.value?.querySelector('input') ?? null));
const container = computed(() => overlayContainer(inputElement.value, props.componentEnvironment));
const field = useFormFieldContext();
const resolvedId = computed(() => props.id ?? field?.id ?? undefined);
const isInvalid = computed(() => props.invalid || (field?.invalid.value ?? false));
const resolvedDescribedBy = computed(() => field?.describedBy);

// The suggestions show while the word being typed starts with `@`.
const word = computed(() => lastWordOf(model.value));
const matching = computed(() => suggestionsFor(props.suggestions, model.value));
const open = computed(() => word.value.startsWith('@'));

// Typing and choosing both arrive as the new text: a suggestion's value is the text with the typed word replaced.
function onValueChange(text: string, details: { item?: { value: string } }): void {
    // A suggestion chosen fills the field with its label; what goes in is its value, already the whole new text.
    model.value = details.item?.value ?? text ?? '';
}
</script>

<template>
    <div ref="root" class="relative w-full">
        <SdkAutocomplete :value="model" :filter="false" :open="open && !disabled" :disabled="disabled" @value-change="onValueChange">
            <AutocompleteInput
                :id="resolvedId"
                :placeholder="placeholder"
                :disabled="disabled"
                :aria-invalid="isInvalid || undefined"
                :aria-describedby="resolvedDescribedBy"
                :class="cn(inputBase, inputFocus, 'h-9 px-3', isInvalid && inputInvalid, props.class)"
                v-bind="{ ...attrs }"
            />
            <AutocompleteContent
                inline
                :container="container"
                :anchor="inputElement"
                class="pointer-events-auto z-popover w-[var(--anchor-width)] min-w-32 rounded-b-lg bg-white p-4 shadow"
            >
                <AutocompleteEmpty class="rounded-lg p-2 text-muted-foreground">{{ t('stock-formula-input-no-results') }}</AutocompleteEmpty>
                <AutocompleteList>
                    <AutocompleteItem
                        v-for="suggestion in matching"
                        :key="suggestion.value"
                        :value="textWithSuggestion(model, suggestion)"
                        :label="suggestion.label"
                        class="rounded-lg p-2 data-[highlighted]:bg-blue-900 data-[highlighted]:font-bold data-[highlighted]:text-white"
                    >
                        {{ suggestion.label }}
                    </AutocompleteItem>
                </AutocompleteList>
            </AutocompleteContent>
        </SdkAutocomplete>
    </div>
</template>
