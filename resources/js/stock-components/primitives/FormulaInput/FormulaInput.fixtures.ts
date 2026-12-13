/**
 * FormulaInput's fixtures: its states as plain data, which the page's artboards and the tests render. `value` is the
 * formula's text; the suggestions show while the word being typed starts with `@`.
 */
export interface FormulaInputStoryArgs {
    value?: string;
    placeholder?: string;
    invalid?: boolean;
    disabled?: boolean;
    suggestions?: { label: string; value: string; searchText: string }[];
}

interface FormulaInputStory {
    name: string;
    args: FormulaInputStoryArgs;
}

const SUGGESTIONS = [
    { label: 'Unit price', value: 'unit_price', searchText: 'unit price' },
    { label: 'Tax rate', value: 'tax_rate', searchText: 'tax rate' },
];

export const formulaInputStories: FormulaInputStory[] = [
    { name: 'Default', args: { placeholder: 'e.g. @unit_price * 0.1', suggestions: SUGGESTIONS } },
    { name: 'WithValue', args: { value: 'unit_price * tax_rate', suggestions: SUGGESTIONS } },
    { name: 'Invalid', args: { value: 'unit_price *', invalid: true, suggestions: SUGGESTIONS } },
    { name: 'Disabled', args: { value: 'unit_price', disabled: true, suggestions: SUGGESTIONS } },
];
