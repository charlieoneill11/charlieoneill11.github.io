// A few places where the paper takes tesserae instead of ink or paint: the masthead rule, section
// lines, the opening initial, the footer.
(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)');

    function mulberry32(a) {
        return () => {
            a |= 0; a = (a + 0x6d2b79f5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    // Stone and glass colours a Roman workshop would have had: black limestone, red tile,
    // yellow ochre, blue glass, green serpentine, and the pale stone they set the field in.
    function palette() {
        return dark.matches
            ? { ink: '#cfc8b8', red: '#d27863', ochre: '#cfae6c', blue: '#86a2bf', green: '#98a585', field: '#2a313c', grout: '#10141c' }
            : { ink: '#2b2825', red: '#a33a2c', ochre: '#b98b3c', blue: '#5f7f98', green: '#727f5d', field: '#e4dccb', grout: '#fbfaf6' };
    }

    function fit(canvas) {
        const r = canvas.getBoundingClientRect();
        const dpr = devicePixelRatio || 1;
        canvas.width = Math.round(r.width * dpr);
        canvas.height = Math.round(r.height * dpr);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { ctx, w: r.width, h: r.height };
    }

    function shade(hex, amount) {
        const n = parseInt(hex.slice(1), 16);
        const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v + amount * 255))));
        return `rgb(${c.join(',')})`;
    }

    // One hand-cut tessera: a rectangle whose corners each wander a little, in a colour that
    // varies from its neighbours the way real stone does.
    function tessera(ctx, cx, cy, w, h, angle, color, rand, alpha = 1) {
        const j = Math.min(w, h) * 0.16;
        const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
            .map(([x, y]) => [x + (rand() - 0.5) * j, y + (rand() - 0.5) * j]);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = shade(color, (rand() - 0.5) * 0.09);
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    // The thin half of the Oxford rule, relaid as one course of small black tesserae with the
    // odd coloured one, as at the edge of a pavement.
    function masthead() {
        const head = document.querySelector('.masthead');
        if (!head) return;
        const canvas = document.createElement('canvas');
        canvas.className = 'tile-course';
        canvas.setAttribute('aria-hidden', 'true');
        head.append(canvas);
        return () => {
            const { ctx, w, h } = fit(canvas);
            const p = palette();
            const rand = mulberry32(17);
            const accents = [p.red, p.ochre, p.blue];
            let x = 0;
            while (x < w) {
                const tw = 3.6 + rand() * 4.2;
                const pick = rand();
                const color = pick < 0.07 ? accents[Math.floor(rand() * 3)] : p.ink;
                tessera(ctx, x + tw / 2, h / 2, tw, h - 1.2, (rand() - 0.5) * 0.06, color, rand, color === p.ink ? 0.8 : 1);
                x += tw + 1.1;
            }
        };
    }

    // A small lozenge of tesserae: red heart, ochre ring, black edge. Sits on a hairline.
    function lozenge(ctx, cx, cy, s, p, rand) {
        const layout = [
            [0, -2, p.ink], [-1, -1, p.ink], [1, -1, p.ink], [-2, 0, p.ink], [2, 0, p.ink], [-1, 1, p.ink], [1, 1, p.ink], [0, 2, p.ink],
            [0, -1, p.ochre], [-1, 0, p.ochre], [1, 0, p.ochre], [0, 1, p.ochre],
            [0, 0, p.red],
        ];
        const step = s * 1.22;
        layout.forEach(([i, j, color]) => {
            const x = cx + (i - j) * step * 0.5 * Math.SQRT2;
            const y = cy + (i + j) * step * 0.5 * Math.SQRT2;
            tessera(ctx, x, y, s, s, Math.PI / 4 + (rand() - 0.5) * 0.12, color, rand);
        });
    }

    function divider(el, seed) {
        const canvas = document.createElement('canvas');
        canvas.className = 'tile-lozenge';
        canvas.setAttribute('aria-hidden', 'true');
        el.append(canvas);
        return () => {
            const { ctx, w, h } = fit(canvas);
            lozenge(ctx, w / 2, h / 2, 5.2, palette(), mulberry32(seed));
        };
    }

    function homeDivider() {
        const el = document.querySelector('.home-sections');
        if (!el) return;
        return divider(el, 5);
    }

    function sectionBreaks() {
        return [...document.querySelectorAll('.post-content .dinkus')].map((d, i) => {
            return divider(d, 11 + i);
        });
    }

    // The opening initial set in a small square emblema: a blue border course, an ochre one inside
    // it, and a field of pale stone under the letter.
    function initial() {
        const first = document.querySelector('.post-content > p.opening');
        if (!first) return;
        const content = first.parentElement;
        const canvas = document.createElement('canvas');
        canvas.className = 'initial-tiles';
        canvas.setAttribute('aria-hidden', 'true');
        content.append(canvas);
        return () => {
            const walker = document.createTreeWalker(first, NodeFilter.SHOW_TEXT);
            let node = walker.nextNode();
            while (node && !node.textContent.trim()) node = walker.nextNode();
            if (!node) return;
            const i = node.textContent.search(/\S/);
            const range = document.createRange();
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const r = range.getBoundingClientRect();
            range.setStart(node, i + 1);
            range.setEnd(node, i + 2);
            const next = range.getBoundingClientRect();
            const c = content.getBoundingClientRect();
            const f = first.getBoundingClientRect();
            const lh = parseFloat(getComputedStyle(first).lineHeight);
            const t = 4.4, g = 1.1, step = t + g;
            const nx = Math.floor((2 * (next.left - 8 - (r.left + r.width / 2))) / step);
            const ny = Math.floor((3 * lh - 4) / step);
            const right = next.left - 8;
            canvas.style.width = `${nx * step}px`;
            canvas.style.height = `${ny * step}px`;
            canvas.style.left = `${right - nx * step - c.left}px`;
            canvas.style.top = `${f.top - c.top + 4}px`;
            const { ctx } = fit(canvas);
            const p = palette();
            const rand = mulberry32(location.pathname.length * 31);
            for (let y = 0; y < ny; y++) {
                for (let x = 0; x < nx; x++) {
                    const ring = Math.min(x, y, nx - 1 - x, ny - 1 - y);
                    const color = ring === 0 ? p.blue : ring === 1 ? p.ochre : p.field;
                    tessera(ctx, x * step + step / 2, y * step + step / 2, t, t, (rand() - 0.5) * 0.08, color, rand, ring < 2 ? 0.8 : 0.9);
                }
            }
        };
    }

    // A maker's mark beside the copyright: three tesserae, the colours of the masthead accents.
    function footerMark() {
        const span = document.querySelector('footer > span');
        if (!span) return;
        const canvas = document.createElement('canvas');
        canvas.className = 'tile-mark';
        canvas.setAttribute('aria-hidden', 'true');
        span.prepend(canvas);
        return () => {
            const { ctx } = fit(canvas);
            const p = palette();
            const rand = mulberry32(3);
            [p.red, p.ochre, p.blue].forEach((c, i) => tessera(ctx, 4 + i * 7, 6, 5.4, 5.4, (rand() - 0.5) * 0.15, c, rand));
        };
    }

    function init() {
        const painters = [masthead(), homeDivider(), ...sectionBreaks(), initial(), footerMark()].filter(Boolean);
        const paint = () => painters.forEach((f) => f());
        paint();
        addEventListener('resize', paint);
        dark.addEventListener('change', paint);
        document.fonts?.ready.then(paint);
        addEventListener('load', paint);
    }

    if (document.readyState === 'complete') init();
    else document.addEventListener('DOMContentLoaded', init);
})();
