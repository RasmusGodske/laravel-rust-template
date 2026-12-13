/**
 * Returns a function that builds data-testid values for a given scope.
 *
 * Uses double-dash hierarchy: `{domain}--{component}--{element}`.
 * Single dashes separate words within a level; double dashes separate levels.
 *
 * @example
 * const tid = useTestId('orders--table');
 * tid('row-42')       // → "orders--table--row-42"
 * tid('edit-42')      // → "orders--table--edit-42"
 */
export function useTestId(prefix: string): (suffix: string) => string {
    return (suffix: string) => `${prefix}--${suffix}`;
}
