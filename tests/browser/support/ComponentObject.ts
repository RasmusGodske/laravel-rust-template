import type { Locator, Page } from '@playwright/test';

/**
 * The base of a component object: a part of a page that more than one page shares, as the Vue component is. A page object
 * composes it (`page.frame.openCars()`), exactly as the Vue page composes the component, so the part is written once.
 */
export abstract class ComponentObject {
    constructor(
        protected readonly page: Page,
        /** The element the component lives in, so two of it on one page do not mix. */
        protected readonly root: Locator = page.locator('body'),
    ) {}
}
