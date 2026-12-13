/** One name a formula can use: `label` is what the list shows, `value` is what goes in, `searchText` is matched against the word being typed. */
export interface FormulaSuggestion {
    label: string;
    value: string;
    searchText: string;
}

/** The suggestions that show at most. */
const MOST_SUGGESTIONS = 10;

/** The word being typed: what follows the last space. */
export const lastWordOf = (text: string): string => text.split(' ').pop() ?? '';

/** The suggestions whose search text holds the word being typed (without its `@`). */
export function suggestionsFor(suggestions: FormulaSuggestion[], text: string): FormulaSuggestion[] {
    const typed = lastWordOf(text).replace('@', '').toLowerCase();

    return suggestions.filter(suggestion => suggestion.searchText.toLowerCase().includes(typed)).slice(0, MOST_SUGGESTIONS);
}

/** The text with the word being typed replaced by the suggestion's value, and a space after it. */
export const textWithSuggestion = (text: string, suggestion: FormulaSuggestion): string =>
    `${text.slice(0, text.length - lastWordOf(text).length)}${suggestion.value} `;
