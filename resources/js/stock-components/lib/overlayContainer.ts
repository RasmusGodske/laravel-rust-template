import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

/**
 * Where an overlay built on the UI SDK (a select's list, a menu, a date picker's calendar, a popover) renders: into the
 * dialog its trigger sits in, so a list opened from a modal is drawn inside it and not made inert by it, else into the
 * viewport of the component environment, with the SDK's `inline` so it is not in the browser's top layer and a preview
 * clips it. `undefined` until the root has been drawn; the overlay then renders in place, and only opens after that.
 */
export function overlayContainer(trigger: Element | null | undefined, componentEnvironment: ComponentEnvironment): Element | undefined {
    const dialog = trigger?.closest('dialog, [role="dialog"], [role="alertdialog"]') ?? null;

    return dialog ?? componentEnvironment.viewport ?? undefined;
}
