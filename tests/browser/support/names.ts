/** A name no earlier run used, so a test builds its own data and never meets another test's. */
export function unique(prefix: string): string {
    return `${prefix} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
