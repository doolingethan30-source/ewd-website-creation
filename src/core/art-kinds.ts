/**
 * Industry illustrations for templates. Each kind draws a complete, art-directed
 * scene as SVG (no network, no licences) from a 5-colour palette:
 *   [ink, main, soft, background, accent]
 * Templates pass their own palette so imagery matches each design's identity.
 */
export type Pal = [string, string, string, string, string];
type R = () => number;
type Draw = (w: number, h: number, c: Pal, r: R, id: string) => string;

const grad = (id: string, a: string, b: string, vertical = true) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const radial = (id: string, a: string, b: string) => `<radialGradient id="${id}" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const grain = (id: string) => `<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .07 0"/></filter>`;
const noise = (id: string, w: number, h: number) => `<rect width="${w}" height="${h}" filter="url(#${id}n)"/>`;

const skyline: Draw = (w, h, c, r, id) => {
  let b = '';
  let x = -20;
  while (x < w) {
    const bw = w * (0.05 + r() * 0.07), bh = h * (0.25 + r() * 0.5);
    b += `<rect x="${x}" y="${h - bh}" width="${bw}" height="${bh}" fill="${r() > 0.5 ? c[0] : c[1]}"/>`;
    for (let wy = h - bh + 14; wy < h - 10; wy += 22) for (let wx = x + 8; wx < x + bw - 10; wx += 16) if (r() > 0.55) b += `<rect x="${wx}" y="${wy}" width="7" height="10" fill="${c[4]}" opacity="${0.5 + r() * 0.5}"/>`;
    x += bw + 4;
  }
  return `<defs>${grad(id, c[2], c[3])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/><circle cx="${w * 0.72}" cy="${h * 0.3}" r="${h * 0.1}" fill="${c[4]}" opacity=".8"/>${b}`;
};

const house: Draw = (w, h, c, r, id) => {
  const gx = w * 0.18, gw = w * 0.64, gy = h * 0.36, gh = h * 0.46;
  return `<defs>${grad(id, c[3], c[2])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<rect x="0" y="${h * 0.82}" width="${w}" height="${h * 0.18}" fill="${c[1]}" opacity=".35"/>
<rect x="${gx}" y="${gy}" width="${gw * 0.58}" height="${gh}" fill="#fff"/>
<rect x="${gx + gw * 0.5}" y="${gy - h * 0.12}" width="${gw * 0.5}" height="${gh + h * 0.12}" fill="${c[0]}"/>
<rect x="${gx - w * 0.03}" y="${gy - h * 0.025}" width="${gw * 0.66}" height="${h * 0.03}" fill="${c[0]}"/>
<rect x="${gx + gw * 0.47}" y="${gy - h * 0.15}" width="${gw * 0.56}" height="${h * 0.03}" fill="${c[0]}" opacity=".9"/>
<rect x="${gx + gw * 0.06}" y="${gy + gh * 0.18}" width="${gw * 0.4}" height="${gh * 0.5}" fill="${c[2]}" opacity=".9"/><rect x="${gx + gw * 0.255}" y="${gy + gh * 0.18}" width="4" height="${gh * 0.5}" fill="#fff"/>
<rect x="${gx + gw * 0.58}" y="${gy + gh * 0.05}" width="${gw * 0.34}" height="${gh * 0.4}" fill="${c[4]}" opacity=".85"/>
<rect x="${gx + gw * 0.62}" y="${gy + gh * 0.58}" width="${gw * 0.12}" height="${gh * 0.42}" fill="${c[1]}"/>
<circle cx="${w * 0.1}" cy="${h * 0.68}" r="${h * 0.12}" fill="${c[1]}" opacity=".8"/><circle cx="${w * 0.9}" cy="${h * 0.7}" r="${h * 0.1}" fill="${c[1]}" opacity=".7"/>
<rect x="${w * 0.1 - 4}" y="${h * 0.7}" width="8" height="${h * 0.12}" fill="${c[0]}"/><rect x="${w * 0.9 - 4}" y="${h * 0.72}" width="8" height="${h * 0.1}" fill="${c[0]}"/>`;
};

