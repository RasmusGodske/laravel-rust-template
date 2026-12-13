/**
 * CardSelector's fixtures: its meaningful states as plain data, which the page's artboards and the tests render.
 * `model` is the chosen card's value (the required v-model); the icon slot is left empty.
 */
export interface CardSelectorOption {
    value: string;
    label: string;
    description?: string;
    disabled?: boolean;
}

export interface CardSelectorStoryArgs {
    options: CardSelectorOption[];
    ariaLabel: string;
    columns?: number;
    disabled?: boolean;
    /** The selected option value (seeds the required v-model). */
    model: string;
}

interface CardSelectorStory {
    name: string;
    args: CardSelectorStoryArgs;
}

const pricingOptions: CardSelectorOption[] = [
    { value: 'flat', label: 'Flat rate', description: 'One price on every invoice.' },
    { value: 'tiered', label: 'Tiered', description: 'The price drops as volume grows.' },
    { value: 'custom', label: 'Custom', description: 'Hand-built prices per product.' },
];

/**
 * CardSelector axes: which card is selected (filled slate surface + Check),
 * whether a card carries a description, the `columns` grid width, the whole-grid
 * `disabled` state, and a per-option `disabled` card.
 */
export const cardSelectorStories: CardSelectorStory[] = [
    { name: 'Default', args: { options: pricingOptions, ariaLabel: 'Pricing type', model: 'flat' } },
    { name: 'SecondSelected', args: { options: pricingOptions, ariaLabel: 'Pricing type', model: 'tiered' } },
    { name: 'TwoColumns', args: { options: pricingOptions.slice(0, 2), ariaLabel: 'Pricing type', columns: 2, model: 'flat' } },
    { name: 'Disabled', args: { options: pricingOptions, ariaLabel: 'Pricing type', disabled: true, model: 'flat' } },
    {
        name: 'OptionDisabled',
        args: {
            options: [
                { value: 'flat', label: 'Flat rate', description: 'One price on every invoice.' },
                { value: 'tiered', label: 'Tiered', description: 'The price drops as volume grows.' },
                { value: 'custom', label: 'Custom', description: 'Coming soon.', disabled: true },
            ],
            ariaLabel: 'Pricing type',
            model: 'flat',
        },
    },
];
