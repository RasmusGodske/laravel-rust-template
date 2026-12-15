import { describe, it, expect } from 'vitest';
import { renderQueryBuilder } from './QueryBuilder.harness';

describe('QueryBuilder', () => {
    describe('empty', () => {
        it('offers to add the first filter and holds no groups', async () => {
            const b = await renderQueryBuilder();
            expect(b.hasText('+ Add filter')).toBe(true);
            expect(b.groupCount()).toBe(0);
        });
    });

    describe('adding', () => {
        it('a first filter is one group with one rule on the first field and its first condition', async () => {
            const b = await renderQueryBuilder();
            await b.addFilter();

            expect(b.groupCount()).toBe(1);
            expect(b.value()[0].sentences).toEqual([{ field: 'name', type: 'string', condition: '=', criteria: null, preOperator: 'AND' }]);
        });

        it('shows the criteria input of the chosen condition, and writes what is typed into the rule', async () => {
            const b = await renderQueryBuilder();
            await b.addFilter();
            await b.type('Enter text', 'acme');

            expect(b.value()[0].sentences[0].criteria).toBe('acme');
        });

        it('adds a rule to the same group joined by AND', async () => {
            const b = await renderQueryBuilder();
            await b.addFilter();
            await b.addRule();

            expect(b.groupCount()).toBe(1);
            expect(b.ruleCount()).toBe(2);
            expect(b.value()[0].sentences[1].preOperator).toBe('AND');
        });

        it('adds a second group, joined to the first by AND', async () => {
            const b = await renderQueryBuilder();
            await b.addFilter();
            await b.addGroup();

            expect(b.groupCount()).toBe(2);
            expect(b.value()[1].preOperator).toBe('AND');
        });
    });

    describe('a new rule', () => {
        it('starts a boolean first field as true, as if the field had been picked', async () => {
            const b = await renderQueryBuilder({ fields: [{ key: 'is_paid', label: 'Is paid', type: 'boolean' }] });
            await b.addFilter();

            expect(b.value()[0].sentences[0].criteria).toBe(true);
        });
    });

    describe('joining', () => {
        it('lets the AND between two rules become OR', async () => {
            const b = await renderQueryBuilder();
            await b.addFilter();
            await b.addRule();
            await b.chooseOperator('OR');

            expect(b.value()[0].sentences[1].preOperator).toBe('OR');
        });
    });

    describe('deleting', () => {
        it('removes a rule', async () => {
            const b = await renderQueryBuilder();
            await b.addFilter();
            await b.addRule();
            await b.deleteRule(0);

            expect(b.ruleCount()).toBe(1);
        });

        it('removes the group with its last rule, back to the empty state', async () => {
            const b = await renderQueryBuilder();
            await b.addFilter();
            await b.deleteRule(0);

            expect(b.groupCount()).toBe(0);
            expect(b.hasText('+ Add filter')).toBe(true);
        });
    });

    describe('saved filters', () => {
        const saved = [
            {
                preOperator: 'AND' as const,
                sentences: [
                    { field: 'quantity', type: 'integer', condition: '>=', criteria: '3', preOperator: 'AND' as const },
                    { field: 'is_paid', type: 'boolean', condition: '=', criteria: true, preOperator: 'OR' as const },
                ],
            },
        ];

        it('shows each rule with the input of its kind', async () => {
            const b = await renderQueryBuilder({ value: saved });
            expect(b.hasPlaceholder('Enter integer')).toBe(true);
            expect(b.ruleCount()).toBe(2);
        });

        it('does not change a saved filter by showing it', async () => {
            const b = await renderQueryBuilder({ value: saved });
            expect(b.value()).toEqual(saved);
        });
    });

    describe('when the page replaces the filter', () => {
        it('follows it, and goes back to the empty state for an empty one', async () => {
            const b = await renderQueryBuilder();
            await b.addFilter();
            await b.replaceValue([]);

            expect(b.hasText('+ Add filter')).toBe(true);
            expect(b.groupCount()).toBe(0);
        });

        it('shows the rules of a filter loaded later', async () => {
            const b = await renderQueryBuilder();
            await b.replaceValue([
                { preOperator: 'AND', sentences: [{ field: 'quantity', type: 'integer', condition: '>=', criteria: 4, preOperator: 'AND' }] },
            ]);

            expect(b.hasPlaceholder('Enter integer')).toBe(true);
        });
    });

    describe('money', () => {
        it('starts a money rule as an empty amount in the default currency', async () => {
            const b = await renderQueryBuilder({ fields: [{ key: 'price', label: 'Price', type: 'money' }] });
            await b.addFilter();

            expect(b.value()[0].sentences[0].criteria).toEqual({ type: 'money', amount: null, currency: 'EUR', currencies: null });
            expect(b.hasPlaceholder('Enter amount')).toBe(true);
        });
    });

    describe('criteria the host draws', () => {
        const dateField = [{ key: 'created_at', label: 'Created at', type: 'datetime' }];

        it('hands the kind to the criteria slot, and takes back what it updates', async () => {
            const b = await renderQueryBuilder({ fields: dateField, withCriteriaSlot: true });
            await b.addFilter();
            await b.drawCriteria();

            expect(b.value()[0].sentences[0].criteria).toBe('picked-for-datetime');
        });

        it('shows a disabled placeholder for a kind nobody draws', async () => {
            const b = await renderQueryBuilder({ fields: dateField });
            await b.addFilter();

            expect(b.hasPlaceholder('Criteria')).toBe(true);
        });
    });
});
