<script lang="ts" module>
	type Point = [x: number, y: number];
	type Limb = { elbow: Point; hand: Point } | { knee: Point; foot: Point };
	/** A player caught mid-play, facing right, on a 100 × 100 field with the ground at 92. */
	type Pose = {
		head: Point;
		neck: Point;
		hip: Point;
		arms: { near: { elbow: Point; hand: Point }; far: { elbow: Point; hand: Point } };
		legs: { near: { knee: Point; foot: Point }; far: { knee: Point; foot: Point } };
		ball?: { at: Point; turn: number };
	};

	const POSES = {
		// The ball cocked behind the helmet, the other arm out at the target, stepping into it.
		throw: {
			head: [52, 17],
			neck: [50, 26],
			hip: [46, 52],
			arms: {
				near: { elbow: [37, 25], hand: [33, 13] },
				far: { elbow: [60, 31], hand: [70, 28] }
			},
			legs: {
				near: { knee: [39, 68], foot: [30, 88] },
				far: { knee: [58, 67], foot: [64, 88] }
			},
			ball: { at: [32, 9], turn: -35 }
		},
		// Leaning into it, the ball tucked high and tight.
		run: {
			head: [61, 18],
			neck: [57, 27],
			hip: [45, 50],
			arms: {
				near: { elbow: [50, 41], hand: [61, 37] },
				far: { elbow: [66, 33], hand: [72, 23] }
			},
			legs: {
				near: { knee: [61, 59], foot: [57, 77] },
				far: { knee: [40, 68], foot: [27, 84] }
			},
			ball: { at: [59, 35], turn: -25 }
		},
		// Up off the ground, both hands on the ball.
		catch: {
			head: [50, 24],
			neck: [49, 33],
			hip: [46, 57],
			arms: {
				near: { elbow: [57, 19], hand: [62, 9] },
				far: { elbow: [50, 17], hand: [55, 7] }
			},
			legs: {
				near: { knee: [57, 69], foot: [50, 83] },
				far: { knee: [41, 74], foot: [39, 90] }
			},
			ball: { at: [60, 5], turn: 15 }
		},
		// Low and driving, arms out to wrap up.
		tackle: {
			head: [67, 37],
			neck: [61, 41],
			hip: [42, 52],
			arms: {
				near: { elbow: [70, 50], hand: [80, 45] },
				far: { elbow: [72, 38], hand: [82, 35] }
			},
			legs: {
				near: { knee: [58, 68], foot: [61, 88] },
				far: { knee: [33, 68], foot: [20, 84] }
			}
		},
		// Through the ball, the kicking leg finishing high and the ball away.
		kick: {
			head: [44, 19],
			neck: [44, 28],
			hip: [44, 53],
			arms: {
				near: { elbow: [34, 36], hand: [25, 40] },
				far: { elbow: [54, 33], hand: [61, 40] }
			},
			legs: {
				near: { knee: [58, 43], foot: [72, 33] },
				far: { knee: [44, 71], foot: [43, 89] }
			},
			ball: { at: [84, 18], turn: -40 }
		},
		// The leg straight up into the drop.
		punt: {
			head: [42, 19],
			neck: [43, 28],
			hip: [45, 53],
			arms: {
				near: { elbow: [53, 37], hand: [62, 42] },
				far: { elbow: [36, 31], hand: [30, 23] }
			},
			legs: {
				near: { knee: [59, 41], foot: [70, 25] },
				far: { knee: [45, 71], foot: [44, 89] }
			},
			ball: { at: [73, 17], turn: -70 }
		},
		// Ball held high in the end zone.
		celebrate: {
			head: [50, 19],
			neck: [50, 28],
			hip: [50, 53],
			arms: {
				near: { elbow: [59, 18], hand: [63, 8] },
				far: { elbow: [41, 18], hand: [37, 9] }
			},
			legs: {
				near: { knee: [57, 70], foot: [61, 89] },
				far: { knee: [43, 70], foot: [39, 89] }
			},
			ball: { at: [64, 5], turn: 20 }
		},
		// Running, with the ball knocked loose.
		fumble: {
			head: [61, 18],
			neck: [57, 27],
			hip: [45, 50],
			arms: {
				near: { elbow: [58, 41], hand: [68, 38] },
				far: { elbow: [66, 33], hand: [72, 23] }
			},
			legs: {
				near: { knee: [61, 59], foot: [57, 77] },
				far: { knee: [40, 68], foot: [27, 84] }
			},
			ball: { at: [80, 26], turn: 55 }
		}
	} satisfies Record<string, Pose>;

	export type Activity = keyof typeof POSES;

	/** What a player in each category of the box score is doing. */
	const ACTIVITIES: Record<string, Activity> = {
		passing: 'throw',
		rushing: 'run',
		receiving: 'catch',
		defensive: 'tackle',
		interceptions: 'catch',
		fumbles: 'fumble',
		kickReturns: 'run',
		puntReturns: 'run',
		kicking: 'kick',
		punting: 'punt',
		touchdowns: 'celebrate'
	};

	export const activityOf = (category: string): Activity => ACTIVITIES[category] ?? 'run';

	export type { Limb };