const architecture: Draw = (w, h, c, r, id) => {
  let lines = '';
  for (let i = 0; i < 9; i++) lines += `<rect x="${w * 0.3 + i * w * 0.05}" y="${h * 0.12 + i * 6}" width="${w * 0.018}" height="${h * 0.76 - i * 6}" fill="${c[0]}" opacity="${0.55 + i * 0.05}"/>`;
  return `<defs>${grad(id, c[3], c[2])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<path d="M0 ${h * 0.88} L${w} ${h * 0.88} L${w} ${h} L0 ${h}Z" fill="${c[1]}" opacity=".5"/>
<path d="M${w * 0.12} ${h * 0.88} L${w * 0.12} ${h * 0.3} L${w * 0.82} ${h * 0.14} L${w * 0.82} ${h * 0.88}Z" fill="#fff" opacity=".92"/>
${lines}
<path d="M${w * 0.12} ${h * 0.3} L${w * 0.82} ${h * 0.14} L${w * 0.88} ${h * 0.16} L${w * 0.16} ${h * 0.33}Z" fill="${c[0]}"/>
<rect x="${w * 0.15}" y="${h * 0.6}" width="${w * 0.12}" height="${h * 0.28}" fill="${c[4]}" opacity=".85"/>
<circle cx="${w * 0.9}" cy="${h * 0.24}" r="${h * 0.06}" fill="${c[4]}" opacity=".6"/>`;
};

const car: Draw = (w, h, c, r, id) => {
  const y = h * 0.62;
  return `<defs>${grad(id, c[3], c[2])}${grad(id + 'b', c[1], c[0])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<rect x="0" y="${y + h * 0.13}" width="${w}" height="${h}" fill="${c[0]}" opacity=".9"/>
<rect x="0" y="${y + h * 0.13}" width="${w}" height="3" fill="${c[4]}" opacity=".7"/>
<ellipse cx="${w * 0.5}" cy="${y + h * 0.14}" rx="${w * 0.36}" ry="${h * 0.03}" fill="#000" opacity=".35"/>
<path d="M${w * 0.16} ${y + h * 0.1} C${w * 0.16} ${y - h * 0.02} ${w * 0.22} ${y - h * 0.05} ${w * 0.32} ${y - h * 0.07} L${w * 0.42} ${y - h * 0.17} C${w * 0.5} ${y - h * 0.22} ${w * 0.64} ${y - h * 0.21} ${w * 0.7} ${y - h * 0.1} L${w * 0.8} ${y - h * 0.06} C${w * 0.85} ${y - h * 0.04} ${w * 0.86} ${y + h * 0.04} ${w * 0.85} ${y + h * 0.1}Z" fill="url(#${id}b)"/>
<path d="M${w * 0.44} ${y - h * 0.15} C${w * 0.5} ${y - h * 0.19} ${w * 0.6} ${y - h * 0.19} ${w * 0.65} ${y - h * 0.1} L${w * 0.4} ${y - h * 0.08}Z" fill="${c[2]}" opacity=".75"/>
<rect x="${w * 0.78}" y="${y - h * 0.03}" width="${w * 0.05}" height="${h * 0.02}" rx="4" fill="${c[4]}"/>
${[0.3, 0.72].map((x) => `<circle cx="${w * x}" cy="${y + h * 0.1}" r="${h * 0.075}" fill="${c[0]}"/><circle cx="${w * x}" cy="${y + h * 0.1}" r="${h * 0.045}" fill="${c[2]}"/><circle cx="${w * x}" cy="${y + h * 0.1}" r="${h * 0.015}" fill="${c[0]}"/>`).join('')}`;
};

const mountain: Draw = (w, h, c, r, id) => `<defs>${grad(id, c[4], c[3])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<circle cx="${w * 0.66}" cy="${h * 0.3}" r="${h * 0.09}" fill="#fff" opacity=".7"/>
<path d="M0 ${h * 0.75} L${w * 0.22} ${h * 0.34} L${w * 0.36} ${h * 0.55} L${w * 0.55} ${h * 0.22} L${w * 0.8} ${h * 0.62} L${w} ${h * 0.45} L${w} ${h} L0 ${h}Z" fill="${c[1]}"/>
<path d="M${w * 0.55} ${h * 0.22} L${w * 0.6} ${h * 0.3} L${w * 0.57} ${h * 0.3} L${w * 0.54} ${h * 0.34} L${w * 0.51} ${h * 0.29}Z M${w * 0.22} ${h * 0.34} L${w * 0.26} ${h * 0.41} L${w * 0.2} ${h * 0.4}Z" fill="#fff" opacity=".9"/>
<path d="M0 ${h * 0.85} Q${w * 0.3} ${h * 0.7} ${w * 0.55} ${h * 0.82} T${w} ${h * 0.78} L${w} ${h} L0 ${h}Z" fill="${c[0]}"/>`;

