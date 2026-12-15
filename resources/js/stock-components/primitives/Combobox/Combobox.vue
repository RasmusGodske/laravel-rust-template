<script setup lang="ts">
/**
 * FormField inject contract — mirrors Select/TextInput/DateInput. Inside a
 * <FormField> it binds the field's generated id, reactive invalid state,
 * required state, and aria-describedby onto the trigger. Standalone it falls
 * back to a stable useId() and honors its own `invalid` prop.
 *
 * Import as: import { Combobox } from '@/stock-components/primitives/Combobox'.
 */
import { Comment, Fragment, computed, ref, useAttrs, useId, useSlots, watch } from 'vue';
import type { PropType, VNode } from 'vue';
import { ChevronDown, Search, X } from 'lucide-vue-next';
import {
    Combobox as SdkCombobox,
    ComboboxClear,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxGroup,
    ComboboxGroupLabel,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
    ComboboxTrigger,
} from '@ui-sdk/vue/combobox';
import { cn } from '@/stock-components/lib/cn';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { overlayContainer } from '@/stock-components/lib/overlayContainer';
import { cloneSdkTrigger } from '@/stock-components/lib/cloneSdkTrigger';

import { useTranslate } from '@/stock-components/lib/translations.generated';

/** What a page's handler for this control's event looks like; a prop holds a list of them when a parent merges its own listener in. */
/** The page's search handler. */

export interface ComboboxOption {
    value: string | number;
    label: string;
    disabled?: boolean;
    /** Heading to list the option under. Options without one sit above the headed groups. */
    group?: string;
    /** Whatever the page wants back in the `#option` and `#selected` slots (a person's avatar and e-mail). Never read by the combobox. */
    data?: unknown;
}

defineOptions({ inheritAttrs: false });

const props = defineProps({
    options: { type: Array as PropType<ComboboxOption[]>, required: true },
    /** Where the overlay opens: inside the environment's viewport (or the dialog it is opened from). */
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    placeholder: { type: String, default: 'Select…' },
    multiple: { type: Boolean, default: false },
    searchable: { type: Boolean, default: false },
    /**
     * With `searchable`: narrow the list by what is typed, matching the label
     * anywhere in it. For options the page already holds; leave it off when the
     * host answers `search` with a server query.
     */
    filterLocally: { type: Boolean, default: false },
    clearable: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    id: { type: String, default: undefined },
});
const t = useTranslate(() => props.componentEnvironment);


// v-model: single value (string|number|null) for single-select,
// array (string[]|number[]) for multi-select.
const model = defineModel<string | number | null | (string | number)[]>({ default: null });

// Open state. Two-way so callers may control it programmatically (e.g. forcing
// the dropdown open in a story/screenshot); defaults to false, so uncontrolled
// callers behave exactly as before (reka toggles it via the v-model:open binding).
const open = defineModel<boolean>('open', { default: false });

const emit = defineEmits<{
    change: [value: string | number | (string | number)[] | null];
    search: [text: string];
}>();

function search(text: string): void {
    emit('search', text);
}

// FormField context when present; explicit null default standalone (never throws).
const field = useFormFieldContext();

const useIdFallback = useId();

// Explicit prop-override-wins → field → standalone-default.
const resolvedId = computed(() => props.id ?? field?.id ?? useIdFallback);

const isInvalid = computed(() => props.invalid || (field?.invalid.value ?? false));
const isRequired = computed(() => field?.required || undefined);
const resolvedDescribedBy = computed(() => field?.describedBy);

// Search text shown in the input (searchable mode only).
const searchText = ref('');

// When the combobox closes, reset the search input so options refresh on next open.
watch(open, isOpen => {
    if (!isOpen) {
        searchText.value = '';
    }
});

// The input holds what the person typed: it starts empty each time the list opens (the SDK would show the
// selected label there, which a search would read as text to filter by).
const query = ref('');
function onOpenChange(next: boolean): void {
    open.value = next;
    if (next) {
        query.value = '';
        searchText.value = '';
    }
}
function onQueryChange(next: string, details: { reason: string }): void {
    query.value = next;
    // Only typing is a search; choosing an item or closing rewrites the text without one.
    if (details.reason === 'input-change') {
        searchText.value = next;
        search(next);
    }
}

// Options split into the ungrouped ones and one block per heading, headings in
// the order they first appear. Without any `group` this is a single plain list.
const visibleOptions = computed(() => {
    const needle = searchText.value.trim().toLowerCase();
    if (!props.searchable || !props.filterLocally || needle === '') return props.options;
    return props.options.filter(o => o.label.toLowerCase().includes(needle));
});
const ungroupedOptions = computed(() => visibleOptions.value.filter(o => !o.group));
const groupedOptions = computed(() => {
    const groups = new Map<string, ComboboxOption[]>();
    for (const option of visibleOptions.value) {
        if (!option.group) continue;
        groups.set(option.group, [...(groups.get(option.group) ?? []), option]);
    }
    return [...groups].map(([heading, options]) => ({ heading, options }));
});

