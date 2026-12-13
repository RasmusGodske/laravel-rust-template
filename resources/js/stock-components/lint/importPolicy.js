import { posix } from 'node:path';

/**
 * Whether an import in a stock component is allowed, by the policy in allowedImports.js.
 *
 * `file` is the importing file's path relative to the stock tree (`primitives/Button/Button.vue`), `specifier` what it
 * imports. Returns a message, or null when the import is fine. Used by the lint rule `stock/allowed-imports` and by the
 * repository's own structural check, so both say the same thing.
 */

const STOCK_ALIAS = '@/stock-components/';
/** Files that are not components: tests, sample data, harnesses and tooling import from any layer and need only package.json. */
const NOT_A_COMPONENT = /\.(test|harness|fixtures|browser\.test)\.ts$|^(testing|lint|scripts)\/|^[^/]+\.(config|setup)\.[jt]s$/;
/** What the tooling and the browser provide, not a package. */
const SKIPPED = /^(\/|virtual:|node:|data:)/;

export function importProblem({ file, specifier }, policy) {
    if (NOT_A_COMPONENT.test(file)) return null;
    const ownLayer = file.split('/')[0];
    if (!Object.hasOwn(policy.LAYERS, ownLayer)) return null;
    const ownComponent = componentOf(file);

    if (specifier.startsWith(STOCK_ALIAS) || specifier.startsWith('.')) {
        const target = specifier.startsWith('.') ? posix.normalize(posix.join(posix.dirname(file), specifier)) : specifier.slice(STOCK_ALIAS.length);
        const targetLayer = target.split('/')[0];
        if (!Object.hasOwn(policy.LAYERS, targetLayer)) return null;
        if (targetLayer !== ownLayer && !policy.LAYERS[ownLayer].imports[targetLayer]) {
            const down = Object.keys(policy.LAYERS[ownLayer].imports).join(', ') || 'nothing';
            return `${file} (layer ${ownLayer}) imports ${specifier} from the layer ${targetLayer}: ${ownLayer} may import only ${down}, as lint/allowedImports.js says`;
        }
        const targetComponent = componentOf(target);
        const isBeside = /\.(fixtures|harness)$/.test(target);
        if (targetComponent && targetComponent !== ownComponent && target !== targetComponent && !isBeside)
            return `${file} imports ${specifier}, past the index of ${targetComponent}: import the folder`;
        return null;
    }
    if (SKIPPED.test(specifier)) return null;
    const name = specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0];
    const entry = Object.hasOwn(policy.PACKAGES, name) ? policy.PACKAGES[name] : null;
    if (!entry) return `${file} imports ${name}, which lint/allowedImports.js does not allow: add it there with a reason, or do not import it`;
    if (entry.layers[ownLayer] || (ownComponent && entry.components[ownComponent])) return null;
    const where = [...Object.keys(entry.layers).map(layer => `the ${layer} layer`), ...Object.keys(entry.components)].join(', ') || 'no component';
    return `${file} imports ${name}, which lint/allowedImports.js allows only in ${where}`;
}

/** `primitives/Button` for a path inside a component folder of a layer, or null. */
function componentOf(path) {
    const [layer, folder] = path.split('/');
    return layer && folder && !folder.includes('.') ? `${layer}/${folder}` : null;
}
