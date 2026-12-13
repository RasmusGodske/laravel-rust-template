import type { ButtonVariants } from '@/stock-components/ui/button';
import type { StockButtonSize } from './button.styles';

export { default as Button } from './Button.vue';

/**
 * Re-exported from @/Components/ui/button so consumers of the canonical Button
 * have a single import surface for the variant fn and its inferred prop type
 * (e.g. when typing a prop as `ButtonVariants['variant']`). Unused inside this
 * package today — kept as part of the canonical's public API.
 *
 * @public
 */
export { buttonVariants, type ButtonVariants } from '@/stock-components/ui/button';

/**
 * The full `size` axis the canonical Button accepts: the shadcn sizes from
 * `ButtonVariants['size']` plus the our own sizes in `button.styles.ts`
 * (`inline`). Type a forwarded `size` prop with this, not `ButtonVariants['size']`.
 *
 * @public
 */
export type ButtonSize = ButtonVariants['size'] | StockButtonSize;

/**
 * @public
 */
export { btnStyleToVariant } from './btnStyleToVariant';
