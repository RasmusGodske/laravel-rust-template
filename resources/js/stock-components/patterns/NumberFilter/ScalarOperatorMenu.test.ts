import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/vue';
import { MoneyFilter } from '@/stock-components/patterns/MoneyFilter';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

const wait = () => new Promise(resolve => setTimeout(resolve, 200));

describe('MoneyFilter currency menu', () => {
    const mount = () =>
        render(MoneyFilter, {
            props: {
                componentEnvironment: createComponentEnvironment(),
                label: 'L',
                testid: 't',
                open: true,
                currencies: ['DKK', 'EUR', 'SEK'],
            },
        });

    it('lists the currencies it was given', async () => {
        mount();
        await wait();
        await fireEvent.click(document.body.querySelector('[data-testid="t--currency"]') as HTMLElement);
        await wait();

        const items = [...document.body.querySelectorAll('[role="menuitem"]')];
        expect(items.map(item => item.textContent?.trim())).toEqual(['DKK', 'EUR', 'SEK']);
    });

    it('picks a currency from the menu and shows it on the button', async () => {
        mount();
        await wait();
        await fireEvent.click(document.body.querySelector('[data-testid="t--currency"]') as HTMLElement);
        await wait();
        await fireEvent.click(document.body.querySelectorAll('[role="menuitem"]')[1] as HTMLElement);
        await wait();

        expect(document.body.querySelector('[data-testid="t--currency"]')?.textContent?.trim()).toBe('EUR');
    });
});
