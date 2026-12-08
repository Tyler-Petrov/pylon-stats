import type { Team } from '#lib/types.js';

/*
 * The field for the drive chart, in yards: `x` from the back of the drive's own end zone (0) to the back of the one
 * it's going for (120), `y` from the far sideline (0) to the near one (53⅓). Past the lines, MARGIN yards
 * of dark apron.
 */
export const LENGTH = 120;
export const WIDTH = 160 / 3;
export const MARGIN = 3;

/*
 * The camera, from high in the stands at midfield, looking well down onto the field. A spot `z` yards in from the
 * near sideline shrinks by k = 1 / (1 + A·z) toward a vanishing point above it. On the grass that's a true
 * perspective, so the field can be painted flat and then laid down under it row by row (`paint`).
 */
const SCALE = 10;
const A = 0.0042;
const FORE = 0.8;
const DEPTH = (FORE * SCALE) / A;

/** Where a spot on the field lands on screen, and how much it's shrunk there. */
export function at(x: number, y: number) {
	const k = 1 / (1 + A * (WIDTH - y));
	return { x: (x - 60) * SCALE * k, y: -DEPTH * (1 - k), k };
}

/** How wide a run of yards is drawn where it is: a line a yard wide is narrower across the field. */
export const yards = (n: number, k: number) => n * SCALE * k;

/** The box the field and its apron fill on screen. */
export const bounds = (() => {
	const far = at(0, -MARGIN);
	const nearLeft = at(-MARGIN, WIDTH + MARGIN);
	return {
		left: nearLeft.x,
		right: -nearLeft.x,
		top: far.y,
		bottom: nearLeft.y
	};
})();

// ---------- Painting ----------

/** Canvas pixels per yard for the flat painting, and how wide the finished picture is. */
const R = 24;
const OUT = 2400;

const painted = new Map<string, Promise<string | null>>();

/**
 * The field painted for one drive: its team's end zone on the left, the other's on the right, the home team's logo
 * at midfield. The paint follows the NFL rulebook (Rule 1): a 6 ft border, yard lines every 5 yards stopping 8 in
 * short of it, 1-yard ticks inside each sideline and at hash marks 70 ft 9 in from them, the 2-yard line, numbers 6
 * ft tall with their bottoms 12 yards from the sideline and an arrow toward the nearer goal, pylons at the corners.
 * Resolves to an image URL that fills `bounds`, or null where the browser can't paint it. Painted once per pairing.
 */
export function paint(offense: Team, defense: Team, home: Team) {
	const key = `${offense.id}-${defense.id}-${home.id}`;
	let done = painted.get(key);
	if (!done) {
		done = draw(offense, defense, home).catch(() => null);
		painted.set(key, done);
	}
	return done;
}

function image(src: string) {
	return new Promise<HTMLImageElement | null>((resolve) => {
		const img = new Image();
		// ESPN's CDN allows it, and without it the finished canvas can't be read back into a picture.
		img.crossOrigin = 'anonymous';
		img.onload = () => resolve(img);
		img.onerror = () => resolve(null);
		img.src = src;
	});
}

/** One colour part way to another, for paint that lets the grass show through. */
function mix(a: string, b: string, t: number) {
	const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
	const [x, y] = [rgb(a), rgb(b)];
	return `rgb(${x.map((c, i) => Math.round(c * t + y[i] * (1 - t))).join(',')})`;
}

const FONT = '"Big Shoulders Display Variable", "Arial Narrow", sans-serif';
const PAINT = '#e9ede5';
const GRASS = '#132019';
const MOWN = '#16251d';
const APRON = '#0b100d';
const PYLON = '#ff7a2f';

