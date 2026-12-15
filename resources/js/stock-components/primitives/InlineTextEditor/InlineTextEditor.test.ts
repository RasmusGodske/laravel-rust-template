import { describe, expect, it } from 'vitest';
import { renderInlineTextEditor } from './InlineTextEditor.harness';
import { inlineTextEditorExamples } from './InlineTextEditor.fixtures';

const { name, description, emptyDescription } = inlineTextEditorExamples;

describe('InlineTextEditor', () => {
    it('reports the text on every keystroke, so there is no separate save', async () => {
        const editor = renderInlineTextEditor('Open');

        await editor.typeKeys(' it');

        expect(editor.reportedTexts()).toEqual(['Open ', 'Open i', 'Open it']);
        expect(editor.text()).toBe('Open it');
    });

    describe('a required text', () => {
        it('keeps its last character: deleting it does nothing and reports nothing', async () => {
            const editor = renderInlineTextEditor('ab');

            await editor.typeKeys('{Backspace}{Backspace}');

            expect(editor.reportedTexts()).toEqual(['a']);
            expect(editor.text()).toBe('a');
            expect(editor.shownText()).toBe('a');
        });

        it('refuses to be emptied all at once and keeps the text it had', async () => {
            const editor = renderInlineTextEditor(name.text);

            await editor.deleteAllText();

            expect(editor.reportedTexts()).toEqual([]);
            expect(editor.text()).toBe('Open tasks');
            expect(editor.shownText()).toBe('Open tasks');
        });

        it('refuses a text of only spaces', async () => {
            const editor = renderInlineTextEditor(name.text);

            await editor.replaceAllText(' ');

            expect(editor.reportedTexts()).toEqual([]);
            expect(editor.text()).toBe('Open tasks');
        });

        it('may be typed over: the new text replaces it', async () => {
            const editor = renderInlineTextEditor(name.text);

            await editor.replaceAllText('Done');

            expect(editor.reportedTexts()).toEqual(['D', 'Do', 'Don', 'Done']);
            expect(editor.text()).toBe('Done');
        });
    });

    describe('an optional text', () => {
        it('may be emptied, and then shows its placeholder', async () => {
            const editor = renderInlineTextEditor(description.text, { required: false, placeholder: description.placeholder });

            await editor.deleteAllText();

            expect(editor.reportedTexts()).toEqual(['']);
            expect(editor.text()).toBe('');
            expect(editor.shownPlaceholder()).toBe('Add a description');
        });

        it('shows its placeholder when it starts empty, and none once it has text', async () => {
            const editor = renderInlineTextEditor(emptyDescription.text, { required: false, placeholder: emptyDescription.placeholder });
            expect(editor.shownPlaceholder()).toBe('Add a description');

            await editor.typeKeys('N');

            expect(editor.shownPlaceholder()).toBeNull();
        });
    });

    it.each(['{Enter}', '{Escape}'])('leaves the field on %s, keeping the text typed', async key => {
        const editor = renderInlineTextEditor('Open');

        await editor.typeKeys(`s${key}`);

        expect(editor.isFocused()).toBe(false);
        expect(editor.text()).toBe('Opens');
    });
});
