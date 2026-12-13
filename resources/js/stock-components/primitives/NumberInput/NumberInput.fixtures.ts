/**
 * NumberInput's fixtures: its meaningful states as plain data, which the page's artboards and the tests render.
 * `value` is the number shown (the v-model); `locale` is fixed so the formatted number reads the same everywhere.
 */
export interface NumberInputStoryArgs {
    value?: number | null;
    /** BCP-47 locale for number formatting (fixed, so the formatted value reads the same everywhere). */
    locale?: string;
    /** Intl.NumberFormatOptions passed through to the formatter. */
    formatOptions?: Intl.NumberFormatOptions;
    invalid?: boolean;
    disabled?: boolean;
    /** Show increment / decrement stepper buttons. */
    steppers?: boolean;
}

interface NumberInputStory {
    name: string;
    args: NumberInputStoryArgs;
}

/**
 * NumberInput axes: the numeric value (formatted by Intl), `invalid`, `disabled`,
 * and `steppers` (opt-in +/- buttons). We cover an empty field, a plain integer,
 * a thousands-grouped value, a two-decimal value, the invalid and disabled
 * states, and the steppers variant. Every state fixes the locale at en-US, so
 * the formatted number is the same everywhere.
 */
export const numberInputStories: NumberInputStory[] = [
    { name: 'Empty', args: { value: null, locale: 'en-US' } },
    { name: 'WithValue', args: { value: 42, locale: 'en-US' } },
    { name: 'Grouped', args: { value: 1500000, locale: 'en-US', formatOptions: { maximumFractionDigits: 0 } } },
    { name: 'Decimal', args: { value: 99.5, locale: 'en-US', formatOptions: { minimumFractionDigits: 2, maximumFractionDigits: 2 } } },
    { name: 'Invalid', args: { value: 7, locale: 'en-US', invalid: true } },
    { name: 'Disabled', args: { value: 7, locale: 'en-US', disabled: true } },
    { name: 'Steppers', args: { value: 3, locale: 'en-US', steppers: true } },
];
