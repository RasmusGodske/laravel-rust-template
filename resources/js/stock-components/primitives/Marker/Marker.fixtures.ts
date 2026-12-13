/**
 * Marker's fixtures: its looks and the streaming state as plain data, each with a line a conversation would show, which
 * the page's artboards and the tests render. `content` is the marker's text (its MarkerContent).
 */
import type { MarkerVariant } from './marker.styles';

export interface MarkerStoryArgs {
    variant?: MarkerVariant;
    streaming?: boolean;
    content: string;
}

interface MarkerStory {
    name: string;
    args: MarkerStoryArgs;
}

export const markerStories: MarkerStory[] = [
    { name: 'Default', args: { variant: 'default', content: 'New messages below' } },
    { name: 'Border', args: { variant: 'border', content: 'Message failed — tap to retry' } },
    { name: 'Separator', args: { variant: 'separator', content: 'Today' } },
    { name: 'Streaming', args: { variant: 'default', streaming: true, content: 'AI is thinking…' } },
];
