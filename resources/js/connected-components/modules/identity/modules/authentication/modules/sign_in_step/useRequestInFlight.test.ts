import { describe, expect, it } from 'vitest';
import { useRequestInFlight } from './useRequestInFlight';

describe('useRequestInFlight', () => {
    it('holds from the start of a visit to its end', () => {
        const { processing, visitOptions } = useRequestInFlight();
        visitOptions.onStart();
        expect(processing.value).toBe(true);
        visitOptions.onFinish();
        expect(processing.value).toBe(false);
    });

    it('holds while its own request runs, and lets go when it fails', async () => {
        const { processing, markProcessingWhile } = useRequestInFlight();
        let seenWhileRunning = false;
        await markProcessingWhile(async () => {
            seenWhileRunning = processing.value;
        });
        expect(seenWhileRunning).toBe(true);
        expect(processing.value).toBe(false);

        await expect(
            markProcessingWhile(async () => {
                throw new Error('no answer');
            }),
        ).rejects.toThrow('no answer');
        expect(processing.value).toBe(false);
    });
});
