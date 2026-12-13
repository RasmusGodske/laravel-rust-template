import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { moduleDir, pascal } from './modules.mjs';

/** Writes a small project tree of `files` (path to contents) into a temp folder and returns its root. */
export function fixture(files) {
    const root = mkdtempSync(join(tmpdir(), 'check-fixture-'));
    for (const [path, contents] of Object.entries(files)) {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), contents);
    }
    return root;
}

/** A README with the frontmatter the module check wants. */
export function readme(description = 'A module.', dependsOn = [], level = 'feature') {
    const list =
        dependsOn.length === 0
            ? '[]'
            : '\n' +
              dependsOn
                  .map(
                      (entry) =>
                          `  - ${Object.entries(entry)
                              .map(([key, value], i) => `${i === 0 ? '' : '    '}${key}: ${value}`)
                              .join('\n')}`,
                  )
                  .join('\n');
    return `---\ndescription: ${description}\nlevel: ${level}\ndepends_on: ${list}\n---\n\n# Module\n`;
}

/** A module that is fine, as a starting point a fixture then breaks. `name` may be a path (`identity/user`). */
export function goodModule(name, extra = {}) {
    const dir = moduleDir(name);
    const last = name.split('/').at(-1);
    const parent = name.includes('/') ? moduleDir(name.split('/').slice(0, -1).join('/')) : undefined;
    return {
        ...(parent ? {} : { 'src/modules/mod.rs': `pub mod ${name};\n` }),
        [`${dir}/README.md`]: readme(),
        [`${dir}/mod.rs`]: 'mod models;\n',
        [`${dir}/models/${last}.rs`]: `pub(in crate::modules::${name.split('/').join('::modules::')}) struct ${pascal(last)};\n`,
        ...extra,
    };
}
