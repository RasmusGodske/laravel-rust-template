import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { Button } from './index';

/**
 * Test harness for the Button primitive (page-object analogue). Covers the
 * button case (the 95% path); the `as`/`asChild` polymorphism is reka-ui
 * Primitive behaviour and out of scope here.
 */
interface ButtonHarness extends RenderResult {
    button(): HTMLButtonElement;
    text(): string;
    isDisabled(): boolean;
    isBusy(): boolean;
    click(): Promise<void>;
}

function buttonApi(utils: RenderResult): ButtonHarness {
    const button = () => within(utils.container as HTMLElement).getByRole('button') as HTMLButtonElement;

    return {
        ...utils,
        button,
        text: () => button().textContent?.trim() ?? '',
        isDisabled: () => button().disabled,
        isBusy: () => button().getAttribute('aria-busy') === 'true',
        click: () => fireEvent.click(button()),
    };
}

/** Render a Button with the given props and slot label. */
export function renderButton(props: Record<string, unknown> = {}, label = 'Save'): ButtonHarness {
    return buttonApi(render(Button, { props: props, slots: { default: () => label } }));
}
