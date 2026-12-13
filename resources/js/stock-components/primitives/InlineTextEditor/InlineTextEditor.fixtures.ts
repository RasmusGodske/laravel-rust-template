/**
 * InlineTextEditor's fixtures: the texts the page's artboards and the tests edit. A heading edited in place (a required
 * name) and the line under it (an optional description), filled and empty.
 */
export interface InlineTextEditorExample {
    /** The text as it stands (the editor's v-model). */
    text: string;
    ariaLabel: string;
    /** Whether the text may be emptied. */
    required: boolean;
    /** Shown when an optional text is empty. */
    placeholder: string;
}

export const inlineTextEditorExamples = {
    name: { text: 'Open tasks', ariaLabel: 'Name', required: true, placeholder: '' },
    description: { text: 'Tasks that are not done yet, newest first', ariaLabel: 'Description', required: false, placeholder: 'Add a description' },
    emptyDescription: { text: '', ariaLabel: 'Description', required: false, placeholder: 'Add a description' },
    longName: {
        text: 'Invoices sent to customers in the northern region that are still waiting for payment',
        ariaLabel: 'Name',
        required: true,
        placeholder: '',
    },
} satisfies Record<string, InlineTextEditorExample>;
