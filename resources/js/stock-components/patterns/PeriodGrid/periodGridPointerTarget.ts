import { nextTick } from 'vue';
import type { PeriodGridEditing } from './usePeriodGridEditing';

export async function withPeriodGridPointerTarget<T>(
    editing: PeriodGridEditing<unknown>,
    rowKey: string,
    x: number,
    use: (find: () => HTMLElement | null) => Promise<T>,
): Promise<T> {
    editing.pointerTarget.value = { rowKey, x };
    await nextTick();

    try {
        return await use(() => editing.pointerTargetElement.value);
    } finally {
        editing.pointerTarget.value = null;
    }
}
