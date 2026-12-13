import type { ButtonVariants } from '@/stock-components/ui/button';

/**
 * Caveats:
 * - `warning` maps to `outline` WITHOUT the AlertTriangle icon — a helper
 *   cannot inject template markup. The current dynamic sites do not render a
 *   warning icon, so this is acceptable.
 * - `disabled` was a cosmetic gray style (never the disabled state); it maps
 *   to `outline` so the button stays clickable.
 *
 * @public
 */
export function btnStyleToVariant(style?: string): ButtonVariants['variant'] {
    switch (style) {
        case 'secondary':
        case 'secondary2':
            return 'outline';
        case 'danger':
            return 'destructive';
        case 'warning':
        case 'disabled':
            return 'outline';
        case 'primary':
        case 'success':
        default:
            return 'default';
    }
}
