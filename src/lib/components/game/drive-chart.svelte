<script module lang="ts">
	import type { Drive, Play, PlayPath, Team } from '#lib/types.js';

	export type Charted = Play & { path: PlayPath };

	/** The plays a drive's chart draws, in order: the ones that moved the ball, or tried to. */
	export function charted(drive: Drive): Charted[] {
		return drive.plays.filter((p): p is Charted => p.path !== null);
	}

	/**
	 * What a play is labelled with, on the field and in the list: the down it was on. A punt or a field goal is on
	 * one too, usually 4th. A kickoff goes without: it's on no down.
	 */
	export function tagOf(play: Charted) {
		return play.path.kind === 'kickoff' ? null : play.downNumber;
	}

	/** Each kind of play in the colour of its kind of stat, so a catch here is a catch in the box score. */
	export function colorOf(path: PlayPath) {
		switch (path.kind) {
			case 'run':
				return 'var(--kind-rushing)';
			case 'pass':
				return 'var(--kind-passing)';
			case 'sack':
			case 'interception':
				return 'var(--flag)';
			case 'penalty':
				return 'var(--penalty)';
			case 'fumble':
				return path.failed ? 'var(--flag)' : 'var(--kind-fumbles)';
			case 'punt':
			case 'kickoff':
			case 'fieldGoal':
				return 'var(--kind-kicking)';
			default:
				return 'var(--muted-foreground)';
		}
	}

	const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

	/** What a play came to, by where it ended: "+8", "Inc", "Punt 35". */
	export function gainOf({ kind, from, to, landed, failed }: PlayPath) {
		switch (kind) {
			case 'incomplete':
				return 'Inc';
			case 'interception':
				return 'Int';
			case 'punt':
				return landed == null ? 'Punt' : `Punt ${Math.abs(landed - from)}`;
			case 'kickoff':
				return 'Kickoff';
			case 'fieldGoal':
				return failed ? 'No good' : 'Good';
			case 'fumble':
				return failed ? 'Fumble' : signed(to - from);
			case 'other':
				return null;
			default:
				return signed(to - from);
		}
	}
</script>