const beach: Draw = (w, h, c, r, id) => `<defs>${grad(id, c[4], c[3])}${grad(id + 's', c[2], c[1])}</defs><rect width="${w}" height="${h * 0.55}" fill="url(#${id})"/>
<circle cx="${w * 0.5}" cy="${h * 0.5}" r="${h * 0.16}" fill="#fff" opacity=".75"/>
<rect y="${h * 0.5}" width="${w}" height="${h * 0.22}" fill="url(#${id}s)"/>
${[0.56, 0.6, 0.65].map((y, i) => `<rect x="${w * (0.3 + i * 0.05)}" y="${h * y}" width="${w * (0.4 - i * 0.1)}" height="3" fill="#fff" opacity=".5"/>`).join('')}
<path d="M0 ${h * 0.72} Q${w * 0.5} ${h * 0.66} ${w} ${h * 0.74} L${w} ${h} L0 ${h}Z" fill="${c[3]}"/>
<path d="M${w * 0.82} ${h} Q${w * 0.8} ${h * 0.6} ${w * 0.86} ${h * 0.34}" stroke="${c[0]}" stroke-width="${w * 0.012}" fill="none"/>
${[-0.5, 0.3, 1.1, 1.9, 2.7].map((a) => `<path d="M${w * 0.86} ${h * 0.34} q${Math.cos(a) * w * 0.07} ${Math.sin(a) * h * 0.06 - h * 0.04} ${Math.cos(a) * w * 0.13} ${Math.sin(a) * h * 0.12 + h * 0.02}" stroke="${c[0]}" stroke-width="${h * 0.025}" stroke-linecap="round" fill="none"/>`).join('')}`;

const portrait: Draw = (w, h, c, r, id) => {
  const cx = w * (0.42 + r() * 0.16), s = Math.min(w, h);
  const hair = r() > 0.5;
  return `<defs>${radial(id, c[2], c[1])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<circle cx="${w * 0.8}" cy="${h * 0.2}" r="${s * 0.14}" fill="${c[4]}" opacity=".35"/>
<path d="M${cx - s * 0.36} ${h} C${cx - s * 0.34} ${h * 0.72} ${cx - s * 0.18} ${h * 0.64} ${cx} ${h * 0.64} C${cx + s * 0.18} ${h * 0.64} ${cx + s * 0.34} ${h * 0.72} ${cx + s * 0.36} ${h}Z" fill="${c[0]}"/>
<rect x="${cx - s * 0.06}" y="${h * 0.5}" width="${s * 0.12}" height="${h * 0.16}" fill="${c[3]}" opacity=".95"/>
<ellipse cx="${cx}" cy="${h * 0.42}" rx="${s * 0.13}" ry="${s * 0.16}" fill="${c[3]}"/>
${hair ? `<path d="M${cx - s * 0.15} ${h * 0.44} C${cx - s * 0.18} ${h * 0.2} ${cx + s * 0.2} ${h * 0.18} ${cx + s * 0.15} ${h * 0.46} C${cx + s * 0.1} ${h * 0.3} ${cx - s * 0.08} ${h * 0.3} ${cx - s * 0.15} ${h * 0.44}Z" fill="${c[0]}"/>`
    : `<path d="M${cx - s * 0.16} ${h * 0.62} C${cx - s * 0.24} ${h * 0.24} ${cx + s * 0.24} ${h * 0.2} ${cx + s * 0.17} ${h * 0.62} C${cx + s * 0.14} ${h * 0.4} ${cx + s * 0.1} ${h * 0.3} ${cx} ${h * 0.3} C${cx - s * 0.1} ${h * 0.3} ${cx - s * 0.14} ${h * 0.4} ${cx - s * 0.16} ${h * 0.62}Z" fill="${c[0]}"/>`}`;
};

