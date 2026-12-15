import { render } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import type { Component } from 'vue';
import { Marker, MarkerContent, MarkerIcon } from './index';
import type { MarkerVariant } from './marker.styles';

/**
 * Test harness for the Marker primitive family — the component-test analogue
 * of a Pest page object. Tests query by role/text/data-slot, never by class
 * strings (a restyle must never turn this test red — see
 * component-testing.md).
 */
interface MarkerHarness extends RenderResult {
    marker(): HTMLElement;
    content(): HTMLElement | null;
    icon(): HTMLElement | null;
    text(): string;
    variant(): string | null;
    streaming(): string | null;
}

interface MarkerOptions {
    variant?: MarkerVariant;
    streaming?: boolean;
    role?: string;
    class?: string;
    /** Slot a decorative MarkerIcon in ahead of the content, e.g. to pair with Spinner. */
    withIcon?: boolean;
}

function markerApi(utils: RenderResult): MarkerHarness {
    // Scope to this render's container's own [data-slot=marker] element so
    // multiple instances in one render don't cross-match.
    const marker = () => utils.container.querySelector('[data-slot="marker"]') as HTMLElement;
    const content = () => utils.container.querySelector('[data-slot="marker-content"]') as HTMLElement | null;
    const icon = () => utils.container.querySelector('[data-slot="marker-icon"]') as HTMLElement | null;

    return {
        ...utils,
        marker,
        content,
        icon,
        text: () => content()?.textContent ?? '',
        variant: () => marker().getAttribute('data-variant'),
        streaming: () => marker().getAttribute('data-streaming'),
    };
}

/** Render a single Marker > MarkerContent (optionally MarkerIcon) with the given slot text and props. */
export function renderMarker(slot: string, options: MarkerOptions = {}): MarkerHarness {
    const { variant, streaming, role, class: cls, withIcon } = options;

    return markerApi(
        render(
            h(
                Marker as Component,
                {
                    ...(variant !== undefined && { variant }),
                    ...(streaming !== undefined && { streaming }),
                    ...(role !== undefined && { role }),
                    ...(cls !== undefined && { class: cls }),
                },
                {
                    default: () => [
                        ...(withIcon ? [h(MarkerIcon as Component, {}, { default: () => 'ico' })] : []),
                        h(MarkerContent as Component, {}, { default: () => slot }),
                    ],
                },
            ),
        ),
    );
}
