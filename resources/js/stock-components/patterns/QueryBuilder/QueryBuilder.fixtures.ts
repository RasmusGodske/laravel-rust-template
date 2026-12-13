/**
 * QueryBuilder's fixtures: sample fields of every built-in type and its states (empty, one rule, rules in two groups),
 * as plain data, which the page's artboards and the tests render.
 */
import type { QueryBuilderField, QueryBuilderGroup } from './queryBuilderTypes';

export interface QueryBuilderStoryArgs {
    fields: QueryBuilderField[];
    modelValue: QueryBuilderGroup[];
    currencies?: string[];
}

interface QueryBuilderStory {
    name: string;
    args: QueryBuilderStoryArgs;
}

export const storyFields: QueryBuilderField[] = [
    { key: 'name', label: 'Name', type: 'string', group: 'Fields' },
    { key: 'amount', label: 'Amount', type: 'decimal', group: 'Fields' },
    { key: 'quantity', label: 'Quantity', type: 'integer', group: 'Fields' },
    { key: 'is_paid', label: 'Is paid', type: 'boolean', group: 'Fields' },
    { key: 'price', label: 'Price', type: 'money', group: 'Fields' },
    {
        key: 'stage',
        label: 'Stage',
        type: 'select',
        group: 'Fields',
        options: [
            { value: 'won', label: 'Won' },
            { value: 'lost', label: 'Lost' },
        ],
    },
    { key: 'created_at', label: 'Created at', type: 'datetime', group: 'System' },
];

const rule = (field: string, type: string, condition: string, criteria: unknown, preOperator: 'AND' | 'OR' = 'AND') => ({
    field,
    type,
    condition,
    criteria,
    preOperator,
});

const currencies = ['EUR', 'DKK', 'USD'];

export const queryBuilderStories: QueryBuilderStory[] = [
    { name: 'Empty', args: { fields: storyFields, modelValue: [], currencies } },
    {
        name: 'OneRule',
        args: {
            fields: storyFields,
            modelValue: [{ preOperator: 'AND', sentences: [rule('name', 'string', 'LIKE', 'acme')] }],
            currencies,
        },
    },
    {
        name: 'RulesAndGroups',
        args: {
            fields: storyFields,
            modelValue: [
                {
                    preOperator: 'AND',
                    sentences: [
                        rule('name', 'string', 'LIKE', 'acme'),
                        rule('quantity', 'integer', '>=', 3, 'AND'),
                        rule('stage', 'select', '=', 'won', 'OR'),
                    ],
                },
                {
                    preOperator: 'OR',
                    sentences: [
                        rule('is_paid', 'boolean', '=', true),
                        rule('price', 'money', '>', { type: 'money', amount: 500, currency: 'DKK', currencies: null }),
                    ],
                },
            ],
            currencies,
        },
    },
];
