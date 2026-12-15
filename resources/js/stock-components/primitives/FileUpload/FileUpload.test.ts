import { fireEvent, render, screen } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import { FileUpload } from './index';

async function choose(file: File, props: Record<string, unknown> = {}) {
    const rendered = render(FileUpload, { props });
    const input = rendered.container.querySelector('input[type="file"]') as HTMLInputElement;
    await fireEvent.change(input, { target: { files: [file] } });
    return rendered;
}

describe('FileUpload', () => {
    it('reads an accepted file as a data URL and says so', async () => {
        const rendered = await choose(new File(['abc'], 'photo.png', { type: 'image/png' }));

        await new Promise(resolve => setTimeout(resolve, 20));

        const [payload] = rendered.emitted().change[0] as [{ fileName: string; extension: string; dataUrl: string }];
        expect(payload.fileName).toBe('photo');
        expect(payload.extension).toBe('png');
        expect(payload.dataUrl).toContain('data:');
    });

    it('refuses an extension it does not take', async () => {
        const rendered = await choose(new File(['abc'], 'notes.txt'));

        expect(screen.getByText('Only jpg, jpeg, png, gif files are supported')).toBeTruthy();
        expect(rendered.emitted().change).toBeUndefined();
    });

    it('refuses a file over the size limit', async () => {
        const big = new File([new Uint8Array(2 * 1024 * 1024)], 'big.png');
        const rendered = await choose(big, { maxSizeMb: 1 });

        expect(screen.getByText(/is too big. Max 1MB/)).toBeTruthy();
        expect(rendered.emitted().change).toBeUndefined();
    });
});
