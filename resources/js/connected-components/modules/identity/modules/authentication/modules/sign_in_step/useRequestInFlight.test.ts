import { describe, expect, it } from 'vitest';
import { useRequestInFlight } from './useRequestInFlight';

describe('useRequestInFlight', () => {
    it('holds from the start of a visit to its end', () => {
        const { requestInFlight, visitOptions } = useRequestInFlight();
        visitOptions.onStart();
        expect(requestInFlight.value).toBe(true);
        visitOptions.onFinish();
        expect(requestInFlight.value).toBe(false);
    });

    it('holds while its own request runs, and lets go when it fails', async () => {
        const { requestInFlight, whileRunning } = useRequestInFlight();
        let seenWhileRunning = false;
        await whileRunning(async () => {
            seenWhileRunning = requestInFlight.value;
        });
        expect(seenWhileRunning).toBe(true);
        expect(requestInFlight.value).toBe(false);

        await expect(
            whileRunning(async () => {
                throw new Error('no answer');
            }),
        ).rejects.toThrow('no answer');
        expect(requestInFlight.value).toBe(false);
    });
});
