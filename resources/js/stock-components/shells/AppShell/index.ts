export { default as AppShell } from './AppShell.vue';
export type { Breadcrumb } from './AppShell.vue';
/**
 * The shell's sidebar state (expanded or collapsed, open on a phone, toggled): content placed in the shell's slots reads
 * it with useShellSidebar. A frame that draws the same sidebar without the shell provides it with provideShellSidebar.
 */
export { useSidebar as useShellSidebar, provideSidebarContext as provideShellSidebar } from '@/stock-components/ui/sidebar';
