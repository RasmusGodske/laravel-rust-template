import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The shell project: these tests sit in its tests/ folder, mobile/tests/. */
export const MOBILE = fileURLToPath(new URL('../', import.meta.url));
export const REPOSITORY = fileURLToPath(new URL('../../', import.meta.url));

export const read = (file) => readFileSync(`${MOBILE}${file}`, 'utf8');
export const readJson = (file) => JSON.parse(read(file));

/** The resolved shell for an environment: scripts/shell.mjs, imported fresh each time. */
export async function shellFor(env = {}) {
    const { resolveShell } = await import(`${MOBILE}scripts/shell.mjs`);
    return resolveShell({ ...env });
}