async function draw(offense: Team, defense: Team, home: Team) {
	const [logos] = await Promise.all([
		Promise.all([offense, defense, home].map((team) => image(team.logo))),
		document.fonts.load(`800 40px ${FONT}`),
		document.fonts.load(`600 40px ${FONT}`)
	]);
	const [offenseLogo, defenseLogo, homeLogo] = logos;

	// The field flat, from straight above.
	const flat = document.createElement('canvas');
	flat.width = Math.round((LENGTH + 2 * MARGIN) * R);
	flat.height = Math.round((WIDTH + 2 * MARGIN) * R);
	const g = flat.getContext('2d');
	if (!g) return null;
	g.setTransform(R, 0, 0, R, MARGIN * R, MARGIN * R);

	const fill = (color: string, alpha: number, x: number, y: number, w: number, h: number) => {
		g.globalAlpha = alpha;
		g.fillStyle = color;
		g.fillRect(x, y, w, h);
		g.globalAlpha = 1;
	};
	// How wide a line of lettering is, and how tall its capitals stand, in yards.
	const measure = (str: string, size: number, weight: number, spacing = 0) => {
		g.save();
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.font = `${weight} ${size * R}px ${FONT}`;
		g.letterSpacing = `${spacing * R}px`;
		const m = g.measureText(str);
		g.restore();
		return { width: m.width / R, height: m.actualBoundingBoxAscent / R };
	};
	// Lettering a size in yards, set in real pixels so the glyphs are drawn at full size.
	const text = (
		str: string,
		x: number,
		y: number,
		size: number,
		weight: number,
		align: CanvasTextAlign,
		alpha: number,
		spacing = 0
	) => {
		g.save();
		g.translate(x, y);
		g.scale(1 / R, 1 / R);
		g.font = `${weight} ${size * R}px ${FONT}`;
		g.letterSpacing = `${spacing * R}px`;
		g.textAlign = align;
		g.globalAlpha = alpha;
		g.fillStyle = PAINT;
		g.fillText(str, 0, 0);
		g.restore();
	};

	fill(APRON, 1, -MARGIN, -MARGIN, LENGTH + 2 * MARGIN, WIDTH + 2 * MARGIN);
	fill(PAINT, 0.3, -2, -2, LENGTH + 4, WIDTH + 4);
	fill(GRASS, 1, 0, 0, LENGTH, WIDTH);
	for (let x = 10; x < 110; x += 10) fill(MOWN, 1, x, 0, 5, WIDTH);

	// Each end zone in its team's colour, with the name and logo painted across it, reading from the field of play:
	// from here, up the screen on the left and down it on the right.
	for (const [team, logo, x0, turn] of [
		[offense, offenseLogo, 0, -1],
		[defense, defenseLogo, 110, 1]
	] as const) {
		// As tall as fits the end zone, or smaller where a long name (Buccaneers) would run under the logos.
		const name = team.nickname.toUpperCase();
		const room = 2 * (18.5 - 3.3 - 0.8);
		const size = 7.4 * Math.min(1, room / measure(name, 7.4, 800, 0.5).width);
		const spacing = (0.5 * size) / 7.4;
		fill(mix(team.uniform.main, GRASS, 0.55), 1, x0, 0, 10, WIDTH);
		g.save();
		g.translate(x0 + 5, WIDTH / 2);
		g.rotate((turn * Math.PI) / 2);
		text(name, 0, measure(name, size, 800, spacing).height / 2, size, 800, 'center', 0.85, spacing);
		if (logo) {
			g.globalAlpha = 0.9;
			for (const side of [-1, 1]) g.drawImage(logo, side * 18.5 - 3.3, -3.3, 6.6, 6.6);
			g.globalAlpha = 1;
		}
		g.restore();
	}

	// Yard lines stop 8 in short of the border. The goal lines are 8 in wide and lie in the end zones.
	for (let x = 15; x <= 105; x += 5) fill(PAINT, 0.5, x - 0.08, 0.22, 0.16, WIDTH - 0.44);
	for (const x of [10 - 0.22, 110]) fill(PAINT, 0.5, x, 0.22, 0.22, WIDTH - 0.44);
	const farHash = 23.583;
	const nearHash = WIDTH - 23.583;
	const tick = 0.667;
	for (let x = 11; x < 110; x++) {
		if (x % 5 === 0) {
			for (const y of [farHash - 0.06, nearHash - 0.06])
				fill(PAINT, 0.5, x - tick / 2, y, tick, 0.12);
			continue;
		}
		for (const y of [0.22, farHash - tick, nearHash, WIDTH - 0.22 - tick])
			fill(PAINT, 0.45, x - 0.06, y, 0.12, tick);
	}
	for (const x of [12, 108]) fill(PAINT, 0.5, x - 0.06, WIDTH / 2 - 0.5, 0.12, 1);

	// The numbers straddle their yard line. The far row reads from the far sideline, so from here it's upside down.
	// 6 ft of visible digit, measured from the face itself.
	const size = (2.85 * 2) / measure('0', 2.85, 600).height;
	const gap = 0.3;
	const digit = measure('0', size, 600).width;
	for (let n = 10; n <= 50; n += 10) {
		for (const x of n === 50 ? [60] : [10 + n, 110 - n]) {
			for (const far of [false, true]) {
				const base = far ? 14 : WIDTH - 12;
				g.save();
				if (far) {
					g.translate(x, base - 1);
					g.rotate(Math.PI);
					g.translate(-x, -(base - 1));
				}
				text(String(n)[0], x - gap, base, size, 600, 'right', 0.55);
				text('0', x + gap, base, size, 600, 'left', 0.55);
				if (n < 50) {
					const toward = x < 60 ? -1 : 1;
					const d = far ? -toward : toward;
					const back = x + d * (gap + digit + 0.3);
					const mid = base - 1.5;
					g.globalAlpha = 0.55;
					g.fillStyle = PAINT;
					g.beginPath();
					g.moveTo(back, mid - 0.5);
					g.lineTo(back + d * 0.55, mid);
					g.lineTo(back, mid + 0.5);
					g.fill();
					g.globalAlpha = 1;
				}
				g.restore();
			}
		}
	}
	if (homeLogo) {
		g.globalAlpha = 0.5;
		g.drawImage(homeLogo, 60 - 4.6, WIDTH / 2 - 4.6, 9.2, 9.2);
		g.globalAlpha = 1;
	}
	for (const x of [0, 10, 110, 120])
		for (const y of [0, WIDTH]) fill(PYLON, 1, x - 0.3, y - 0.3, 0.6, 0.6);

	// Then laid down under the camera a row at a time: each row on screen is one line across the field, shrunk.
	const out = document.createElement('canvas');
	const q = OUT / (bounds.right - bounds.left);
	out.width = OUT;
	out.height = Math.ceil((bounds.bottom - bounds.top) * q);
	const o = out.getContext('2d');
	if (!o) return null;
	o.imageSmoothingQuality = 'high';
	// The field's own y for a row on screen, undoing `at`.
	const across = (screenY: number) => WIDTH - (1 / (1 + screenY / DEPTH) - 1) / A;
	for (let row = 0; row < out.height; row++) {
		const y0 = across(bounds.top + row / q);
		const y1 = across(bounds.top + (row + 1) / q);
		const from = (y0 + MARGIN) * R;
		const rows = Math.max(1, (y1 - y0) * R);
		if (from + rows > flat.height) break;
		const k = at(0, (y0 + y1) / 2).k;
		const left = (at(-MARGIN, (y0 + y1) / 2).x - bounds.left) * q;
		o.drawImage(
			flat,
			0,
			from,
			flat.width,
			rows,
			left,
			row,
			(LENGTH + 2 * MARGIN) * SCALE * k * q,
			1
		);
	}
	const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/webp', 0.9));
	return blob && URL.createObjectURL(blob);
}
