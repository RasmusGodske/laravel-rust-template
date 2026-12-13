import { expect, type Locator, type Page } from '@playwright/test';

/**
 * The base of every page object: one class per page of the app, mirroring the Vue page and its components.
 * A test never reaches into the page's HTML; it asks a page object to act and to assert, so every selector lives in
 * one file and a redesign changes one file.
 *
 * It also listens for JavaScript errors from the moment it is made, so a smoke test can assert there were none.
 */
export abstract class PageObject {
    /** What the page's own `h1` says, or the text that proves the page loaded when it has no heading. */
    abstract readonly landmark: string | RegExp;
    /** Where the page is, when it has one fixed address; a page with an id in its path takes it in `visit`. */
    abstract readonly path: string;

    private readonly errors: string[] = [];

    constructor(readonly page: Page) {
        page.on('pageerror', (error) => this.errors.push(error.message));
        page.on('console', (message) => {
            if (message.type() === 'error' && !this.isExpected(message.text())) this.errors.push(message.text());
        });
    }

    /** Opens the page and waits until it shows. */
    async visit(path: string = this.path): Promise<this> {
        await this.page.goto(path);
        await this.assertLoaded();
        return this;
    }

    /** Goes to the page's address without waiting for it to show: for a visit where someone may be sent elsewhere. */
    async go(path: string = this.path): Promise<void> {
        await this.page.goto(path);
    }

    /** The page is the one that was asked for. Waits, never sleeps. */
    async assertLoaded(): Promise<void> {
        await expect(this.landmarkLocator()).toBeVisible();
    }

    /** The page has loaded and drawn, and raised no JavaScript error and logged none to the console. */
    async assertNoJavaScriptErrors(): Promise<void> {
        // Not `networkidle`: the development server keeps a socket open for hot reload, so the network is never idle there.
        await this.page.waitForLoadState('load');
        await this.page.evaluate(
            () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        );
        expect(this.errors, 'JavaScript errors raised on the page').toEqual([]);
    }

    async assertPath(path: string | RegExp): Promise<void> {
        await expect(this.page).toHaveURL(path);
    }

    /** Console output that is the page working as intended, such as the browser's note about the status the page was asked to show. */
    protected isExpected(_text: string): boolean {
        return false;
    }

    protected landmarkLocator(): Locator {
        return this.page.getByRole('heading', { level: 1, name: this.landmark });
    }

    /** A form control, by its label, as a person finds it. */
    protected field(label: string): Locator {
        return this.page.getByLabel(label, { exact: true });
    }

    protected button(name: string | RegExp): Locator {
        return this.page.getByRole('button', { name, exact: typeof name === 'string' });
    }
}