<script lang="ts">
	import { fade } from 'svelte/transition';
	import { duration } from '#lib/motion.js';
	import { cn } from '#lib/utils.js';
	import { at, bounds, LENGTH, MARGIN, paint, WIDTH, yards } from '#lib/components/game/field.js';

	let {
		drive,
		defense,
		home,
		active = $bindable(null)
	}: {
		drive: Drive & { team: Team };
		defense: Team;
		/** Whose logo is at midfield. */
		home: Team;
		/** The play being pointed at, here or in the list under the chart. */
		active?: string | null;
	} = $props();

	const uid = $props.id();

	// The field, painted once for this pairing of teams and laid under the plays when it's ready.
	const painting = $derived(paint(drive.team, defense, home));

	type Spot = { x: number; y: number; k: number };
	const pt = (p: Spot) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;

	type Shape =
		| {
				type: 'path';
				d: string;
				color: string;
				width: number;
				dash?: string;
				opacity?: number;
				arrow?: boolean;
		  }
		| { type: 'dot'; x: number; y: number; r: number; color: string }
		| { type: 'miss'; x: number; y: number; r: number; color: string }
		| { type: 'flag'; x: number; y: number; k: number }
		| { type: 'posts'; d: string; width: number }
		| { type: 'glow'; x: number; y: number; r: number };

	/** The arrowheads, one per colour: a marker can't take the colour of the line it ends. */
	const ARROWS = {
		run: 'var(--kind-rushing)',
		pass: 'var(--kind-passing)',
		flag: 'var(--flag)',
		penalty: 'var(--penalty)',
		fumble: 'var(--kind-fumbles)',
		kick: 'var(--kind-kicking)',
		muted: 'var(--muted-foreground)'
	};
	const arrowFor = (color: string) =>
		`url(#${uid}-${Object.entries(ARROWS).find(([, c]) => c === color)?.[0] ?? 'muted'})`;

	/** How far a pass bends for how far it went: from up here a ball in the air is a shallow curve. */
	const lob = (yards: number) => Math.min(2 + Math.abs(yards) * 0.42, 0.5 + Math.abs(yards) * 0.6);

	const plays = $derived(charted(drive));
	// Another open drive's play being pointed at leaves this one alone.
	const mine = $derived(plays.some((play) => play.id === active));
	/** Each play's own line across the field, the first at the far side and the last nearest. */
	const lane = (i: number) =>
		plays.length < 2 ? WIDTH / 2 : 5.5 + (i * (WIDTH - 11)) / (plays.length - 1);

	function shapes(play: Charted, lane: number): Shape[] {
		const { kind, failed } = play.path;
		const x0 = play.path.from + 10;
		const x1 = play.path.to + 10;
		const landed = play.path.landed == null ? null : play.path.landed + 10;
		const color = colorOf(play.path);
		const on = (x: number, y = lane) => at(x, y);
		const start = on(x0);
		const end = on(x1);
		const w = (n: number) => yards(n, start.k);
		const out: Shape[] = [];
		// The ball in the air, from overhead: a shallow bend toward the far side that stays inside its own lane.
		const ball = (to: number, bend: number, dash?: string, c = color) => {
			const points: string[] = [];
			for (let i = 0; i <= 24; i++) {
				const t = i / 24;
				points.push(pt(on(x0 + (to - x0) * t, lane - Math.min(1.3, bend * 0.2) * 4 * t * (1 - t))));
			}
			out.push({ type: 'path', d: `M${points.join(' L')}`, color: c, width: w(0.34), dash });
			return on(to);
		};
		const carry = (from: Spot, opacity = 1, dash?: string) => {
			if (Math.abs(from.x - end.x) < 1) return;
			out.push({
				type: 'path',
				d: `M${pt(from)} L${pt(end)}`,
				color,
				width: w(0.42),
				opacity,
				dash,
				arrow: true
			});
		};
		const dashes = (...n: number[]) => n.map((d) => w(d).toFixed(1)).join(' ');

		switch (kind) {
			case 'pass': {
				// No catch point from ESPN: one bend from the line of scrimmage to where the play ended.
				const caught = ball(landed ?? x1, lob((landed ?? x1) - x0));
				out.push({ type: 'dot', ...caught, r: w(0.55), color });
				carry(caught, 0.85);
				break;
			}
			case 'incomplete': {
				const to = landed ?? x0 + 7;
				const fell = ball(to, lob(to - x0), dashes(0.9, 0.7), 'var(--muted-foreground)');
				out.push({ type: 'miss', ...fell, r: w(0.75), color: 'var(--foreground)' });
				break;
			}
			case 'interception': {
				const to = landed ?? x0 + 7;
				const picked = ball(to, lob(to - x0));
				out.push({ type: 'miss', ...picked, r: w(0.75), color });
				carry(picked, 0.6, dashes(0.6, 0.45));
				break;
			}
			case 'punt':
			case 'kickoff': {
				const to = landed ?? x1;
				const down = ball(to, Math.min(16, Math.abs(to - x0) * 0.3), dashes(0.2, 0.7));
				out.push({ type: 'dot', ...down, r: w(0.5), color });
				carry(down, 0.75);
				break;
			}
			case 'fieldGoal': {
				const posts = ball(LENGTH, 12, dashes(0.2, 0.7));
				// The crossbar, 18 ft 6 in wide, over the end line.
				out.push({
					type: 'posts',
					d: `M${pt(on(LENGTH, lane - 3.08))} L${pt(on(LENGTH, lane + 3.08))}`,
					width: w(0.3)
				});
				if (failed) out.push({ type: 'miss', ...posts, r: w(0.9), color: 'var(--flag)' });
				break;
			}
			case 'penalty':
				carry(start, 1, dashes(0.7, 0.6));
				out.push({ type: 'flag', ...start });
				break;
			case 'fumble':
				carry(start);
				out.push({ type: 'dot', ...end, r: w(0.6), color });
				break;
			default:
				if (Math.abs(start.x - end.x) < 1) out.push({ type: 'dot', ...end, r: w(0.45), color });
				else carry(start);
		}
		if (play.scoring && kind !== 'fieldGoal') out.push({ type: 'glow', ...end, r: w(4) });
		return out;
	}

	const drawn = $derived(
		plays.map((play, i) => {
			const y = lane(i);
			const x0 = play.path.from + 10;
			const kick = play.path.kind === 'fieldGoal';
			const gain = gainOf(play.path);
			const last = kick
				? LENGTH
				: play.path.kind === 'incomplete'
					? (play.path.landed ?? play.path.from + 7) + 10
					: play.path.to + 10;
			const ends = [
				x0,
				last,
				play.path.to + 10,
				...(play.path.landed == null ? [] : [play.path.landed + 10])
			];
			// Where the label goes: past the end of the play, on the side it went. Near the far end line (or, going
			// back, the near one) it would hang off the chart, so it turns inside: next to the end where there's room
			// for it before the down chip, or else past the chip. A field goal's is by the posts, inside them.
			const went = last >= x0 ? 1 : -1;
			const turned = kick || (went > 0 ? last > 95 : last < 25);
			const beside = turned && Math.abs(last - x0) < roomFor(gain, at(x0, y).k);
			return {
				play,
				n: tagOf(play),
				gain,
				start: at(x0, y),
				label: at(beside ? x0 : last, y),
				ahead: turned ? went < 0 : went > 0,
				beside,
				shapes: shapes(play, y),
				// The whole lane, for pointing at.
				hit: `M${pt(at(Math.min(...ends) - 2, y))} L${pt(at(Math.max(...ends) + 1, y))}`,
				hitWidth: yards(3, at(x0, y).k),
				// Where the next play picks up: the ball doesn't always stay where this one left it.
				next:
					i < plays.length - 1
						? `M${pt(at(play.path.to + 10, y))} L${pt(at(plays[i + 1].path.from + 10, lane(i + 1)))}`
						: null
			};
		})
	);

	const VIEW = {
		x: bounds.left,
		y: bounds.top,
		w: bounds.right - bounds.left,
		h: bounds.bottom - bounds.top
	};
	/** A spot on screen as a share of the chart, for the labels laid over it. */
	const left = (p: Spot) => `${(((p.x - VIEW.x) / VIEW.w) * 100).toFixed(2)}%`;
	const top = (p: Spot) => `${(((p.y - VIEW.y) / VIEW.h) * 100).toFixed(2)}%`;
	// The field's outline, for before its paint arrives.
	const apron = [
		at(-MARGIN, -MARGIN),
		at(LENGTH + MARGIN, -MARGIN),
		at(LENGTH + MARGIN, WIDTH + MARGIN),
		at(-MARGIN, WIDTH + MARGIN)
	];
	const dimmed = (play: Charted) => mine && active !== play.id;
	// What last pressed on the chart: a mouse points by hovering, anything else by tapping.
	let pointer = 'mouse';
	// How wide the chart is drawn, for how much lane a label needs; a phone's until it's measured.
	let width = $state(320);
	/** The yards of lane a label needs beside it, where a lane has shrunk by `k`: its width, its gap, the chip's. */
	const roomFor = (gain: string | null, k: number) =>
		gain ? (gain.length * 7 + 24) / ((width / VIEW.w) * yards(1, k)) : 0;
	// Past a dozen plays the lanes are too close for every gain to fit beside its neighbours.
	const crowded = $derived(plays.length > 12);
