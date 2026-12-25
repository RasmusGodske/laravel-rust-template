import type { CarForm } from '../../generated/pages';

export const carFormNewFixture: CarForm = {
    breadcrumbs: [
        { label: 'Cars', href: '/cars' },
        { label: 'Create car', href: null },
    ],
    car_id: null,
    values: { name: '', make: '', model_year: '' },
};

export const carFormEditFixture: CarForm = {
    ...carFormNewFixture,
    car_id: '0191e0d0-0000-7000-8000-000000000001',
    values: { name: 'Estate', make: 'Volvo', model_year: '1998' },
};

export const noErrors = {};
