import { expect, test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../browser/support/session';
import { CarIndexPage } from './CarIndexPage';

// The app's pages run under a policy with no `unsafe-eval`. A library under a stock component that asks for it anyway (`vuedraggable`, under the `Sortable` that
// a `DataTable` brings in, looked for the global object with `new Function('return this')()` and caught the refusal) is a breach the browser reports, so the
// build answers the library and the policy stays as it is. The cars list holds a `DataTable`.
test('the cars list, built on a data table, asks nothing of the page that its policy forbids', async ({ page }) => {
    await page.addInitScript(() => {
        const breaches: string[] = [];
        (window as unknown as { __breaches: string[] }).__breaches = breaches;
        document.addEventListener('securitypolicyviolation', (event) =>
            breaches.push(`${event.violatedDirective}: ${event.blockedURI} (${event.sourceFile}:${event.lineNumber})`),
        );
    });
    await signInAsAdmin(page);
    const list = await new CarIndexPage(page).visit();
    await list.assertNoJavaScriptErrors();
    const breaches = await page.evaluate(() => (window as unknown as { __breaches: string[] }).__breaches);
    expect(breaches).toEqual([]);
});
