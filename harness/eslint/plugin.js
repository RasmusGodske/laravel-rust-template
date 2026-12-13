import noRequestInWatch from './no-request-in-watch.js';
import noWrittenOutPaths from './no-written-out-paths.js';
import pagePropsFromGeneratedTypes from './page-props-from-generated-types.js';

/** The template's own lint rules. The stock components bring theirs with the registry (`stock-components/lint`). */
export default {
    meta: { name: 'template' },
    rules: {
        'no-request-in-watch': noRequestInWatch,
        'no-written-out-paths': noWrittenOutPaths,
        'page-props-from-generated-types': pagePropsFromGeneratedTypes,
    },
};