</script>

<script lang="ts">
	import type { Team } from '#lib/types.js';

	let {
		activity,
		uniform,
		class: className
	}: { activity: Activity; uniform: Team['uniform']; class?: string } = $props();

	const pose: Pose = $derived(POSES[activity]);

	// A bit down the torso from the neck, where the arms hang from.
	const shoulder = $derived<Point>([
		pose.neck[0] + (pose.hip[0] - pose.neck[0]) * 0.12,
		pose.neck[1] + (pose.hip[1] - pose.neck[1]) * 0.12
	]);
	// Which way the body leans, for the shoulder pads and the helmet's facemask.
	const lean = $derived(
		(Math.atan2(pose.hip[1] - pose.neck[1], pose.hip[0] - pose.neck[0]) * 180) / Math.PI - 90
	);
	const waist = $derived<Point>([
		pose.hip[0] + (pose.neck[0] - pose.hip[0]) * 0.22,
		pose.hip[1] + (pose.neck[1] - pose.hip[1]) * 0.22
	]);
	const line = (a: Point, b: Point) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;

	// The figure stands in a thin light line, so a black jersey still shows on a dark page, and each part has a
	// dark one, so a limb stands off the body behind it.
	const RIM = '#e9ece7';
	const GAP = '#101413';
	const SLEEVE = '#26292a';
	const MASK = '#c9cdc9';
	const BALL = '#8b4a22';
	const LACES = '#f4efe6';

	/** How a part is drawn: the width it's swollen by, and one colour for all of it, or its own. */
	type Paint = { edge: number; ink?: string };
	const RIM_PAINT: Paint = { edge: 5, ink: RIM };
	const GAP_PAINT: Paint = { edge: 2.2, ink: GAP };
	const OWN: Paint = { edge: 0 };
</script>

