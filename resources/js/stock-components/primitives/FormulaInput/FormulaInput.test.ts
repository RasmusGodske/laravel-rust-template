import '@/stock-components/testing/holdWeakRefs';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { defineComponent, h, ref } from 'vue';
import FormulaInput from './FormulaInput.vue';
import { lastWordOf, suggestionsFor, textWithSuggestion } from './formulaWords';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

const SUGGESTIONS = [
    { label: 'Total value (@total_value)', value: '@total_value', searchText: 'Total value total_value' },
    { label: 'Percentage (@percentage)', value: '@percentage', searchText: 'Percentage percentage' },
];

/** A parent that holds the text, as a page does. */
function mountedWithText(initial = '') {
    const text = ref(initial);
    const Parent = defineComponent({
        setup: () => () =>
            h(FormulaInput, {
                componentEnvironment: createComponentEnvironment(),
                modelValue: text.value,
                'onUpdate:modelValue': (value: string) => (text.value = value),
                suggestions: SUGGESTIONS,
                'aria-label': 'Calculation',
            }),
    });

    return { text, view: render(Parent) };
}

describe('the words of a formula', () => {
    it('matches the word being typed against what each suggestion can be found by', () => {
        expect(lastWordOf('a + @tot')).toBe('@tot');
        expect(suggestionsFor(SUGGESTIONS, 'a + @perc').map(suggestion => suggestion.value)).toEqual(['@percentage']);
        expect(suggestionsFor(SUGGESTIONS, '@')).toHaveLength(2);
    });

    it('puts a suggestion in place of the word being typed, and a space after it', () => {
        expect(textWithSuggestion('(a + @tot', SUGGESTIONS[0])).toBe('(a + @total_value ');
    });
});

describe('FormulaInput', () => {
    afterEach(() => cleanup());

    it('shows the suggestions while a word starting with @ is typed, and none otherwise', async () => {
        const { view } = mountedWithText();
        const user = userEvent.setup();
        await user.type(view.getByLabelText('Calculation'), 'a + b');
        expect(document.querySelector('[role="option"]')).toBeNull();

        await user.type(view.getByLabelText('Calculation'), ' @tot');
        expect(document.querySelector('[role="option"]')?.textContent?.trim()).toBe('Total value (@total_value)');
    });

    it('puts the suggestion a person presses in place of the word typed', async () => {
        const { view, text } = mountedWithText();
        const user = userEvent.setup();
        await user.type(view.getByLabelText('Calculation'), 'a + @tot');
        await user.click(document.querySelector('[role="option"]') as HTMLElement);

        expect(text.value).toBe('a + @total_value ');
    });
});
