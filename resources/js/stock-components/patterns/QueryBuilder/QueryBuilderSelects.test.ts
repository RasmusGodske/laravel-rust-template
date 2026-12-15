import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent } from '@testing-library/vue';
import { renderQueryBuilder } from './QueryBuilder.harness';
import type { QueryBuilderGroup } from './queryBuilderTypes';

// The SDK's popups need these in jsdom (its testing guide).
HTMLElement.prototype.showPopover ??= function () {};
HTMLElement.prototype.hidePopover ??= function () {};
Element.prototype.getAnimations ??= () => [];

afterEach(cleanup);

const rule = (field: string, type: string, condition = '='): QueryBuilderGroup['sentences'][number] => ({
    field,
    type,
    condition,
    criteria: null,
    preOperator: 'AND',
});

const threeRules: QueryBuilderGroup[] = [
    { preOperator: 'AND', sentences: [rule('name', 'string'), rule('amount', 'integer'), rule('name', 'string', 'LIKE')] },
];

/** The selects of the rows: each row's condition select, in order. */
const conditionSelects = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>('[data-testid="query-builder-condition"]')];

describe('the selects of neighbouring rows', () => {
    it('open one at a time: a click opens the select it was made on and no other', async () => {
        const b = await renderQueryBuilder({ value: threeRules });
        const selects = conditionSelects(b.container as HTMLElement);
        expect(selects).toHaveLength(3);

        for (const select of selects) {
            await fireEvent.click(select);
            await new Promise(resolve => setTimeout(resolve, 20));
            const expanded = (b.container as HTMLElement).querySelectorAll('[aria-expanded="true"]');

            expect(expanded).toHaveLength(1);
            expect(expanded[0]).toBe(select);
            await fireEvent.click(select);
            await new Promise(resolve => setTimeout(resolve, 20));
        }
    });

    it('still open one at a time after a rule above was deleted and another added', async () => {
        const b = await renderQueryBuilder({ value: threeRules });
        await b.deleteRule(0);
        await b.addRule();

        const selects = conditionSelects(b.container as HTMLElement);
        expect(selects).toHaveLength(3);
        for (const select of selects) {
            await fireEvent.click(select);
            await new Promise(resolve => setTimeout(resolve, 20));
            const expanded = (b.container as HTMLElement).querySelectorAll('[aria-expanded="true"]');

            expect(
                [...expanded].map(element => element.getAttribute('data-testid') ?? element.getAttribute('aria-label') ?? element.tagName),
            ).toEqual(['query-builder-condition']);
            expect(expanded[0]).toBe(select);
            await fireEvent.click(select);
            await new Promise(resolve => setTimeout(resolve, 20));
        }
    });
});
