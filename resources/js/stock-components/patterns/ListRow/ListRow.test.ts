import { render, screen } from '@testing-library/vue';
import { h } from 'vue';
import { describe, expect, it } from 'vitest';
import { ListRow, RowList } from './index';
import { listRowWords } from './ListRow.fixtures';

describe('ListRow', () => {
    it('shows the title, the quieter line, the status and the action of a row', () => {
        render(RowList, {
            slots: {
                default: () =>
                    h(ListRow, listRowWords, {
                        status: () => h('span', 'This device'),
                        actions: () => h('button', 'Sign out'),
                    }),
            },
        });
        expect(screen.getByText('Chrome on Linux')).toBeTruthy();
        expect(screen.getByText(/last seen 3 minutes ago/)).toBeTruthy();
        expect(screen.getByText('This device')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
        expect(screen.getAllByRole('listitem')).toHaveLength(1);
    });

    it('leaves out the second line and the action when there are none', () => {
        render(ListRow, { props: { title: 'Password' } });
        expect(screen.getByText('Password')).toBeTruthy();
        expect(screen.queryByRole('button')).toBeNull();
    });
});