// Label(s) shown on the trigger button for the selected value(s).
const selectedLabels = computed((): string => {
    if (props.multiple) {
        const values = Array.isArray(model.value) ? model.value : [];
        if (values.length === 0) return '';
        if (values.length === 1) {
            return props.options.find(o => o.value === values[0])?.label ?? String(values[0]);
        }
        return `${values.length} selected`;
    }
    if (model.value === null || model.value === undefined) return '';
    return props.options.find(o => o.value === model.value)?.label ?? String(model.value);
});

const isSelected = (option: ComboboxOption): boolean =>
    Array.isArray(model.value) ? model.value.includes(option.value) : option.value === model.value;

/** The single selected option, for the `#selected` slot. */
const selectedOption = computed((): ComboboxOption | undefined =>
    props.multiple || model.value === null || model.value === undefined || Array.isArray(model.value)
        ? undefined
        : props.options.find(o => o.value === model.value),
);

const hasValue = computed((): boolean => {
    if (props.multiple) {
        return Array.isArray(model.value) && model.value.length > 0;
    }
    return model.value !== null && model.value !== undefined;
});

function clearValue(): void {
    model.value = props.multiple ? [] : null;
    search('');
}

// The SDK's values are text; an option's value may be a number, so a choice is looked up by its text and handed
// back as the option's own value.
const textOf = (value: string | number): string => String(value);
const sdkValue = computed<string | string[] | null>(() => {
    if (props.multiple) return Array.isArray(model.value) ? model.value.map(textOf) : [];
    return model.value === null || model.value === undefined || Array.isArray(model.value) ? null : textOf(model.value);
});
// The items the SDK root knows, as Select hands them over: the bridge names an option by its label, never by the text its
// rows happen to draw (a name and an e-mail in separate parts would read run together).
const sdkItems = computed(() => props.options.map(option => ({ value: textOf(option.value), label: option.label, disabled: option.disabled })));
function onValueChange(next: unknown): void {
    const valueOf = (text: string): string | number => props.options.find(option => textOf(option.value) === text)?.value ?? text;
    const chosen = props.multiple
        ? Array.isArray(next)
            ? next.map(text => valueOf(String(text)))
            : []
        : next === null || next === undefined || next === ''
          ? null
          : valueOf(String(next));
    model.value = chosen;
    emit('change', chosen);
    // A pick closes the list, as the Combobox always did (the SDK would keep a multiple list open).
    open.value = false;
}

// The list is anchored to the trigger, which shows the value and opens it: the button the combobox draws, or the
// element a page gives in the `#trigger` slot (a menu row that opens the list), which then is the trigger.
const trigger = ref<{ $el: HTMLElement } | null>(null);
const customTriggerElement = ref<HTMLElement | null>(null);
const triggerElement = computed(() => customTriggerElement.value ?? trigger.value?.$el ?? null);
const container = computed(() => overlayContainer(triggerElement.value, props.componentEnvironment));

const slots = useSlots();
const attrs = useAttrs();

function firstElementNode(nodes: VNode[]): VNode | null {
    for (const node of nodes) {
        if (node.type === Comment) continue;
        if (node.type === Fragment) {
            const inner = firstElementNode((node.children as VNode[]) ?? []);
            if (inner) return inner;
            continue;
        }
        return node;
    }

    return null;
}

function renderCustomTrigger(sdkProps: Record<string, unknown>): VNode | null {
    const nodes = slots.trigger?.() ?? [];
    // A trigger that carries an id of its own (a label points at it) keeps it: the SDK's would replace it.
    const ownId = firstElementNode(nodes)?.props?.id as string | undefined;

    return cloneSdkTrigger(
        nodes,
        sdkProps,
        { ...attrs, ...(ownId ? { id: ownId } : {}) },
        element => (customTriggerElement.value = element instanceof HTMLElement ? element : null),
    );
}

// A component of its own with one identity for the life of this one: a new function each render would mount the trigger afresh every time, losing its focus.
const CustomTrigger = (nodeProps: { sdkProps: Record<string, unknown> }) => renderCustomTrigger(nodeProps.sdkProps);

// Shared trigger class — styled to match TextInput/Select bordered look.
const triggerBase =
    'flex w-full min-w-0 items-center justify-between rounded-md border border-input bg-card h-9 px-3 text-sm shadow-sm transition-[color,box-shadow] duration-200 outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';
