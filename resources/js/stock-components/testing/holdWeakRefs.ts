/**
 * Imported by the test files that drive the agent (the registry, the runner, the bridge, the contract suite) and by none other.
 *
 * happy-dom keeps each MutationObserver's callback behind a WeakRef that nothing else holds, and the UI SDK keeps every component behind one: under memory
 * pressure (several test files at once) the garbage collector takes them, and an observer goes silent or a component leaves the agent bridge in the middle of a
 * test. A real browser does not do the first, and the second only for components that left the page. Holding what a WeakRef is given, for the length of this
 * test file (every file has its own environment), makes those tests deterministic. A test that depends on something being collected must not import this.
 */
globalThis.WeakRef = class<Target extends WeakKey> {
    private readonly target: Target;

    constructor(target: Target) {
        this.target = target;
    }

    deref(): Target {
        return this.target;
    }
} as unknown as typeof WeakRef;
