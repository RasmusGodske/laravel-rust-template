import { cleanup } from '@testing-library/vue';
import { afterEach } from 'vitest';

// Unmount and tidy the DOM between tests: with globals off, Testing Library does not register its own cleanup.
afterEach(() => {
    cleanup();
});

// The UI SDK's popups (menu, combobox, select) need these where there is no layout engine (its testing guide).
if (typeof HTMLElement !== 'undefined') {
    HTMLElement.prototype.showPopover ??= function () {};
    HTMLElement.prototype.hidePopover ??= function () {};
    Element.prototype.getAnimations ??= () => [];
}
