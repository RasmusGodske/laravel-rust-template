import allowedImports from './rules/allowed-imports.js';
import canonicalControlsOnly from './rules/canonical-controls-only.js';
import disableNeedsDescription from './rules/disable-needs-description.js';
import environmentRootAllowList from './rules/environment-root-allow-list.js';
import layoutFromOwnWidth from './rules/layout-from-own-width.js';
import noBrowserAccess from './rules/no-browser-access.js';
import noRequestInWatch from './rules/no-request-in-watch.js';
import noScreenSizedCss from './rules/no-screen-sized-css.js';
import purePageDeclaresComponentEnvironment from './rules/pure-page-declares-component-environment.js';
import overlaysInTheViewport from './rules/overlays-in-the-viewport.js';
import noRootAbsoluteAsset from './rules/no-root-absolute-asset.js';
import pressableIsNotAButton from './rules/pressable-is-not-a-button.js';

/**
 * The stock components' ESLint rules, as one plugin. The package holds its own files to them under the name `stock`, and
 * an app that uses stock components holds its files to them under the same name.
 */
export default {
    meta: { name: 'stock' },
    rules: {
        'allowed-imports': allowedImports,
        'canonical-controls-only': canonicalControlsOnly,
        'no-request-in-watch': noRequestInWatch,
        'disable-needs-description': disableNeedsDescription,
        'environment-root-allow-list': environmentRootAllowList,
        'layout-from-own-width': layoutFromOwnWidth,
        'no-browser-access': noBrowserAccess,
        'no-screen-sized-css': noScreenSizedCss,
        'overlays-in-the-viewport': overlaysInTheViewport,
        'pure-page-declares-component-environment': purePageDeclaresComponentEnvironment,
        'no-root-absolute-asset': noRootAbsoluteAsset,
        'pressable-is-not-a-button': pressableIsNotAButton,
    },
};