const triggerFocus = 'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]';
const triggerInvalid = 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/30';
const contentClass =
    'pointer-events-auto z-popover w-[200px] min-w-[var(--anchor-width)] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md outline-none';
const itemClass =
    "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";
</script>

<template>
    <SdkCombobox
        :value="sdkValue"
        :items="sdkItems"
        :multiple="multiple"
        :disabled="disabled"
        :required="isRequired"
        :filter="searchable && filterLocally ? 'contains' : false"
        autoHighlight="always"
        :open="open"
        @value-change="onValueChange"
        :query="query"
        @open-change="onOpenChange"
        @query-change="onQueryChange"
    >
        <!-- The trigger: a button that shows the selected label(s) and opens the list. The clear button sits
             beside it, not in it: a button inside a button is not accessible. -->
        <ComboboxTrigger v-if="$slots.trigger">
            <template #render="{ props: sdkProps }">
                <CustomTrigger :sdkProps="sdkProps" />
            </template>
        </ComboboxTrigger>
        <div v-else class="relative w-full">
            <ComboboxTrigger
                ref="trigger"
                :id="resolvedId"
                :aria-invalid="isInvalid || undefined"
                :aria-required="isRequired"
                :aria-describedby="resolvedDescribedBy"
                :class="cn(triggerBase, triggerFocus, isInvalid && triggerInvalid, clearable && hasValue && 'pe-14')"
                v-bind="{ ...$attrs }"
            >
                <span :class="['flex-1 truncate text-start', hasValue ? 'text-foreground' : 'text-muted-foreground']">
                    <slot v-if="selectedOption && $slots.selected" name="selected" :option="selectedOption" />
                    <template v-else>{{ hasValue ? selectedLabels : placeholder }}</template>
                </span>
                <ChevronDown aria-hidden="true" class="ms-2 size-4 shrink-0 opacity-50" :class="{ 'rotate-180': open }" />
            </ComboboxTrigger>
            <ComboboxClear
                v-if="clearable && hasValue"
                class="absolute end-8 top-1/2 -translate-y-1/2 rounded-sm opacity-50 hover:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
                :aria-label="t('stock-combobox-clear-selection')"
                @click.stop="clearValue"
            >
                <X aria-hidden="true" class="size-3.5" />
            </ComboboxClear>
        </div>

        <!-- The list looks as it always has: a bordered popover, the search field on top (with its icon), a
             scrolling body, headings over groups. The UI SDK underneath gives it the combobox behaviour. -->
        <ComboboxContent inline :container="container" :anchor="triggerElement" :class="contentClass">
            <div v-if="searchable" class="flex h-9 items-center gap-2 border-b px-3" data-slot="command-input-wrapper">
                <Search aria-hidden="true" class="size-4 shrink-0 opacity-50" />
                <ComboboxInput
                    :aria-label="t('stock-combobox-search-options')"
                    class="flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    :placeholder="t('stock-combobox-search')"
                    autofocus
                />
            </div>
            <!-- Without `searchable` there is no field to see; the input is there only for the keyboard (type to jump, arrows). -->
            <ComboboxInput v-else :aria-label="t('stock-combobox-choose-an-option')" class="sr-only" autofocus />

            <div class="max-h-[300px] scroll-py-1 overflow-y-auto overflow-x-hidden" data-slot="combobox-viewport">
                <ComboboxEmpty class="py-6 text-center text-sm empty:hidden">{{ t('stock-combobox-no-options') }}</ComboboxEmpty>
                <ComboboxList>
                    <ComboboxItem
                        v-for="option in ungroupedOptions"
                        :key="String(option.value)"
                        :value="textOf(option.value)"
                        :label="option.label"
                        :aria-label="option.label"
                        :disabled="option.disabled"
                        :class="itemClass"
                    >
                        <slot name="option" :option="option" :selected="isSelected(option)">{{ option.label }}</slot>
                    </ComboboxItem>
                    <ComboboxGroup v-for="group in groupedOptions" :key="group.heading" class="overflow-hidden p-1 text-foreground">
                        <ComboboxGroupLabel class="px-2 py-1.5 text-xs font-medium text-muted-foreground">{{ group.heading }}</ComboboxGroupLabel>
                        <ComboboxItem
                            v-for="option in group.options"
                            :key="String(option.value)"
                            :value="textOf(option.value)"
                            :label="option.label"
                            :aria-label="option.label"
                            :disabled="option.disabled"
                            :class="itemClass"
                        >
                            <slot name="option" :option="option" :selected="isSelected(option)">{{ option.label }}</slot>
                        </ComboboxItem>
                    </ComboboxGroup>
                </ComboboxList>
            </div>
        </ComboboxContent>
    </SdkCombobox>
</template>
