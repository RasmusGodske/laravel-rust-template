import type { BadgeIntent } from '@/stock-components/primitives/Badge';
import type { MenuItemDescriptor } from '@/stock-components/primitives/DropdownMenu';

/** One Badge after the title. Lifecycle first, then at most two more states. */
export interface EntityFrameTag {
    label: string;
    intent: BadgeIntent;
}

/** One fact on the meta line. An `href` renders it as a link through the injected design-system link. */
export interface EntityFrameMetaItem {
    label: string;
    href?: string;
}

/**
 * One tab. Every tab is a URL, so `href` is required. `count` is the number of
 * rows the tab lists; 0 and null both mean "no badge".
 */
export interface EntityFrameTab {
    value: string;
    label: string;
    href: string;
    count?: number | null;
}

/**
 * A header button. With `href` it renders as a LinkButton (a real anchor);
 * otherwise as a Button that calls `onClick`. `disabled` and `loading` apply to
 * the Button form only: an anchor has neither state.
 */
export interface EntityFrameAction {
    label: string;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
    loading?: boolean;
}

/** The whole prop set of EntityFrame, for callers that build the props in a mapping. */
export interface EntityFrameProps {
    title: string;
    tags?: EntityFrameTag[];
    meta?: EntityFrameMetaItem[];
    description?: string | null;
    tabs?: EntityFrameTab[];
    activeTab: string;
    tabsLabel: string;
    primaryAction?: EntityFrameAction | null;
    secondaryActions?: EntityFrameAction[];
    menuItems?: MenuItemDescriptor[];
    menuLabel?: string;
    flushBody?: boolean;
}
