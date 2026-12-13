export { default as DropdownMenu } from './DropdownMenu.vue';
export { default as ActionMenu } from './ActionMenu.vue';
/**
 * @public — item descriptor type for ActionMenu. Re-exported here for callers
 * that only import from the DropdownMenu barrel; the real definition lives at
 * @/stock-components/primitives/Menu.
 */
export type { MenuItemDescriptor } from '@/stock-components/primitives/Menu';
