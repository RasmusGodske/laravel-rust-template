import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import { ChatComposer } from './index';

/**
 * Test harness for `ChatComposer` — the component-test analogue of a Pest
 * page object. Mounted inside a tiny wrapper holding reactive state bound to
 * v-model (the SegmentedControl.harness.ts recipe — component-testing.md),
 * so tests read as behaviour ("Enter with a draft -> emits, draft clears")
 * rather than introspecting internals. Queries by role/label only, never by
 * class strings.
 */
interface ChatComposerHarness extends RenderResult {
    textarea(): HTMLElement;
    sendButton(): HTMLElement;
    /** The bound v-model draft value. */
    draftValue(): string | undefined;
    /** Payloads from every `@send` emit, in order — ChatComposer is mounted as a CHILD of
     * this harness's wrapper component, so VTU's `wrapper.emitted()` (root-scoped) can't see
     * them; captured directly via an `onSend` callback prop instead. */
    sentPayloads(): Array<{ text: string }>;
    /** Count of `@stop` emits — same root-scoping reason as `sentPayloads`. */
    stopCount(): number;
    typeText(text: string): Promise<void>;
    /** Returns the dispatchEvent result — `false` means the keydown's default action was prevented. */
    pressEnter(options?: { shiftKey?: boolean }): Promise<boolean>;
    clickSend(): Promise<void>;
}

/**
 * @param initial  initial v-model draft value
 * @param extra    extra props to pass (e.g. `{ disabled: true }`, `{ sending: true, stoppable: true }`)
 */
export function renderChatComposer(initial = '', extra: Record<string, unknown> = {}): ChatComposerHarness {
    const state = ref<string | undefined>(initial);
    const sent: Array<{ text: string }> = [];
    let stops = 0;

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(ChatComposer, {
                        modelValue: state.value,
                        'onUpdate:modelValue': (v: string | undefined) => {
                            state.value = v;
                        },
                        onSend: (payload: { text: string }) => {
                            sent.push(payload);
                        },
                        onStop: () => {
                            stops += 1;
                        },
                        ...extra,
                    });
            },
        }),
    );

    const view = within(utils.container as HTMLElement);
    const textarea = () => view.getByRole('textbox');
    const sendButton = () => view.getByRole('button');

    return {
        ...utils,
        textarea,
        sendButton,
        draftValue: () => state.value,
        sentPayloads: () => sent,
        stopCount: () => stops,
        typeText: (text: string) => fireEvent.update(textarea(), text),
        // Raw dispatchEvent, not the vue-wrapped fireEvent.keyDown — Vue Testing
        // Library's fireEvent discards dispatchEvent's boolean return (it only
        // awaits a DOM flush). We need that boolean: it's `false` iff our
        // handler called preventDefault(), which is exactly what distinguishes
        // "Enter sends" (prevented — we own the keystroke) from "Shift+Enter
        // newlines" (not prevented — the browser's native insert proceeds).
        pressEnter: async (options = {}) => {
            const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...options });
            const notPrevented = textarea().dispatchEvent(event);
            await nextTick();
            return notPrevented;
        },
        clickSend: () => fireEvent.click(sendButton()),
    };
}
