import * as eventKeys from './event-keys.mjs';
import * as jobsHaveContexts from './jobs-have-contexts.mjs';
import * as deterministicTests from './deterministic-tests.mjs';
import * as navigationFile from './navigation-file.mjs';
import * as seedThroughServices from './seed-through-services.mjs';
import * as mcpToolsMounted from './mcp-tools-mounted.mjs';
import * as reviewLenses from './review-lenses.mjs';
import * as ambientActor from './ambient-actor.mjs';
import * as authorizationOnly from './authorization-only.mjs';
import * as handlersDelegate from './handlers-delegate.mjs';
import * as middlewareInRoutes from './middleware-in-routes.mjs';
import * as migrations from './migrations.mjs';
import * as noAccountDelete from './no-account-delete.mjs';
import * as noPersonalDataInLogs from './no-personal-data-in-logs.mjs';
import * as noSqlFromStrings from './no-sql-from-strings.mjs';
import * as oneWriter from './one-writer.mjs';
import * as queryServicesReadOnly from './query-services-read-only.mjs';
import * as routesTree from './routes-tree.mjs';
import * as componentBoundaries from './component-boundaries.mjs';
import * as designTokens from './design-tokens.mjs';
import * as docs from './docs.mjs';
import * as forbiddenWords from './forbidden-words.mjs';
import * as frontendMirror from './frontend-mirror.mjs';
import * as generatedInModule from './generated-in-module.mjs';
import * as modelInView from './model-in-view.mjs';
import * as moduleDependencies from './module-dependencies.mjs';
import * as moduleShape from './module-shape.mjs';
import * as suppressions from './suppressions.mjs';
import * as noHandwrittenBackendTypes from './no-handwritten-backend-types.mjs';
import * as recipes from './recipes.mjs';
import * as versionFromPipeline from './version-from-pipeline.mjs';
import * as dependencyRecords from './dependency-records.mjs';
import * as dependencyExceptions from './dependency-exceptions.mjs';
import * as pinnedDependencies from './pinned-dependencies.mjs';
import * as testsBuildDataThroughServices from './tests-build-data-through-services.mjs';
import * as testsMirrorModules from './tests-mirror-modules.mjs';
import * as workflowActions from './workflow-actions.mjs';
import * as repositorySettings from './repository-settings.mjs';
import * as secretScanner from './secret-scanner.mjs';
import * as secretsList from './secrets-list.mjs';
import * as knownErrors from './known-errors.mjs';
import * as restoreDrills from './restore-drills.mjs';
import * as scheduledJobs from './scheduled-jobs.mjs';
import * as personalDataRegister from './personal-data-register.mjs';
import * as protectedData from './protected-data.mjs';
import * as translations from './translations.mjs';
import * as uxDecisions from './ux-decisions.mjs';
import * as pagePurpose from './page-purpose.mjs';
import * as logEvents from './log-events.mjs';

/** Every check, in the order `qa` runs them. A check is a `meta` and a `run(root)` that returns problems. */
export const checks = [
    moduleShape,
    moduleDependencies,
    frontendMirror,
    docs,
    generatedInModule,
    modelInView,
    handlersDelegate,
    oneWriter,
    queryServicesReadOnly,
    ambientActor,
    authorizationOnly,
    noAccountDelete,
    noPersonalDataInLogs,
    noSqlFromStrings,
    migrations,
    routesTree,
    middlewareInRoutes,
    mcpToolsMounted,
    reviewLenses,
    jobsHaveContexts,
    eventKeys,
    seedThroughServices,
    navigationFile,
    deterministicTests,
    componentBoundaries,
    designTokens,
    suppressions,
    forbiddenWords,
    noHandwrittenBackendTypes,
    testsBuildDataThroughServices,
    recipes,
    versionFromPipeline,
    dependencyRecords,
    dependencyExceptions,
    pinnedDependencies,
    testsMirrorModules,
    workflowActions,
    repositorySettings,
    secretsList,
    secretScanner,
    knownErrors,
    restoreDrills,
    scheduledJobs,
    personalDataRegister,
    protectedData,
    translations,
    uxDecisions,
    pagePurpose,
    logEvents,
];