</script>

<!-- The drive across the whole field, one line per play. The list under it says the same in words. -->
<div class="relative select-none" bind:clientWidth={width}>
	<svg
		viewBox="{VIEW.x} {VIEW.y} {VIEW.w} {VIEW.h}"
		class="block h-auto w-full"
		role="img"
		aria-label="{drive.team.name}: {drive.result ?? 'drive'}, {drive.summary}"
	>
		<defs>
			{#each Object.entries(ARROWS) as [key, color] (key)}
				<marker
					id="{uid}-{key}"
					viewBox="0 0 10 10"
					refX="6"
					refY="5"
					markerWidth="2.8"
					markerHeight="2.8"
					orient="auto-start-reverse"
				>
					<path d="M0,0 L10,5 L0,10 z" style:fill={color} />
				</marker>
			{/each}
			<radialGradient id="{uid}-glow">
				<stop offset="0" stop-color="var(--pylon)" stop-opacity="0.55" />
				<stop offset="1" stop-color="var(--pylon)" stop-opacity="0" />
			</radialGradient>
		</defs>

		<path d="M{apron.map(pt).join(' L')} Z" fill="#132019" />
		{#await painting then field}
			{#if field}
				<image
					href={field}
					x={VIEW.x}
					y={VIEW.y}
					width={VIEW.w}
					height={VIEW.h}
					preserveAspectRatio="none"
					in:fade={{ duration: duration(300) }}
				/>
			{/if}
		{/await}

		{#each drawn as { next }, i (i)}
			{#if next}
				<path
					d={next}
					class="stroke-foreground/30"
					stroke-width="1"
					stroke-dasharray="2 3"
					fill="none"
				/>
			{/if}
		{/each}

		{#each drawn as { play, shapes: list, hit, hitWidth } (play.id)}
			<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
			<g
				class="transition-opacity duration-150"
				opacity={dimmed(play) ? 0.16 : 1}
				onpointerenter={(event) => {
					if (event.pointerType === 'mouse') active = play.id;
				}}
				onpointerleave={(event) => {
					if (event.pointerType === 'mouse') active = null;
				}}
				onpointerdown={(event) => (pointer = event.pointerType)}
				onclick={() => {
					// A tap has no hover to leave: it picks a play until the next tap, which on it puts it down. On the
					// tap's click, not its touch, so a scroll that starts on a play doesn't pick it.
					if (pointer !== 'mouse') active = active === play.id ? null : play.id;
				}}
			>
				{#each list as s, j (j)}
					{#if s.type === 'path'}
						<path
							d={s.d}
							fill="none"
							style:stroke={s.color}
							stroke-width={s.width}
							stroke-opacity={s.opacity ?? 1}
							stroke-dasharray={s.dash}
							stroke-linecap="round"
							marker-end={s.arrow ? arrowFor(s.color) : undefined}
						/>
					{:else if s.type === 'dot'}
						<circle cx={s.x} cy={s.y} r={s.r} style:fill={s.color} />
					{:else if s.type === 'miss'}
						<path
							d="M{s.x - s.r},{s.y - s.r * 0.6} L{s.x + s.r},{s.y + s.r * 0.6} M{s.x + s.r},{s.y -
								s.r * 0.6} L{s.x - s.r},{s.y + s.r * 0.6}"
							style:stroke={s.color}
							stroke-width={s.r * 0.35}
							stroke-linecap="round"
						/>
					{:else if s.type === 'flag'}
						<path
							d="M{s.x},{s.y - 2 * s.k} l{11 * s.k},{-9 * s.k} l{-2 * s.k},{13 * s.k} z"
							style:fill="var(--penalty)"
						/>
					{:else if s.type === 'posts'}
						<path
							d={s.d}
							style:stroke="var(--penalty)"
							stroke-width={s.width}
							stroke-linecap="round"
						/>
					{:else if s.type === 'glow'}
						<circle cx={s.x} cy={s.y} r={s.r} fill="url(#{uid}-glow)" />
					{/if}
				{/each}
				<path
					d={hit}
					stroke="transparent"
					stroke-width={hitWidth}
					fill="none"
					class="cursor-pointer"
				/>
			</g>
		{/each}
	</svg>

	<!-- Each play's down where it started and what it came to where it ended, kept the same size at any width.
	     A phone, or a long drive, has room for the gain of only the play being pointed at. -->
	<div aria-hidden="true" class="pointer-events-none absolute inset-0">
		{#each drawn as { play, n, gain, start, label, ahead, beside } (play.id)}
			{@const off = dimmed(play)}
			{@const color = colorOf(play.path)}
			<span
				class={cn(
					'absolute grid -translate-1/2 place-items-center rounded-full font-mono font-semibold text-background ring-background transition-opacity duration-150',
					n
						? 'size-[11px] text-[7px] ring-1 sm:size-4 sm:text-[9.5px] sm:ring-2'
						: 'size-1.5 ring-1 sm:size-2'
				)}
				style:left={left(start)}
				style:top={top(start)}
				style:background={color}
				style:opacity={off ? 0.16 : 1}>{n}</span
			>
			{#if gain}
				<span
					class={cn(
						'absolute -translate-y-1/2 rounded-[5px] bg-background/80 px-1 py-0.5 font-mono text-[9.5px] leading-none font-semibold whitespace-nowrap text-foreground backdrop-blur-sm transition-opacity duration-150 sm:text-[11px]',
						ahead
							? beside
								? 'ml-3'
								: 'ml-2'
							: beside
								? '-ml-3 -translate-x-full'
								: '-ml-2 -translate-x-full',
						active !== play.id && (crowded ? 'opacity-0!' : 'max-sm:opacity-0!')
					)}
					style:left={left(label)}
					style:top={top(label)}
					style:opacity={off ? 0.16 : 1}>{gain}</span
				>
			{/if}
		{/each}
	</div>
</div>