{#snippet arm(limb: { elbow: Point; hand: Point }, { edge, ink }: Paint)}
	<path d={line(shoulder, limb.elbow)} stroke={ink ?? uniform.main} stroke-width={8 + edge} />
	<path d={line(limb.elbow, limb.hand)} stroke={ink ?? SLEEVE} stroke-width={6.5 + edge} />
	<circle cx={limb.hand[0]} cy={limb.hand[1]} r={3.6 + edge / 2} fill={ink ?? SLEEVE} />
{/snippet}

{#snippet leg(limb: { knee: Point; foot: Point }, { edge, ink }: Paint)}
	<path d={line(pose.hip, limb.knee)} stroke={ink ?? uniform.trim} stroke-width={11 + edge} />
	<path d={line(limb.knee, limb.foot)} stroke={ink ?? uniform.main} stroke-width={7.5 + edge} />
	<path
		d={line(limb.foot, [limb.foot[0] + 4.5, limb.foot[1] + 0.5])}
		stroke={ink ?? SLEEVE}
		stroke-width={6 + edge}
	/>
{/snippet}

{#snippet body({ edge, ink }: Paint)}
	<path d={line(pose.neck, pose.hip)} stroke={ink ?? uniform.main} stroke-width={18 + edge} />
	<path d={line(waist, pose.hip)} stroke={ink ?? uniform.trim} stroke-width={16 + edge} />
	<ellipse
		cx={shoulder[0]}
		cy={shoulder[1]}
		rx={12 + edge / 2}
		ry={7 + edge / 2}
		transform="rotate({lean} {shoulder[0]} {shoulder[1]})"
		fill={ink ?? uniform.main}
	/>
{/snippet}

{#snippet helmet({ edge, ink }: Paint)}
	{@const [x, y] = pose.head}
	<g transform="rotate({lean} {x} {y})">
		{#if ink}
			<circle cx={x} cy={y} r={8.5 + edge / 2} fill={ink} />
			<path d="M{x + 6} {y - 1}h5v7h-7" stroke={ink} stroke-width={1.4 + edge} />
		{:else}
			<circle cx={x} cy={y} r="8.5" fill={uniform.main} />
			<!-- The stripe over the crown, and the facemask on the side it faces. -->
			<path
				d="M{x - 1} {y - 8.4}A8.5 8.5 0 0 1 {x + 7.4} {y - 4}"
				stroke={uniform.trim}
				stroke-width="2"
			/>
			<path d="M{x + 6} {y - 1}h5v7h-7M{x + 7} {y + 2.5}h4" stroke={MASK} stroke-width="1.4" />
			<circle cx={x - 1.5} cy={y + 1} r="1.4" fill={SLEEVE} />
		{/if}
	</g>
{/snippet}

{#snippet ball({ edge, ink }: Paint)}
	{#if pose.ball}
		{@const [x, y] = pose.ball.at}
		<g transform="rotate({pose.ball.turn} {x} {y})">
			<ellipse cx={x} cy={y} rx={6 + edge / 2} ry={3.7 + edge / 2} fill={ink ?? BALL} />
			{#if !ink}
				<path d="M{x - 2.4} {y}h4.8" stroke={LACES} stroke-width="0.8" />
				<path
					d="M{x - 1.2} {y - 0.9}v1.8M{x} {y - 0.9}v1.8M{x + 1.2} {y - 0.9}v1.8"
					stroke={LACES}
					stroke-width="0.5"
				/>
			{/if}
		</g>
	{/if}
{/snippet}

<!-- Back to front: the far arm and leg in shadow, the body, the near ones, then the helmet over an arm raised past it. The whole figure goes down first in
     its rim, then each part over it in its gap and its own colours. -->
{#snippet figure(paints: Paint[])}
	{#each paints as paint, i (i)}
		<g style:filter={paint.ink ? undefined : 'brightness(0.6)'}>
			{@render arm(pose.arms.far, paint)}
		</g>
	{/each}
	{#each paints as paint, i (i)}
		<g style:filter={paint.ink ? undefined : 'brightness(0.6)'}>
			{@render leg(pose.legs.far, paint)}
		</g>
	{/each}
	{#each paints as paint, i (i)}{@render body(paint)}{/each}
	{#each paints as paint, i (i)}{@render leg(pose.legs.near, paint)}{/each}
	{#each paints as paint, i (i)}{@render arm(pose.arms.near, paint)}{/each}
	{#each paints as paint, i (i)}{@render helmet(paint)}{/each}
	{#each paints as paint, i (i)}{@render ball(paint)}{/each}
{/snippet}

<svg
	viewBox="-4 -6 108 108"
	aria-hidden="true"
	class={className}
	fill="none"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	{@render figure([RIM_PAINT])}
	{@render figure([GAP_PAINT, OWN])}
</svg>