const fitness: Draw = (w, h, c, r, id) => `<defs>${grad(id, c[0], c[1])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${-w * 0.1 + i * w * 0.2}" y="0" width="${w * 0.06}" height="${h}" fill="${c[4]}" opacity=".06" transform="skewX(-18)"/>`).join('')}
<rect x="${w * 0.22}" y="${h * 0.47}" width="${w * 0.56}" height="${h * 0.05}" rx="6" fill="${c[2]}"/>
${[0.2, 0.26, 0.74, 0.8].map((x, i) => `<rect x="${w * x - w * 0.025}" y="${h * (i % 3 === 0 ? 0.3 : 0.36)}" width="${w * 0.05}" height="${h * (i % 3 === 0 ? 0.4 : 0.28)}" rx="8" fill="${i % 3 === 0 ? c[4] : c[3]}"/>`).join('')}
<path d="M${w * 0.62} ${h * 0.86} a${h * 0.12} ${h * 0.12} 0 1 1 ${h * 0.001} 0Z" fill="${c[4]}" opacity=".9"/>
<path d="M${w * 0.6} ${h * 0.64} q${h * 0.06} -${h * 0.1} ${h * 0.12} 0" stroke="${c[4]}" stroke-width="${h * 0.03}" fill="none"/>`;

const spa: Draw = (w, h, c, r, id) => {
  const cx = w * 0.42;
  return `<defs>${grad(id, c[3], c[2])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<ellipse cx="${w * 0.5}" cy="${h * 0.86}" rx="${w * 0.4}" ry="${h * 0.05}" fill="${c[1]}" opacity=".25"/>
${[[0.26, 0.12, 0.05], [0.18, 0.1, 0.045], [0.12, 0.085, 0.04], [0.07, 0.065, 0.035]].map(([y, rx, ry], i) => `<ellipse cx="${cx + (i % 2 ? 8 : -6)}" cy="${h * (0.84 - y * 1.6)}" rx="${w * rx}" ry="${h * ry * 1.4}" fill="${i % 2 ? c[1] : c[0]}" opacity="${0.85 - i * 0.08}"/>`).join('')}
<path d="M${w * 0.68} ${h * 0.86} C${w * 0.6} ${h * 0.5} ${w * 0.72} ${h * 0.3} ${w * 0.8} ${h * 0.18} C${w * 0.82} ${h * 0.4} ${w * 0.78} ${h * 0.62} ${w * 0.68} ${h * 0.86}Z" fill="${c[4]}" opacity=".75"/>
<path d="M${w * 0.68} ${h * 0.86} L${w * 0.79} ${h * 0.22}" stroke="${c[3]}" stroke-width="3" opacity=".6"/>
<rect x="${w * 0.16}" y="${h * 0.62}" width="${w * 0.07}" height="${h * 0.24}" rx="6" fill="#fff"/><path d="M${w * 0.195} ${h * 0.6} q-8 -${h * 0.05} 0 -${h * 0.09} q8 ${h * 0.05} 0 ${h * 0.09}Z" fill="${c[4]}"/>`;
};

const botanical: Draw = (w, h, c, r, id) => {
  let leaves = '';
  for (let i = 0; i < 9; i++) {
    const x = r() * w, y = r() * h, s = h * (0.18 + r() * 0.3), a = r() * 360;
    leaves += `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0 C${s * 0.4} -${s * 0.3} ${s * 0.8} -${s * 0.1} ${s} 0 C${s * 0.8} ${s * 0.1} ${s * 0.4} ${s * 0.3} 0 0Z" fill="${[c[0], c[1], c[2]][i % 3]}" opacity="${0.55 + r() * 0.4}"/><path d="M0 0 L${s} 0" stroke="${c[3]}" stroke-width="1.5" opacity=".5"/></g>`;
  }
  return `<defs>${grad(id, c[3], c[2])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>${leaves}<circle cx="${w * 0.5}" cy="${h * 0.5}" r="${h * 0.18}" fill="${c[4]}" opacity=".25"/>`;
};

const medical: Draw = (w, h, c, r, id) => `<defs>${grad(id, c[3], c[2])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<circle cx="${w * 0.7}" cy="${h * 0.45}" r="${h * 0.32}" fill="#fff" opacity=".7"/>
<path d="M${w * 0.7 - h * 0.06} ${h * 0.27} h${h * 0.12} v${h * 0.12} h${h * 0.12} v${h * 0.12} h-${h * 0.12} v${h * 0.12} h-${h * 0.12} v-${h * 0.12} h-${h * 0.12} v-${h * 0.12} h${h * 0.12}Z" fill="${c[1]}"/>
<path d="M${w * 0.12} ${h * 0.62} h${w * 0.12} l${w * 0.03} -${h * 0.12} l${w * 0.04} ${h * 0.22} l${w * 0.04} -${h * 0.18} l${w * 0.03} ${h * 0.08} h${w * 0.14}" stroke="${c[4]}" stroke-width="${h * 0.012}" fill="none" stroke-linejoin="round"/>
<rect x="${w * 0.1}" y="${h * 0.78}" width="${w * 0.3}" height="${h * 0.035}" rx="8" fill="${c[1]}" opacity=".3"/><rect x="${w * 0.1}" y="${h * 0.84}" width="${w * 0.2}" height="${h * 0.035}" rx="8" fill="${c[1]}" opacity=".2"/>`;

