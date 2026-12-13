/**
 * Clipboard writing for components that copy (CopyButton, CopyableCode).
 *
 * The browser's clipboard is reached through the window of the element the component is drawn in, which a component
 * hands in from its own element; it never reads a global.
 */

/**
 * Write `text` to the system clipboard through `view`'s Clipboard API.
 *
 * Rejects when the Clipboard API is missing (insecure context, old browser, test environment) as well as when the
 * browser denies the write, so every caller gets one failure path to handle.
 */
export function writeToClipboard(text: string, view: Window | null | undefined): Promise<void> {
    const clipboard = view?.navigator?.clipboard;
    if (clipboard === undefined || typeof clipboard.writeText !== 'function') {
        return Promise.reject(new Error('The Clipboard API is not available.'));
    }
    return clipboard.writeText(text);
}

/** The hint shown when copying failed and the person has to copy the selected text themselves. */
export function manualCopyHint(): string {
    return 'Press Ctrl+C (⌘C on a Mac) to copy';
}
