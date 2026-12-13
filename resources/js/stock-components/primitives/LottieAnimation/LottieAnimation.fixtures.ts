/** A minimal Lottie composition (a square that grows), so the page's artboard and the tests play something real. */
export const squareAnimation = {
    v: '5.7.0',
    fr: 30,
    ip: 0,
    op: 30,
    w: 100,
    h: 100,
    nm: 'square',
    ddd: 0,
    assets: [],
    layers: [
        {
            ddd: 0,
            ind: 1,
            ty: 4,
            nm: 'square',
            sr: 1,
            ks: {
                o: { a: 0, k: 100 },
                r: { a: 0, k: 0 },
                p: { a: 0, k: [50, 50, 0] },
                a: { a: 0, k: [0, 0, 0] },
                s: {
                    a: 1,
                    k: [
                        { t: 0, s: [50, 50, 100] },
                        { t: 30, s: [100, 100, 100] },
                    ],
                },
            },
            ao: 0,
            shapes: [
                {
                    ty: 'gr',
                    it: [
                        { ty: 'rc', d: 1, s: { a: 0, k: [40, 40] }, p: { a: 0, k: [0, 0] }, r: { a: 0, k: 4 } },
                        { ty: 'fl', c: { a: 0, k: [0.2, 0.4, 1, 1] }, o: { a: 0, k: 100 } },
                        {
                            ty: 'tr',
                            p: { a: 0, k: [0, 0] },
                            a: { a: 0, k: [0, 0] },
                            s: { a: 0, k: [100, 100] },
                            r: { a: 0, k: 0 },
                            o: { a: 0, k: 100 },
                        },
                    ],
                },
            ],
            ip: 0,
            op: 30,
            st: 0,
            bm: 0,
        },
    ],
};