const dashboard: Draw = (w, h, c, r, id) => {
  const x = w * 0.08, y = h * 0.12, ww = w * 0.84, hh = h * 0.8;
  let bars = '';
  for (let i = 0; i < 10; i++) { const bh = hh * (0.12 + r() * 0.3); bars += `<rect x="${x + ww * 0.3 + i * ww * 0.035}" y="${y + hh * 0.86 - bh}" width="${ww * 0.022}" height="${bh}" rx="3" fill="${i === 7 ? c[4] : c[1]}" opacity="${i === 7 ? 1 : 0.55}"/>`; }
  let line = `M${x + ww * 0.72} ${y + hh * 0.6}`;
  for (let i = 1; i < 8; i++) line += ` L${x + ww * (0.72 + i * 0.033)} ${y + hh * (0.6 - r() * 0.3)}`;
  return `<defs>${grad(id, c[2], c[3])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<rect x="${x}" y="${y}" width="${ww}" height="${hh}" rx="18" fill="#fff" stroke="${c[0]}" stroke-opacity=".08"/>
<rect x="${x}" y="${y}" width="${ww * 0.2}" height="${hh}" rx="18" fill="${c[0]}"/>
${[0.16, 0.24, 0.32, 0.4].map((yy, i) => `<rect x="${x + ww * 0.03}" y="${y + hh * yy}" width="${ww * (i === 0 ? 0.12 : 0.1)}" height="${hh * 0.03}" rx="4" fill="${i === 0 ? c[4] : '#fff'}" opacity="${i === 0 ? 1 : 0.3}"/>`).join('')}
${[0, 1, 2].map((i) => `<rect x="${x + ww * (0.24 + i * 0.25)}" y="${y + hh * 0.08}" width="${ww * 0.22}" height="${hh * 0.2}" rx="12" fill="${c[3]}"/><rect x="${x + ww * (0.26 + i * 0.25)}" y="${y + hh * 0.13}" width="${ww * 0.08}" height="${hh * 0.03}" rx="4" fill="${c[0]}" opacity=".35"/><rect x="${x + ww * (0.26 + i * 0.25)}" y="${y + hh * 0.19}" width="${ww * 0.12}" height="${hh * 0.05}" rx="5" fill="${i === 1 ? c[4] : c[1]}"/>`).join('')}
${bars}<path d="${line}" stroke="${c[4]}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
};

const phone: Draw = (w, h, c, r, id) => {
  const pw = h * 0.42, ph = h * 0.84, x = w * 0.5 - pw / 2, y = h * 0.08;
  return `<defs>${grad(id, c[1], c[0])}${grad(id + 'g', c[4], c[2])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<circle cx="${w * 0.25}" cy="${h * 0.7}" r="${h * 0.25}" fill="${c[4]}" opacity=".18"/><circle cx="${w * 0.8}" cy="${h * 0.25}" r="${h * 0.2}" fill="${c[2]}" opacity=".18"/>
<rect x="${x}" y="${y}" width="${pw}" height="${ph}" rx="${pw * 0.14}" fill="${c[0]}" stroke="#fff" stroke-opacity=".25" stroke-width="3"/>
<rect x="${x + 10}" y="${y + 10}" width="${pw - 20}" height="${ph - 20}" rx="${pw * 0.11}" fill="${c[3]}"/>
<rect x="${x + 22}" y="${y + ph * 0.1}" width="${pw - 44}" height="${ph * 0.26}" rx="16" fill="url(#${id}g)"/>
${[0.42, 0.53, 0.64, 0.75].map((yy, i) => `<rect x="${x + 22}" y="${y + ph * yy}" width="${pw * 0.14}" height="${pw * 0.14}" rx="10" fill="${i % 2 ? c[1] : c[4]}" opacity=".85"/><rect x="${x + 30 + pw * 0.14}" y="${y + ph * yy + 6}" width="${pw * 0.45}" height="8" rx="4" fill="${c[0]}" opacity=".5"/><rect x="${x + 30 + pw * 0.14}" y="${y + ph * yy + 22}" width="${pw * 0.3}" height="7" rx="4" fill="${c[0]}" opacity=".2"/>`).join('')}`;
};

const stage: Draw = (w, h, c, r, id) => {
  let beams = '', crowd = '';
  for (let i = 0; i < 6; i++) { const x = w * (0.1 + i * 0.16); beams += `<path d="M${x} 0 L${x - w * 0.12 + r() * w * 0.24} ${h} L${x + w * 0.08} ${h}Z" fill="${i % 2 ? c[4] : c[2]}" opacity=".16"/>`; }
  for (let x = 0; x < w; x += w * 0.04) crowd += `<circle cx="${x + r() * 10}" cy="${h * (0.86 + r() * 0.04)}" r="${h * 0.035}" fill="${c[0]}"/>`;
  for (let i = 0; i < 7; i++) crowd += `<path d="M${w * (0.1 + r() * 0.8)} ${h * 0.86} l${r() * 20 - 10} -${h * (0.1 + r() * 0.06)}" stroke="${c[0]}" stroke-width="${h * 0.018}" stroke-linecap="round"/>`;
  return `<defs>${radial(id, c[1], c[0])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>${beams}
<rect x="${w * 0.2}" y="${h * 0.56}" width="${w * 0.6}" height="${h * 0.04}" fill="${c[4]}" opacity=".5"/>
<circle cx="${w * 0.5}" cy="${h * 0.42}" r="${h * 0.1}" fill="${c[4]}" opacity=".35"/>${crowd}<rect y="${h * 0.9}" width="${w}" height="${h * 0.1}" fill="${c[0]}"/>`;
};

const books: Draw = (w, h, c, r, id) => {
  let st = '';
  let y = h * 0.82;
  for (let i = 0; i < 5; i++) { const bw = w * (0.32 + r() * 0.12), bh = h * (0.07 + r() * 0.03); st += `<rect x="${w * 0.5 - bw / 2 + (r() - 0.5) * 30}" y="${y - bh}" width="${bw}" height="${bh}" rx="4" fill="${[c[0], c[1], c[4], c[2], c[0]][i]}"/><rect x="${w * 0.5 - bw / 2 + 14}" y="${y - bh * 0.6}" width="${bw * 0.3}" height="3" fill="#fff" opacity=".5"/>`; y -= bh + 2; }
  return `<defs>${grad(id, c[3], c[2])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>${st}
<path d="M${w * 0.7} ${y - h * 0.02} l${w * 0.08} -${h * 0.2} l${w * 0.02} ${h * 0.01} l-${w * 0.08} ${h * 0.2}Z" fill="${c[4]}"/>
<circle cx="${w * 0.24}" cy="${h * 0.24}" r="${h * 0.08}" fill="${c[4]}" opacity=".35"/><rect x="0" y="${h * 0.82}" width="${w}" height="${h * 0.18}" fill="${c[1]}" opacity=".25"/>`;
};

const crane: Draw = (w, h, c, r, id) => {
  let frame = '';
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) frame += `<rect x="${w * (0.46 + j * 0.09)}" y="${h * (0.4 + i * 0.1)}" width="${w * 0.085}" height="${h * 0.095}" fill="none" stroke="${c[0]}" stroke-width="5"/>`;
  return `<defs>${grad(id, c[4], c[3])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<rect x="${w * 0.2}" y="${h * 0.14}" width="${w * 0.03}" height="${h * 0.76}" fill="${c[1]}"/>
${[0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map((y) => `<path d="M${w * 0.2} ${h * y} l${w * 0.03} ${h * 0.05}" stroke="${c[0]}" stroke-width="2"/>`).join('')}
<rect x="${w * 0.08}" y="${h * 0.14}" width="${w * 0.66}" height="${h * 0.025}" fill="${c[1]}"/>
<path d="M${w * 0.215} ${h * 0.06} L${w * 0.08} ${h * 0.14} M${w * 0.215} ${h * 0.06} L${w * 0.6} ${h * 0.14}" stroke="${c[0]}" stroke-width="3"/>
<path d="M${w * 0.6} ${h * 0.16} V${h * 0.34}" stroke="${c[0]}" stroke-width="2"/><rect x="${w * 0.57}" y="${h * 0.34}" width="${w * 0.06}" height="${h * 0.03}" fill="${c[0]}"/>
${frame}<rect y="${h * 0.9}" width="${w}" height="${h * 0.1}" fill="${c[0]}"/>`;
};

const bottle: Draw = (w, h, c, r, id) => `<defs>${grad(id, c[3], c[2])}${grad(id + 'g', c[1], c[0], false)}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<rect y="${h * 0.78}" width="${w}" height="${h * 0.22}" fill="${c[2]}" opacity=".6"/>
<circle cx="${w * 0.66}" cy="${h * 0.32}" r="${h * 0.22}" fill="${c[4]}" opacity=".25"/>
<rect x="${w * 0.3}" y="${h * 0.34}" width="${w * 0.14}" height="${h * 0.46}" rx="${w * 0.03}" fill="url(#${id}g)"/><rect x="${w * 0.34}" y="${h * 0.26}" width="${w * 0.06}" height="${h * 0.09}" fill="${c[0]}"/><rect x="${w * 0.32}" y="${h * 0.5}" width="${w * 0.1}" height="${h * 0.12}" fill="#fff" opacity=".7"/>
<rect x="${w * 0.5}" y="${h * 0.5}" width="${w * 0.12}" height="${h * 0.3}" rx="${w * 0.06}" fill="${c[4]}"/><rect x="${w * 0.535}" y="${h * 0.44}" width="${w * 0.05}" height="${h * 0.07}" rx="4" fill="${c[0]}"/>
<rect x="${w * 0.66}" y="${h * 0.62}" width="${w * 0.12}" height="${h * 0.18}" rx="10" fill="#fff"/><rect x="${w * 0.66}" y="${h * 0.58}" width="${w * 0.12}" height="${h * 0.05}" rx="6" fill="${c[1]}"/>`;

const fashion: Draw = (w, h, c, r, id) => `<defs>${grad(id, c[3], c[2])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<rect x="${w * 0.1}" y="${h * 0.14}" width="${w * 0.8}" height="6" rx="3" fill="${c[0]}"/>
${[0.24, 0.44, 0.64].map((x, i) => `<path d="M${w * (x + 0.06)} ${h * 0.15} v${h * 0.05} l-${w * 0.08} ${h * 0.06} h${w * 0.16} z" fill="none" stroke="${c[0]}" stroke-width="3"/><path d="M${w * (x - 0.02)} ${h * 0.26} h${w * 0.16} l${w * 0.03} ${h * (0.5 + i * 0.04)} h-${w * 0.22}z" fill="${[c[1], c[4], c[0]][i]}"/>`).join('')}
<rect y="${h * 0.88}" width="${w}" height="${h * 0.12}" fill="${c[1]}" opacity=".3"/>`;

const coffee: Draw = (w, h, c, r, id) => `<defs>${grad(id, c[3], c[2])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<ellipse cx="${w * 0.5}" cy="${h * 0.78}" rx="${w * 0.26}" ry="${h * 0.06}" fill="#fff"/>
<path d="M${w * 0.36} ${h * 0.42} h${w * 0.28} l-${w * 0.03} ${h * 0.3} q0 ${h * 0.05} -${w * 0.05} ${h * 0.05} h-${w * 0.12} q-${w * 0.05} 0 -${w * 0.05} -${h * 0.05}z" fill="${c[0]}"/>
<path d="M${w * 0.63} ${h * 0.48} q${w * 0.08} 0 ${w * 0.06} ${h * 0.08} q-${w * 0.02} ${h * 0.06} -${w * 0.08} ${h * 0.05}" stroke="${c[0]}" stroke-width="${w * 0.018}" fill="none"/>
<ellipse cx="${w * 0.5}" cy="${h * 0.42}" rx="${w * 0.14}" ry="${h * 0.03}" fill="${c[4]}"/>
${[0.44, 0.5, 0.56].map((x) => `<path d="M${w * x} ${h * 0.36} q-${w * 0.02} -${h * 0.06} 0 -${h * 0.1} q${w * 0.02} -${h * 0.05} 0 -${h * 0.1}" stroke="${c[1]}" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round"/>`).join('')}`;

const chapel: Draw = (w, h, c, r, id) => `<defs>${grad(id, c[0], c[1])}${grad(id + 'l', c[4], c[3])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
${[0.2, 0.42, 0.64].map((x) => `<path d="M${w * x} ${h * 0.82} V${h * 0.34} a${w * 0.08} ${w * 0.08} 0 0 1 ${w * 0.16} 0 V${h * 0.82}Z" fill="url(#${id}l)" opacity=".9"/><path d="M${w * (x + 0.08)} ${h * 0.82} V${h * 0.28} M${w * x} ${h * 0.5} H${w * (x + 0.16)}" stroke="${c[0]}" stroke-width="4" opacity=".6"/>`).join('')}
<path d="M${w * 0.15} ${h} L${w * 0.35} ${h * 0.82} L${w * 0.65} ${h * 0.82} L${w * 0.85} ${h}Z" fill="${c[4]}" opacity=".15"/>`;

const plane: Draw = (w, h, c, r, id) => `<defs>${grad(id, c[1], c[3])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
${[0.2, 0.55, 0.8].map((y, i) => `<ellipse cx="${w * (0.2 + i * 0.3)}" cy="${h * y + 40}" rx="${w * 0.22}" ry="${h * 0.07}" fill="#fff" opacity=".7"/><ellipse cx="${w * (0.28 + i * 0.3)}" cy="${h * y + 20}" rx="${w * 0.12}" ry="${h * 0.07}" fill="#fff" opacity=".8"/>`).join('')}
<g transform="translate(${w * 0.55} ${h * 0.36}) rotate(-14)"><rect x="-${w * 0.16}" y="-${h * 0.025}" width="${w * 0.32}" height="${h * 0.05}" rx="${h * 0.025}" fill="#fff"/><path d="M-${w * 0.02} 0 L-${w * 0.09} ${h * 0.16} L-${w * 0.05} ${h * 0.16} L${w * 0.05} 0Z M-${w * 0.02} 0 L-${w * 0.07} -${h * 0.12} L-${w * 0.04} -${h * 0.12} L${w * 0.04} 0Z" fill="${c[0]}"/><path d="M-${w * 0.15} 0 L-${w * 0.17} -${h * 0.07} L-${w * 0.13} -${h * 0.07} L-${w * 0.11} 0Z" fill="${c[4]}"/></g>
<path d="M0 ${h * 0.62} Q${w * 0.3} ${h * 0.5} ${w * 0.45} ${h * 0.42}" stroke="#fff" stroke-width="3" stroke-dasharray="10 12" fill="none" opacity=".7"/>`;

const plate: Draw = (w, h, c, r, id) => {
  let bits = '';
  for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = r() * h * 0.17; bits += `<ellipse cx="${w / 2 + Math.cos(a) * d}" cy="${h / 2 + Math.sin(a) * d}" rx="${h * (0.02 + r() * 0.04)}" ry="${h * (0.015 + r() * 0.03)}" fill="${[c[4], c[1], c[2]][i % 3]}" transform="rotate(${r() * 180} ${w / 2 + Math.cos(a) * d} ${h / 2 + Math.sin(a) * d})"/>`; }
  return `<defs>${radial(id, c[1], c[0])}</defs><rect width="${w}" height="${h}" fill="url(#${id})"/>
<circle cx="${w / 2 + 12}" cy="${h / 2 + 16}" r="${h * 0.36}" fill="#000" opacity=".25"/><circle cx="${w / 2}" cy="${h / 2}" r="${h * 0.36}" fill="${c[3]}"/><circle cx="${w / 2}" cy="${h / 2}" r="${h * 0.27}" fill="#fff" opacity=".6"/>${bits}
<rect x="${w * 0.14}" y="${h * 0.2}" width="${w * 0.012}" height="${h * 0.6}" rx="4" fill="${c[3]}" opacity=".8"/><rect x="${w * 0.85}" y="${h * 0.2}" width="${w * 0.014}" height="${h * 0.6}" rx="4" fill="${c[3]}" opacity=".8"/>`;
};

const photo: Draw = (w, h, c, r, id) => {
  // A moody "film photograph": layered dunes/hills with haze, grain and a vignette.
  let layers = '';
  for (let i = 0; i < 5; i++) {
    const base = h * (0.45 + i * 0.12), amp = h * (0.05 + r() * 0.1);
    let d = `M0 ${base}`;
    for (let x = 0; x <= w; x += w / 4) d += ` Q${x + w / 8} ${base - amp * (r() * 2 - 0.3)} ${x + w / 4} ${base}`;
    layers += `<path d="${d} L${w} ${h} L0 ${h}Z" fill="${c[i < 2 ? 2 : i < 4 ? 1 : 0]}" opacity="${0.35 + i * 0.16}"/>`;
  }
  return `<defs>${grad(id, c[4], c[3])}${grain(id)}<radialGradient id="${id}v" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>
<rect width="${w}" height="${h}" fill="url(#${id})"/><circle cx="${w * (0.25 + r() * 0.5)}" cy="${h * 0.32}" r="${h * 0.08}" fill="#fff" opacity=".65"/>${layers}${noise(id, w, h)}<rect width="${w}" height="${h}" fill="url(#${id}v)"/>`;
};

const pattern: Draw = (w, h, c, r, id) => {
  let s = '';
  const n = 6, cell = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < Math.ceil(h / cell); j++) {
    const k = Math.floor(r() * 4), x = i * cell, y = j * cell, col = c[Math.floor(r() * 5)];
    s += k === 0 ? `<circle cx="${x + cell / 2}" cy="${y + cell / 2}" r="${cell * 0.42}" fill="${col}"/>`
      : k === 1 ? `<path d="M${x} ${y + cell} A${cell} ${cell} 0 0 1 ${x + cell} ${y}L${x + cell} ${y + cell}Z" fill="${col}"/>`
        : k === 2 ? `<rect x="${x + cell * 0.1}" y="${y + cell * 0.1}" width="${cell * 0.8}" height="${cell * 0.8}" fill="${col}"/>`
          : `<path d="M${x} ${y} L${x + cell} ${y} L${x} ${y + cell}Z" fill="${col}"/>`;
  }
  return `<rect width="${w}" height="${h}" fill="${c[3]}"/>${s}`;
};

const gradientMesh: Draw = (w, h, c, r, id) => `<defs><filter id="${id}b"><feGaussianBlur stdDeviation="${Math.min(w, h) * 0.08}"/></filter>${grain(id)}</defs><rect width="${w}" height="${h}" fill="${c[0]}"/>
<g filter="url(#${id}b)">${[1, 4, 2, 1, 4].map((k, i) => `<circle cx="${w * (0.1 + r() * 0.8)}" cy="${h * (0.1 + r() * 0.8)}" r="${h * (0.25 + r() * 0.25)}" fill="${c[k]}" opacity="${0.6 + r() * 0.35}"/>`).join('')}</g>${noise(id, w, h)}`;

export const ART_KINDS: Record<string, Draw> = {
  skyline, house, architecture, car, mountain, beach, portrait, fitness, spa, botanical, medical, dashboard, phone,
  stage, books, crane, bottle, fashion, coffee, chapel, plane, plate, photo, pattern, mesh: gradientMesh,
};
export type ExtraArtKind = keyof typeof ART_KINDS;
