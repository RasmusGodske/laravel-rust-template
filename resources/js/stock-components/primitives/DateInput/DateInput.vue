<script setup lang="ts">
import { directionalIcon } from '@/stock-components/lib/directionalIcon';
/**
 * The stock date input.
 */
import { ref, computed, h, useId } from 'vue';
import type { PropType } from 'vue';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-vue-next';
import {
    CalendarDay,
    CalendarGrid,
    CalendarMonthSelect,
    CalendarYearSelect,
    CalendarNext,
    CalendarPrevious,
    CalendarWeekday,
    CalendarWeekdays,
    CalendarWeeks,
    DatePicker,
    DatePickerContent,
    DatePickerTrigger,
} from '@ui-sdk/vue/date-picker';
import { Button } from '@/stock-components/primitives/Button';
import { buttonVariants } from '@/stock-components/ui/button';
import { cn } from '@/stock-components/lib/cn';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { overlayContainer } from '@/stock-components/lib/overlayContainer';
import { cloneSdkTrigger } from '@/stock-components/lib/cloneSdkTrigger';

import { useTranslate } from '@/stock-components/lib/generated';

/** What a page's change handler looks like; a prop holds a list of them when a parent merges its own listener in. */

const props = defineProps({
    /** Where the overlay opens: inside the environment's viewport (or the dialog it is opened from). */
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    // --- Input identity / a11y ---
    id: {
        type: String,
        default: undefined,
    },
    ariaLabel: {
        type: String,
        default: undefined,
    },
    placeholder: {
        type: String,
        default: 'Pick a date',
    },

    // --- Calendar bounds ---
    minDate: {
        type: String as PropType<string>,
        default: undefined,
    },
    maxDate: {
        type: String as PropType<string>,
        default: undefined,
    },

    // --- Behavior ---
    invalid: {
        type: Boolean,
        default: false,
    },
    disabled: {
        type: Boolean,
        default: false,
    },
    // Adds a "Clear" action to the popover footer (visible only while a value is set).
    // Set it on every input whose value is optional and has no clear control of its own.
    clearable: {
        type: Boolean,
        default: false,
    },

    // --- Layout ---
    fullWidth: {
        type: Boolean,
        default: false,
    },

    // --- Test hooks ---
    dataTestId: {
        type: String,
        default: undefined,
    },
    triggerDataTestId: {
        type: String,
        default: undefined,
    },
});
const t = useTranslate(() => props.componentEnvironment);


const model = defineModel<string | null>({ default: null });

// Open state. Two-way so callers may control it programmatically (e.g. forcing
// the calendar open in a story/screenshot); defaults to false, so uncontrolled
// callers behave exactly as before (the popover toggles it via v-model:open).
const open = defineModel<boolean>('open', { default: false });

const emit = defineEmits<{
    change: [day: string | null];
}>();

function changeDay(next: string | null): void {
    model.value = next;
    emit('change', next);
}

// FormField inject contract — mirrors TextInput/Select. Inside a <FormField> the
// trigger binds the field's generated id (so its <label for> associates), the
// reactive invalid state, required state, and aria-describedby (the error link);
// standalone it falls back to its own id and honors its own `invalid` prop.
const field = useFormFieldContext();
const inField = field !== null;
const useIdFallback = useId();
const resolvedId = computed(() => props.id ?? field?.id ?? useIdFallback);
const isInvalid = computed(() => props.invalid || (field?.invalid.value ?? false));
const isRequired = computed(() => field?.required || undefined);
const resolvedDescribedBy = computed(() => field?.describedBy);

