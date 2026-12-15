import userEvent from '@testing-library/user-event';
import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import { InlineTextEditor } from './index';

/**
 * Test harness for the InlineTextEditor primitive (page-object analogue). It mounts the editor in a host that binds its
 * v-model, as a page does, and records every text the editor reports. Tests talk to this, never to the DOM.
 */
interface InlineTextEditorHarness extends RenderResult {
    /** The field, found by its role and its accessible name. */
    field(): HTMLInputElement;
    /** The text the host holds now (its v-model). */
    text(): string;
    /** What the field shows now. */
    shownText(): string;
    /** The placeholder the field shows while it is empty, or null when it shows text. */
    shownPlaceholder(): string | null;
    /** Every text the editor reported, in order (`update:modelValue`). */
    reportedTexts(): string[];
    /** Clicks the field and types, a key at a time (`{Backspace}`, `{Enter}` and the like are keys). */
    typeKeys(keys: string): Promise<void>;
    /** Selects the whole text and types over it, as a person does. */
    replaceAllText(text: string): Promise<void>;
    /** Selects the whole text and deletes it, as a person does. */
    deleteAllText(): Promise<void>;
    /** Whether the field has the focus. */
    isFocused(): boolean;
}

/** An InlineTextEditor bound to a host's v-model, starting from `text`, with the given props. */
export function renderInlineTextEditor(text: string, props: Record<string, unknown> = {}): InlineTextEditorHarness {
    const hostText = ref(text);
    const reported: string[] = [];
    const utils = render(
        defineComponent({
            setup: () => () =>
                h(InlineTextEditor, {
                    ...{ ariaLabel: 'Name', ...props },
                    modelValue: hostText.value,
                    'onUpdate:modelValue': (next: string) => {
                        reported.push(next);
                        hostText.value = next;
                    },
                }),
        }),
    );
    const field = () => within(utils.container as HTMLElement).getByRole('textbox') as HTMLInputElement;
    const user = userEvent.setup();

    return {
        ...utils,
        field,
        text: () => hostText.value,
        shownText: () => field().value,
        shownPlaceholder: () => (field().value === '' ? field().placeholder : null),
        reportedTexts: () => [...reported],
        typeKeys: (keys: string) => user.type(field(), keys),
        replaceAllText: (text: string) => user.type(field(), text, { initialSelectionStart: 0, initialSelectionEnd: field().value.length }),
        deleteAllText: () => user.clear(field()),
        isFocused: () => document.activeElement === field(),
    };
}
