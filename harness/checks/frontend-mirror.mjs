import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { problem } from '../lib/files.mjs';

export const meta = {
    rule: 'R1',
    name: 'frontend-mirror',
    summary:
        'every frontend module folder has a backend module at the same path, nested modules (`modules/<name>`) included',
    fix: 'rename the folder to match its module under src/modules (a nested one sits in `modules/<name>` on both sides), or add the backend module it belongs to',
};

const TREES = ['resources/js/domain-components/modules', 'resources/js/connected-components/modules'];

const isDirectory = (path) => statSync(path).isDirectory();

export function run(root) {
    const problems = [];
    // `frontend` holds module folders, `backend` the modules they mirror.
    const modulesIn = (frontend, backend) => {
        for (const entry of readdirSync(join(root, frontend)).sort()) {
            if (!isDirectory(join(root, frontend, entry))) continue;
            if (!existsSync(join(root, backend, entry))) {
                problems.push(problem(join(frontend, entry), 0, `no backend module at ${join(backend, entry)}`));
                continue;
            }
            inside(join(frontend, entry), join(backend, entry));
        }
    };
    // Inside a module only `modules/` mirrors modules; the other folders are the module's own components.
    const inside = (frontend, backend) => {
        const nested = join(frontend, 'modules');
        if (!existsSync(join(root, nested)) || !isDirectory(join(root, nested))) return;
        if (!existsSync(join(root, backend, 'modules')))
            problems.push(
                problem(nested, 0, `nested modules here have no backend folder at ${join(backend, 'modules')}`),
            );
        else modulesIn(nested, join(backend, 'modules'));
    };
    for (const tree of TREES) if (existsSync(join(root, tree))) modulesIn(tree, 'src/modules');
    return problems;
}