// Formats a YYYY-MM-DD string to a human-readable label
function formatLabel(value: string): string {
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

// The day Today picks, and whether the bounds allow it.
const todayText = computed(() => {
    const now = props.componentEnvironment.now;
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
});
const isTodayDisabled = computed(
    () => (props.minDate !== undefined && todayText.value < props.minDate) || (props.maxDate !== undefined && todayText.value > props.maxDate),
);

// Choosing a day closes the calendar. Clicking the chosen day again never clears it.
function onValueChange(next: unknown): void {
    if (typeof next === 'string') changeDay(next);
    open.value = false;
}

function onOpenChange(isOpen: boolean): void {
    if (isOpen) popupContainer.value = overlayContainer(triggerElement.value, props.componentEnvironment);
    open.value = isOpen;
}

function selectToday(): void {
    changeDay(todayText.value);
    open.value = false;
}

function clearDate(): void {
    changeDay(null);
    open.value = false;
}

const triggerElement = ref<Element | null>(null);

// Inside a dialog the calendar is drawn inside it: a dialog that traps focus would pull focus back from a calendar drawn outside it, and the calendar would close the moment it opened. Found when the calendar opens, before it is drawn.
const popupContainer = ref<Element | undefined>(undefined);

const triggerClass = computed(() =>
    cn(
        'justify-start gap-2 border border-input bg-card font-normal',
        props.fullWidth ? 'w-full' : '',
        isInvalid.value ? 'border-destructive' : '',
        !model.value ? 'text-muted-foreground' : 'text-foreground',
    ),
);

/** The button that shows the day: a stock Button that becomes the SDK's trigger. */
function renderTrigger(sdkProps: Record<string, unknown>) {
    // What names and describes the button is set last, so it wins over the SDK's own id and label.
    const button = h(Button, { variant: 'ghost', disabled: props.disabled, class: triggerClass.value }, () => [
        h('span', { class: 'flex-1 text-start text-sm' }, model.value ? formatLabel(model.value) : props.placeholder),
        h(CalendarDays, { 'aria-hidden': 'true', size: 14 }),
    ]);
    const named = {
        id: resolvedId.value,
        'aria-label': inField ? undefined : (props.ariaLabel ?? props.placeholder),
        'aria-invalid': isInvalid.value || undefined,
        'aria-required': isRequired.value,
        'aria-describedby': resolvedDescribedBy.value,
        'data-testid': props.triggerDataTestId,
    };

    return cloneSdkTrigger([button], sdkProps, named, element => (triggerElement.value = element));
}

// A component of its own with one identity for the life of this one: a new object each render would make Vue mount the trigger afresh every time, losing its focus.
const TriggerNode = (nodeProps: { sdkProps: Record<string, unknown> }) => renderTrigger(nodeProps.sdkProps);

// Joined as the old calendar joined them (no class merge): both the recipe's and these sizes stay on the button.
const navButtonClass = [buttonVariants({ variant: 'outline' }), 'size-7 bg-transparent p-0 opacity-50 hover:opacity-100'];
const selectClass =
    'date-input-select text-sm font-medium bg-transparent border-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-ring/50 rounded px-2 py-0.5 hover:bg-slate-100 transition-colors';
const contentClass =
    'bg-popover text-popover-foreground pointer-events-auto z-popover rounded-md border shadow-md outline-hidden w-auto p-0 data-[open]:animate-in data-[closed]:animate-out data-[closed]:fade-out-0 data-[open]:fade-in-0 data-[closed]:zoom-out-95 data-[open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--transform-origin)';
// The day looks as the old calendar's day button did (captured in DateInput.look.json), now on the SDK's own cell.
const dayClass =
    "[&[data-today]:not([data-selected])]:bg-accent [&[data-today]:not([data-selected])]:text-accent-foreground [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0 aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-selected:opacity-100 cursor-default data-[disabled]:opacity-50 data-[disabled]:text-muted-foreground data-[outside-view]:text-muted-foreground data-[selected]:bg-primary data-[selected]:focus:bg-primary data-[selected]:focus:text-primary-foreground data-[selected]:hover:bg-primary data-[selected]:hover:text-primary-foreground data-[selected]:opacity-100 data-[selected]:text-primary-foreground data-[unavailable]:line-through data-[unavailable]:text-destructive-foreground disabled:opacity-50 disabled:pointer-events-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 font-normal gap-2 has-[>svg]:px-3 hover:bg-accent hover:text-accent-foreground inline-flex items-center justify-center outline-none p-0 rounded-md shrink-0 size-8 text-sm transition-all whitespace-nowrap data-[outside]:text-muted-foreground";
</script>

<template>
    <DatePicker
        weekdayFormat="narrow"
        :container="popupContainer"
        :value="model"
        :min="minDate"
        :max="maxDate"
        :disabled="disabled"
        :open="open"
        @value-change="onValueChange"
        @open-change="onOpenChange"
    >
        <DatePickerTrigger>
            <template #render="{ props: sdkProps }">
                <TriggerNode :sdkProps="sdkProps" />
            </template>
        </DatePickerTrigger>

        <DatePickerContent inline align="start" :class="contentClass" :data-testid="dataTestId">
            <div class="p-3">
                <div class="flex items-center justify-between mb-4 relative pt-1">
                    <CalendarPrevious :class="navButtonClass" :aria-label="t('stock-date-input-go-to-previous-month')">
                        <ChevronLeft :class="directionalIcon" aria-hidden="true" class="size-4" />
                    </CalendarPrevious>

                    <div class="flex items-center gap-1">
                        <CalendarMonthSelect :class="selectClass" />
                        <CalendarYearSelect :class="selectClass" />
                    </div>

                    <CalendarNext :class="navButtonClass" :aria-label="t('stock-date-input-go-to-next-month')">
                        <ChevronRight :class="directionalIcon" aria-hidden="true" class="size-4" />
                    </CalendarNext>
                </div>

                <div class="flex flex-col gap-y-4 sm:flex-row sm:gap-x-4 sm:gap-y-0 mt-2">
                    <!-- The SDK draws the rows itself, so their flex layout is set in the style block. -->
                    <CalendarGrid class="w-full border-collapse space-x-1">
                        <CalendarWeekdays v-slot="{ index }">
                            <CalendarWeekday :index="index" class="text-muted-foreground rounded-md w-8 font-normal text-[0.8rem]" />
                        </CalendarWeekdays>
                        <CalendarWeeks v-slot="{ cell }">
                            <CalendarDay :value="cell.date" :class="dayClass" />
                        </CalendarWeeks>
                    </CalendarGrid>
                </div>
            </div>

            <!-- Footer: "Clear" (clearable + value set) and the "Today" shortcut, which picks today as a grid day click does -->
            <div class="flex justify-end gap-1 border-t border-border p-2">
                <Button v-if="clearable && model" type="button" variant="ghost" size="sm" :aria-label="t('stock-date-input-clear-date')" @click="clearDate">{{ t('stock-date-input-clear') }}</Button>
                <Button type="button" variant="ghost" size="sm" :disabled="isTodayDisabled" @click="selectToday">{{ t('stock-date-input-today') }}</Button>
            </div>
        </DatePickerContent>
    </DatePicker>
</template>

<style scoped>
.date-input-select {
    -webkit-appearance: none;
    -moz-appearance: none;
    appearance: none;
    background-image: none;
}

:deep(thead tr) {
    display: flex;
}

:deep(tbody tr) {
    display: flex;
    width: 100%;
    margin-top: 0.5rem;
}

.date-input-select::-ms-expand {
    display: none;
}
</style>
