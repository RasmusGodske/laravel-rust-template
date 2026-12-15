<script setup lang="ts">
import { directionalIcon } from '@/stock-components/lib/directionalIcon';
/**
 * Canonical DateTimeInput primitive — a single date + time picker.
 *
 * One read-only trigger button opens one popover holding a calendar (date) and a segmented time field — not two
 * separate fields. The value is a single `YYYY-MM-DDTHH:mm` string (or null); the time defaults to 00:00 when only a
 * date is picked. The time segments follow the design-system locale (24-hour for da-DK, 12-hour + AM/PM for en).
 * Implements the FormField contract like DateInput.
 */
import type { PropType } from 'vue';
import { computed, h, ref, useId } from 'vue';
import { CalendarClock, ChevronLeft, ChevronRight } from 'lucide-vue-next';
import {
    CalendarDay,
    CalendarGrid,
    CalendarHeading,
    CalendarNext,
    CalendarPrevious,
    CalendarWeekday,
    CalendarWeekdays,
    CalendarWeeks,
    DatePicker,
    DatePickerContent,
    DatePickerTrigger,
} from '@ui-sdk/vue/date-picker';
import { TimeInput, TimeInputSegment } from '@ui-sdk/vue/time-input';
import { DateFormatter, getLocalTimeZone, parseDateTime } from '@internationalized/date';
import { buttonVariants } from '@/stock-components/ui/button';
import { useDesignSystemLocale } from '@/stock-components/lib/locale';
import { useFormFieldContext } from '@/stock-components/lib/useFormField';
import { cloneSdkTrigger } from '@/stock-components/lib/cloneSdkTrigger';
import { Button } from '@/stock-components/primitives/Button';
import { cn } from '@/stock-components/lib/cn';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { overlayContainer } from '@/stock-components/lib/overlayContainer';

import { useTranslate } from '@/stock-components/lib/generated';

/** What a page's change handler looks like; a prop holds a list of them when a parent merges its own listener in. */

const props = defineProps({
    /** Where the overlay opens: inside the environment's viewport (or the dialog it is opened from). */
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    id: { type: String, default: undefined },
    ariaLabel: { type: String, default: undefined },
    placeholder: { type: String, default: 'Pick date & time' },
    minDate: { type: String as PropType<string>, default: undefined },
    maxDate: { type: String as PropType<string>, default: undefined },
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    /** Adds a "Clear" action to the popover footer (visible only while a value is set), for an optional value. */
    clearable: { type: Boolean, default: false },
    fullWidth: { type: Boolean, default: false },
    dataTestId: { type: String, default: undefined },
    triggerDataTestId: { type: String, default: undefined },
});
const t = useTranslate(() => props.componentEnvironment);


/** Always a `YYYY-MM-DDTHH:mm` string or null. */
const model = defineModel<string | null>({ default: null });

const open = defineModel<boolean>('open', { default: false });

const emit = defineEmits<{
    change: [moment: string | null];
}>();

const locale = useDesignSystemLocale();
const timeZone = getLocalTimeZone();

const field = useFormFieldContext();
const inField = field !== null;
const useIdFallback = useId();
const resolvedId = computed(() => props.id ?? field?.id ?? useIdFallback);
const isInvalid = computed(() => props.invalid || (field?.invalid.value ?? false));
const isRequired = computed(() => field?.required || undefined);
const resolvedDescribedBy = computed(() => field?.describedBy);

/** The day part, the SDK calendar's value (`YYYY-MM-DD`). */
const datePart = computed<string | null>(() => (model.value ? model.value.slice(0, 10) : null));
/** The time part (`HH:mm`). */
const timePart = computed<string | null>(() => (model.value ? model.value.slice(11, 16) : null));

const labelFormatter = computed(() => new DateFormatter(locale, { dateStyle: 'medium', timeStyle: 'short' }));
const label = computed(() => {
    if (!model.value) return props.placeholder;
    try {
        return labelFormatter.value.format(parseDateTime(model.value).toDate(timeZone));
    } catch {
        return props.placeholder;
    }
});

