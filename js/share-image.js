/**
 * Share image: draws the torn page as a 1080x1350 PNG (4:5, fits Instagram, X, Facebook, WhatsApp)
 * on a canvas, with no libraries. The card images are same-origin, so the canvas stays exportable.
 *
 * ShareImage.render(data) -> Promise<Blob>
 *   data = { score, whites, pb, fate, closest, cards: [{ pos, name, img, text }], byTomba, url }
 */
(function (root) {
    'use strict';
    const W = 1080, H = 1350, M = 70;
    const INK = '#1B1A17', IRON = '#3A2414', BONE = '#F7EFDA', DESK = '#17100B', MUSTARD = '#F2C230', RED = '#C8402F', FADED = '#5A4A36', RULE = '#B9A57E';
    const DISPLAY = "Bungee, Impact, 'Arial Black', sans-serif";
    const BODY = "'Bricolage Grotesque', system-ui, sans-serif";
    const FELL = "'IM Fell English', Georgia, serif";
    const pad2 = n => String(n).padStart(2, '0');

    function loadImage(src) {
        return new Promise(resolve => {
            const im = new Image();
            im.onload = () => resolve(im);
            im.onerror = () => resolve(null);   // a missing card image leaves a blank frame, not a failed share
            im.src = src;
        });
    }
    // Word-wrap text into lines no wider than maxW
    function wrap(ctx, text, maxW) {
        const lines = []; let line = '';
        for (const w of String(text).split(/\s+/)) {
            const t = line ? line + ' ' + w : w;
            if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
        }
        if (line) lines.push(line);
        return lines;
    }
    // Largest font size (down to min) at which text fits in maxLines lines
    function fit(ctx, text, font, size, min, maxW, maxLines) {
        for (let s = size; s >= min; s -= 2) {
            ctx.font = font(s);
            const lines = wrap(ctx, text, maxW);
            if (lines.length <= maxLines) return { size: s, lines };
        }
        ctx.font = font(min);
        const lines = wrap(ctx, text, maxW);
        return { size: min, lines: lines.slice(0, maxLines) };
    }
    function tornEdge(ctx, x, y, w) {
        const pts = [16, 6, 14, 3, 12, 5, 15, 4, 12, 2, 13, 6, 15, 4, 12, 5, 14, 7];
        ctx.moveTo(x, y + pts[0] * 1.6);
        pts.forEach((p, i) => ctx.lineTo(x + w * (i / (pts.length - 1)), y + p * 1.6));
    }

    async function render(d) {
        if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) { /* draw with fallbacks */ } }
        const imgs = await Promise.all(d.cards.map(c => loadImage(c.img)));
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        const ctx = cv.getContext('2d');
        ctx.textBaseline = 'alphabetic';

        // Desk, then the torn paper with an ink border and a mustard shadow
        ctx.fillStyle = DESK; ctx.fillRect(0, 0, W, H);
        const px = 40, py = 40, pw = W - 80, ph = H - 80;
        const paper = () => { ctx.beginPath(); tornEdge(ctx, px, py, pw); ctx.lineTo(px + pw, py + ph); ctx.lineTo(px, py + ph); ctx.closePath(); };
        ctx.save(); ctx.translate(12, 12); paper(); ctx.fillStyle = MUSTARD; ctx.fill(); ctx.restore();
        paper(); ctx.fillStyle = BONE; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();

        let y = 120;
        // Chip
        ctx.font = `30px ${DISPLAY}`;
        const chip = 'LottoGraveyard.com', cw = ctx.measureText(chip).width + 32;
        ctx.fillStyle = INK; ctx.fillRect(M, y - 34, cw, 48);
        ctx.fillStyle = MUSTARD; ctx.fillText(chip, M + 16, y + 2);
        y += 100;
        // Score
        ctx.fillStyle = INK; ctx.font = `76px ${DISPLAY}`;
        ctx.fillText(`I got ${d.score}/4 shovels`, M, y);
        y += 40;
        // Balls
        const r = 38;
        [...d.whites.map(n => [n, false]), [d.pb, true]].forEach(([n, pb], i) => {
            const cx = M + r + i * (2 * r + 14), cy = y + r;
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fillStyle = pb ? RED : '#FFFFFF'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
            ctx.fillStyle = pb ? '#FFFFFF' : INK; ctx.font = `30px ${DISPLAY}`; ctx.textAlign = 'center';
            ctx.fillText(pad2(n), cx, cy + 11); ctx.textAlign = 'left';
        });
        y += 2 * r + 56;
        // Fate
        ctx.fillStyle = IRON;
        const fate = fit(ctx, `${d.fate} ${d.closest}`, s => `800 ${s}px ${BODY}`, 34, 26, W - 2 * M, 2);
        fate.lines.forEach(l => { ctx.fillText(l, M, y); y += fate.size * 1.25; });
        y += 14;
        ctx.strokeStyle = RULE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();
        y += 30;

        // The three cards and the fortune
        const cardW = 120, cardH = 200, gap = 20, rowH = cardH + 20, tx = M + cardW + 32, tw = W - M - tx;
        d.cards.forEach((c, i) => {
            const top = y + i * rowH;
            ctx.fillStyle = '#FFFFFF'; ctx.fillRect(M - 4, top - 4, cardW + 8, cardH + 8);
            if (imgs[i]) ctx.drawImage(imgs[i], M, top, cardW, cardH);
            ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeRect(M - 4, top - 4, cardW + 8, cardH + 8);
            ctx.fillStyle = RED; ctx.font = `26px ${DISPLAY}`;
            ctx.fillText(`${c.pos.toUpperCase()} · ${c.name.toUpperCase()}`, tx, top + 30, tw);
            ctx.fillStyle = INK;
            const t = fit(ctx, c.text, s => `italic ${s}px ${FELL}`, 38, 26, tw, 4);
            t.lines.forEach((l, k) => ctx.fillText(l, tx, top + 30 + gap + t.size * (k + 1)));
        });
        y += 3 * rowH + 10;

        // Signature and link
        ctx.strokeStyle = RULE; ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();
        ctx.fillStyle = FADED; ctx.font = `italic 32px ${FELL}`;
        ctx.fillText(d.byTomba ? '— read by Tomba, Reader of the Cards' : 'Entered by the unseen hand, for Mort.', M, y + 48);
        if (d.url) { ctx.fillStyle = INK; ctx.font = `800 30px ${BODY}`; ctx.fillText(d.url.replace(/^https?:\/\//, ''), M, y + 96, W - 2 * M); }

        return new Promise((resolve, reject) => cv.toBlob(b => (b ? resolve(b) : reject(new Error('Could not draw the share image.'))), 'image/png'));
    }

    root.ShareImage = { render };
})(window);
