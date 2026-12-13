import type { CarShow } from '../../generated/pages';

export const carShowFixture: CarShow = {
    breadcrumbs: [
        { label: 'Cars', href: '/cars' },
        { label: 'Estate', href: null },
    ],
    update_check: { refusal: null },
    car: { id: '0191e0d0-0000-7000-8000-000000000001', name: 'Estate', make: 'Volvo', model_year: 1998 },
};

export const carShowReadOnlyFixture: CarShow = {
    ...carShowFixture,
    update_check: { refusal: { reason_key: 'car.locked', message: 'This car cannot be changed.' } },
};
