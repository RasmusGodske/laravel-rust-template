import noRequestInWatch from './no-request-in-watch.js';
import noPhysicalDirection from './no-physical-direction.js';
import noPlainText from './no-plain-text.js';
import noWrittenOutPaths from './no-written-out-paths.js';
import pagePropsFromGeneratedTypes from './page-props-from-generated-types.js';

/** The template's own lint rules. The stock components bring theirs with the registry (`stock-components/lint`). */
export default {
    meta: { name: 'template' },
    rules: {
        'no-request-in-watch': noRequestInWatch,
        'no-physical-direction': noPhysicalDirection,
        'no-plain-text': noPlainText,
        'no-written-out-paths': noWrittenOutPaths,
        'page-props-from-generated-types': pagePropsFromGeneratedTypes,
    },
};