const pad = (value: number): string => String(value).padStart(2, '0');
const todayText = (): string => {
    const now = props.componentEnvironment.now;
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

function changeMoment(next: string | null): void {
    model.value = next;
    emit('change', next);
}

// Choosing a day keeps the popover open (the time is next) and the time as it was, 00:00 when there is none.
function onDateChange(next: unknown): void {
    if (typeof next === 'string') changeMoment(`${next}T${timePart.value ?? '00:00'}`);
}

// The time field is the SDK's time input: its value is the time alone (`HH:mm`), and a change keeps the day.
function onTimeChange(next: string | null): void {
    if (next) changeMoment(`${datePart.value ?? todayText()}T${next.slice(0, 5)}`);
}

function setNow(): void {
    const now = props.componentEnvironment.now;
    changeMoment(`${todayText()}T${pad(now.getHours())}:${pad(now.getMinutes())}`);
}

function clearValue(): void {
    changeMoment(null);
    open.value = false;
}

const triggerElement = ref<Element | null>(null);
// Inside a dialog the calendar is drawn inside it: a dialog that traps focus would pull focus back from one drawn outside it.
const popupContainer = ref<Element | undefined>(undefined);
function onOpenChange(isOpen: boolean): void {
    if (isOpen) popupContainer.value = overlayContainer(triggerElement.value, props.componentEnvironment);
    open.value = isOpen;
}

/** The button that shows the value: a stock Button that becomes the SDK's trigger. */
function renderTrigger(sdkProps: Record<string, unknown>) {
    const button = h(
        Button,
        {
            variant: 'ghost',
            disabled: props.disabled,
            class: cn(
                'justify-start gap-2 border border-input bg-card font-normal',
                props.fullWidth ? 'w-full' : '',
                isInvalid.value ? 'border-destructive' : '',
                model.value ? 'text-foreground' : 'text-muted-foreground',
            ),
        },
        () => [h(CalendarClock, { 'aria-hidden': 'true', size: 14 }), h('span', { class: 'flex-1 text-start text-sm' }, label.value)],
    );
    const named = {
        id: resolvedId.value,
        'aria-label': inField ? undefined : props.ariaLabel,
        'aria-invalid': isInvalid.value || undefined,
        'aria-required': isRequired.value,
        'aria-describedby': resolvedDescribedBy.value,
        'data-testid': props.triggerDataTestId,
    };

    return cloneSdkTrigger([button], sdkProps, named, element => (triggerElement.value = element));
}

// A component of its own with one identity for the life of this one: a new object each render would mount the trigger afresh every time, losing its focus.
const TriggerNode = (nodeProps: { sdkProps: Record<string, unknown> }) => renderTrigger(nodeProps.sdkProps);

// The calendar looks as it always did (DateTimeInput.look.json): the same nav buttons, heading and days as DateInput's.
const navButtonClass = cn(buttonVariants({ variant: 'outline' }), 'size-7 bg-transparent p-0 opacity-50 hover:opacity-100 absolute');
const contentClass =
    'bg-popover text-popover-foreground pointer-events-auto z-popover rounded-md border shadow-md outline-hidden w-auto p-0 data-[open]:animate-in data-[closed]:animate-out data-[closed]:fade-out-0 data-[open]:fade-in-0 data-[closed]:zoom-out-95 data-[open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--transform-origin)';
const dayClass =
    "[&[data-today]:not([data-selected])]:bg-accent [&[data-today]:not([data-selected])]:text-accent-foreground [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0 aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-selected:opacity-100 cursor-default data-[disabled]:opacity-50 data-[disabled]:text-muted-foreground data-[outside-view]:text-muted-foreground data-[selected]:bg-primary data-[selected]:focus:bg-primary data-[selected]:focus:text-primary-foreground data-[selected]:hover:bg-primary data-[selected]:hover:text-primary-foreground data-[selected]:opacity-100 data-[selected]:text-primary-foreground data-[unavailable]:line-through data-[unavailable]:text-destructive-foreground disabled:opacity-50 disabled:pointer-events-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 font-normal gap-2 has-[>svg]:px-3 hover:bg-accent hover:text-accent-foreground inline-flex items-center justify-center outline-none p-0 rounded-md shrink-0 size-8 text-sm transition-all whitespace-nowrap data-[outside]:text-muted-foreground";
</script>

<template>
    <DatePicker
        weekdayFormat="narrow"
        :closeOnSelect="false"
        :container="popupContainer"
        :value="datePart"
        :min="minDate"
        :max="maxDate"
        :disabled="disabled"
        :open="open"
        @value-change="onDateChange"
        @open-change="onOpenChange"
    >
        <DatePickerTrigger>
            <template #render="{ props: sdkProps }">
                <TriggerNode :sdkProps="sdkProps" />
            </template>
        </DatePickerTrigger>

        <DatePickerContent inline align="start" :class="contentClass" :data-testid="dataTestId">
            <div class="p-3">
                <div class="flex items-center justify-center pt-1 relative w-full">
                    <CalendarPrevious :class="cn(navButtonClass, 'start-1')" :aria-label="t('stock-date-time-input-go-to-previous-month')">
                        <ChevronLeft :class="directionalIcon" aria-hidden="true" class="size-4" />
                    </CalendarPrevious>
                    <CalendarHeading class="text-sm font-medium" />
                    <CalendarNext :class="cn(navButtonClass, 'end-1')" :aria-label="t('stock-date-time-input-go-to-next-month')">
                        <ChevronRight :class="directionalIcon" aria-hidden="true" class="size-4" />
                    </CalendarNext>
                </div>

                <div class="flex flex-col gap-y-4 sm:flex-row sm:gap-x-4 sm:gap-y-0 mt-4">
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

            <div class="flex items-center justify-between gap-3 border-t border-border p-3">
                <span class="text-sm text-muted-foreground">{{ t('stock-date-time-input-time') }}</span>
                <TimeInput
                    v-slot="{ state }"
                    :value="timePart"
                    :locale="locale"
                    granularity="minute"
                    class="inline-flex h-9 items-center rounded-md border border-input bg-card px-2 text-sm text-foreground"
                    @value-change="onTimeChange"
                >
                    <template v-for="segment in state.segments" :key="segment.key">
                        <TimeInputSegment v-if="!segment.editable" :segment="segment" class="px-0.5 text-muted-foreground" />
                        <TimeInputSegment
                            v-else
                            :segment="segment"
                            class="h-auto w-auto rounded border-0 bg-transparent p-0 px-1 text-sm text-foreground shadow-none ring-0 [field-sizing:content] tabular-nums focus:bg-accent focus:text-accent-foreground focus:outline-none focus:ring-0 data-[empty]:text-muted-foreground"
                        />
                    </template>
                </TimeInput>
            </div>
            <div class="flex justify-end border-t border-border p-2">
                <Button
                    v-if="clearable && model"
                    type="button"
                    variant="ghost"
                    size="sm"
                    class="me-1"
                    :aria-label="t('stock-date-time-input-clear-date-and-time')"
                    @click="clearValue"
                    >{{ t('stock-date-time-input-clear') }}</Button
                >
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    :disabled="disabled"
                    :data-testid="triggerDataTestId ? `${triggerDataTestId}--now` : undefined"
                    @click="setNow"
                >
                    {{ t('stock-date-time-input-now') }}
                </Button>
            </div>
        </DatePickerContent>
    </DatePicker>
</template>

<style scoped>
:deep(thead tr) {
    display: flex;
}

:deep(tbody tr) {
    display: flex;
    width: 100%;
    margin-top: 0.5rem;
}
</style>
