<script lang="ts" module>
	type Point = [x: number, y: number];
	/** A player caught mid-play, facing right, on a 100 × 100 field with the ground at about 91. */
	type Pose = {
		head: Point;
		neck: Point;
		hip: Point;
		arms: { near: { elbow: Point; hand: Point }; far: { elbow: Point; hand: Point } };
		legs: { near: { knee: Point; foot: Point }; far: { knee: Point; foot: Point } };
		ball?: { at: Point; turn: number };
		/** How far the helmet tips back from the body's lean, to look up at the ball. */
		look?: number;
		/** The near hand waving: an arc either side of it. */
		wave?: boolean;
	};
	/**
	 * A banner's picture: the team's player, and what tells the play apart. An opponent in grey (`at` and `scale`
	 * place him, `mirror` turns him to face left), the goal posts, an end zone pylon, lines for a ball in flight.
	 */
	type Scene = {
		pose: Pose;
		opponent?: { pose: Pose; at: Point; scale: number; mirror?: boolean };
		goal?: boolean;
		pylon?: Point;
		/** A kicking tee on the ground. */
		tee?: Point;
		trails?: [Point, Point][];
	};

	// The ball carrier in stride, the ball tucked high and tight, the far arm out in a stiff arm.
	const RUN: Pose = {
		head: [61, 18],
		neck: [57, 27],
		hip: [45, 50],
		arms: {
			near: { elbow: [52, 45], hand: [63, 41] },
			far: { elbow: [70, 28], hand: [82, 26] }
		},
		legs: {
			near: { knee: [61, 59], foot: [57, 77] },
			far: { knee: [40, 68], foot: [27, 84] }
		},
		// Along the forearm, its top showing over it: the hand on the front point, the back one in the elbow.
		ball: { at: [61, 38], turn: -20 }
	};

	// Up off the ground for the ball, both hands on it.
	const LEAP: Pose = {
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
	};

	// A ball carrier knocked back on his heels, the ball out in his free arm where the tackler can't cover it.
	const CARRIER: Pose = {
		head: [50, 18],
		neck: [49, 27],
		hip: [46, 50],
		arms: {
			near: { elbow: [42, 36], hand: [35, 28] },
			far: { elbow: [58, 30], hand: [65, 23] }
		},
		legs: {
			near: { knee: [56, 65], foot: [56, 84] },
			far: { knee: [39, 67], foot: [29, 79] }
		},
		ball: { at: [34, 25], turn: 30 }
	};

	const SCENES = {
		// Just after the throw: the arm out toward the target, the forearm angled up from the elbow, leaning onto the
		// front foot, the ball away.
		passing: {
			pose: {
				head: [57, 18],
				neck: [53, 27],
				hip: [45, 52],
				arms: {
					near: { elbow: [67, 39], hand: [78, 33] },
					far: { elbow: [40, 39], hand: [35, 50] }
				},
				legs: {
					near: { knee: [39, 70], foot: [29, 86] },
					far: { knee: [58, 68], foot: [63, 89] }
				},
				ball: { at: [90, 12], turn: -20 }
			},
			trails: [
				[
					[70, 24],
					[76, 18]
				],
				[
					[68, 31],
					[79, 25]
				]
			]
		},
		// In full stride, with speed lines behind him.
		rushing: {
			pose: {
				...RUN,
				legs: {
					near: { knee: [64, 56], foot: [66, 74] },
					far: { knee: [36, 70], foot: [20, 86] }
				}
			},
			trails: [
				[
					[12, 34],
					[24, 34]
				],
				[
					[8, 44],
					[22, 44]
				],
				[
					[12, 54],
					[24, 54]
				]
			]
		},
		// In the air, the back leg tucked up, reaching out ahead for the ball with a glove either side of it.
		receiving: {
			pose: {
				head: [54, 22],
				neck: [51, 31],
				hip: [44, 51],
				arms: {
					near: { elbow: [64, 27], hand: [75, 13] },
					far: { elbow: [58, 19], hand: [65, 5] }
				},
				legs: {
					near: { knee: [58, 61], foot: [54, 75] },
					far: { knee: [34, 62], foot: [24, 57] }
				},
				// Between the gloves, one on each end.
				ball: { at: [70, 9], turn: 35 }
			},
			trails: [
				[
					[82, 3],
					[92, 1]
				],
				[
					[84, 11],
					[94, 10]
				]
			]
		},
		// Low and driving through a ball carrier coming the other way, an arm around his waist.
		defensive: {
			pose: {
				head: [60, 40],
				neck: [54, 44],
				hip: [36, 54],
				arms: {
					near: { elbow: [68, 57], hand: [80, 58] },
					far: { elbow: [66, 42], hand: [76, 40] }
				},
				legs: {
					near: { knee: [50, 70], foot: [54, 89] },
					far: { knee: [27, 70], foot: [14, 86] }
				}
			},
			opponent: { pose: CARRIER, at: [120, 18], scale: 0.8, mirror: true }
		},
		// Laid out to take the ball off the receiver's fingertips.
		interceptions: {
			pose: {
				head: [62, 33],
				neck: [55, 36],
				hip: [34, 45],
				arms: {
					near: { elbow: [66, 30], hand: [73, 23] },
					far: { elbow: [64, 27], hand: [70, 19] }
				},
				legs: {
					near: { knee: [21, 46], foot: [8, 42] },
					far: { knee: [21, 52], foot: [9, 57] }
				},
				ball: { at: [75, 18], turn: -20 },
				look: 35
			},
			opponent: { pose: { ...LEAP, ball: undefined }, at: [127, 27], scale: 0.7, mirror: true }
		},
		// Off balance, one arm flung back, the ball bouncing away out of reach.
		fumbles: {
			pose: {
				head: [66, 38],
				neck: [59, 41],
				hip: [42, 50],
				arms: {
					near: { elbow: [52, 30], hand: [45, 20] },
					far: { elbow: [67, 49], hand: [76, 51] }
				},
				legs: {
					near: { knee: [56, 66], foot: [60, 87] },
					far: { knee: [30, 60], foot: [17, 63] }
				},
				ball: { at: [94, 60], turn: 50 }
			},
			trails: [
				[
					[82, 91],
					[88, 91]
				],
				[
					[87, 85],
					[89, 78]
				],
				[
					[91, 72],
					[93, 67]
				]
			]
		},
		// The kickoff off its tee, high over his head and down to his open hands, his eyes on it.
		kickReturns: {
			pose: {
				head: [54, 22],
				neck: [53, 31],
				hip: [50, 55],
				arms: {
					near: { elbow: [58, 49], hand: [68, 49] },
					far: { elbow: [60, 40], hand: [69, 37] }
				},
				legs: {
					near: { knee: [60, 69], foot: [66, 87] },
					far: { knee: [42, 72], foot: [33, 89] }
				},
				ball: { at: [77, 42], turn: -10 },
				look: 20
			},
			tee: [8, 90],
			trails: [
				[
					[11, 80],
					[15, 68]
				],
				[
					[20, 52],
					[26, 36]
				],
				[
					[32, 20],
					[39, 7]
				],
				[
					[66, -2],
					[72, 9]
				],
				[
					[75, 19],
					[77, 29]
				]
			]
		},
		// One arm straight up and waving for the fair catch, knees bent, eyes up on the punt still high above.
		puntReturns: {
			pose: {
				head: [43, 22],
				neck: [45, 31],
				hip: [47, 57],
				arms: {
					near: { elbow: [60, 20], hand: [66, 8] },
					far: { elbow: [40, 45], hand: [32, 52] }
				},
				legs: {
					near: { knee: [57, 72], foot: [55, 90] },
					far: { knee: [44, 73], foot: [38, 90] }
				},
				ball: { at: [86, 4], turn: 35 },
				look: 25,
				wave: true
			},
			trails: [
				[
					[101, -5],
					[96, -1]
				]
			]
		},
		// Through the ball, which is on its way between the uprights.
		kicking: {
			pose: {
				head: [38, 21],
				neck: [38, 30],
				hip: [38, 55],
				arms: {
					near: { elbow: [28, 38], hand: [19, 42] },
					far: { elbow: [48, 35], hand: [55, 42] }
				},
				legs: {
					near: { knee: [52, 46], foot: [65, 37] },
					far: { knee: [38, 73], foot: [37, 90] }
				},
				ball: { at: [86, 20], turn: -40 }
			},
			goal: true
		},
		// Leaning back, the leg up and out in front of him, the ball spiralling away off the toe.
		punting: {
			pose: {
				head: [35, 23],
				neck: [38, 32],
				hip: [45, 56],
				arms: {
					near: { elbow: [31, 42], hand: [22, 47] },
					far: { elbow: [54, 44], hand: [62, 49] }
				},
				legs: {
					near: { knee: [55, 40], foot: [65, 23] },
					far: { knee: [45, 74], foot: [43, 90] }
				},
				ball: { at: [73, 9], turn: -70 }
			},
			trails: [
				[
					[64, 12],
					[66, 17]
				],
				[
					[80, 4],
					[79, 11]
				]
			]
		},
		// Diving for the pylon, laid out flat just off the ground, the ball reached out to it to break the plane.
		touchdowns: {
			pose: {
				head: [66, 45],
				neck: [59, 49],
				hip: [36, 53],
				arms: {
					near: { elbow: [72, 55], hand: [84, 58] },
					far: { elbow: [52, 59], hand: [48, 69] }
				},
				legs: {
					near: { knee: [19, 54], foot: [17, 38] },
					far: { knee: [20, 60], foot: [10, 49] }
				},
				ball: { at: [87, 61], turn: 10 },
				look: 40
			},
			pylon: [90, 62]
		}
	} satisfies Record<string, Scene>;

	export type Activity = keyof typeof SCENES;

	export const activityOf = (category: string): Activity =>
		Object.hasOwn(SCENES, category) ? (category as Activity) : 'rushing';
</script>

<script lang="ts">
	import type { Team } from '#lib/types.js';

	let {
		activity,
		uniform,
		class: className
	}: { activity: Activity; uniform: Team['uniform']; class?: string } = $props();

	const scene: Scene = $derived(SCENES[activity]);

	// Every pose is redrawn to one body, so a thigh or a forearm is the same length in every picture: the pose only
	// says which way each part points. A planted foot stays on the ground, and a ball in a hand moves with it.
	const SIZE = { neck: 9.5, torso: 24, thigh: 19, shin: 18, upper: 14, fore: 13, foot: 8 };

	const plus = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
	const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
	const times = (a: Point, k: number): Point => [a[0] * k, a[1] * k];
	const unit = (a: Point): Point => times(a, 1 / (Math.hypot(a[0], a[1]) || 1));
	/** `length` along the way from `a` to `b`, starting at `from`. */
	const along = (from: Point, a: Point, b: Point, length: number) =>
		plus(from, times(unit(minus(b, a)), length));
	const degrees = (a: Point) => (Math.atan2(a[1], a[0]) * 180) / Math.PI;

	function build(pose: Pose) {
		const neck = along(pose.hip, pose.hip, pose.neck, SIZE.torso);
		const spine = unit(minus(pose.hip, neck));
		const head = along(neck, pose.neck, pose.head, SIZE.neck);
		const shoulder = plus(neck, times(spine, 3));
		// Seen a little from the front, not flat side on: the near shoulder sits a touch forward of the far one, so an
		// arm raised past the helmet clears the face.
		const forward: Point = [spine[1], -spine[0]];
		const shoulders = {
			near: plus(shoulder, times(forward, 3)),
			far: minus(shoulder, times(forward, 3))
		};
		// The hand goes where the pose put it, on the ball, say, and the elbow bends to get it there, on the side the
		// pose bent it. Out of reach, the arm goes straight at it.
		const arm = (limb: Pose['arms']['near'], from: Point) => {
			const [a, b] = [SIZE.upper, SIZE.fore];
			const toward = minus(limb.hand, from);
			const d = Math.min(Math.max(Math.hypot(...toward), Math.abs(a - b) + 0.01), a + b - 0.01);
			const turn = Math.acos((a * a + d * d - b * b) / (2 * a * d));
			const [x, y] = unit(toward);
			const elbows = [turn, -turn].map((t): Point =>
				plus(from, times([x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)], a))
			);
			const hint = plus(from, minus(limb.elbow, shoulder));
			const elbow = elbows.toSorted(
				(p, q) => Math.hypot(...minus(p, hint)) - Math.hypot(...minus(q, hint))
			)[0];
			return { from, elbow, hand: along(elbow, elbow, limb.hand, b) };
		};
		const leg = (limb: Pose['legs']['near']) => {
			const knee = along(pose.hip, pose.hip, limb.knee, SIZE.thigh);
			const foot = along(knee, limb.knee, limb.foot, SIZE.shin);
			// The foot is square to the shin, toes forward: a planted leg's foot lies flat, a tucked one's points down.
			const [x, y] = unit(minus(foot, knee));
			return { knee, foot, toe: plus(foot, times([y, -x], SIZE.foot)) };
		};
		const arms = {
			near: arm(pose.arms.near, shoulders.near),
			far: arm(pose.arms.far, shoulders.far)
		};
		const legs = { near: leg(pose.legs.near), far: leg(pose.legs.far) };
		// Down onto the ground (or up into the air) where the pose put its lowest foot.
		const lowest = (feet: Point[]) => Math.max(...feet.map(([, y]) => y));
		const drop: Point = [
			0,
			lowest([pose.legs.near.foot, pose.legs.far.foot]) - lowest([legs.near.foot, legs.far.foot])
		];
		const move = (p: Point) => plus(p, drop);
		// A ball in a hand, or between them, goes where the hand went; one in the air stays put.
		// Which hand has it decides what covers it: the near arm wraps over it, the body hides one in the far hand.
		let ball = pose.ball;
		let held: 'near' | 'far' | null = null;
		if (ball) {
			const hands = [
				['near', pose.arms.near.hand, arms.near.hand],
				['far', pose.arms.far.hand, arms.far.hand]
			] as const;
			const [side, was, now] = hands.toSorted(
				([, a], [, b]) => Math.hypot(...minus(ball!.at, a)) - Math.hypot(...minus(ball!.at, b))
			)[0];
			if (Math.hypot(...minus(ball.at, was)) < 10) {
				ball = { ...ball, at: move(plus(now, minus(ball.at, was))) };
				held = side;
			}
		}
		const side = (limb: { from: Point; elbow: Point; hand: Point }) => ({
			shoulder: move(limb.from),
			elbow: move(limb.elbow),
			hand: move(limb.hand)
		});
		const foot = (limb: { knee: Point; foot: Point; toe: Point }) => ({
			hip: move(pose.hip),
			knee: move(limb.knee),
			foot: move(limb.foot),
			toe: move(limb.toe)
		});
		return {
			head: move(head),
			neck: move(neck),
			shoulder: move(shoulder),
			waist: move(along(neck, neck, pose.hip, SIZE.torso * 0.72)),
			hip: move(pose.hip),
			arms: { near: side(arms.near), far: side(arms.far) },
			legs: { near: foot(legs.near), far: foot(legs.far) },
			ball,
			held,
			wave: pose.wave ?? false,
			lean: degrees(spine) - 90,
			look: pose.look ?? 0
		};
	}
	type Body = ReturnType<typeof build>;

	/** A limb or the torso: round at each end, `ra` thick at `a` narrowing (or widening) to `rb` at `b`. */
	function taper(a: Point, b: Point, ra: number, rb: number) {
		const [x, y] = unit(minus(b, a));
		const n: Point = [-y, x];
		const [p, q, r, t] = [
			plus(a, times(n, ra)),
			plus(b, times(n, rb)),
			minus(b, times(n, rb)),
			minus(a, times(n, ra))
		];
		return `M${p}L${q}A${rb} ${rb} 0 0 0 ${r}L${t}A${ra} ${ra} 0 0 0 ${p}Z`;
	}
	const line = (a: Point, b: Point) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;

	// A figure stands in a thin light line, so a black jersey still shows on a dark page, and each part has a dark
	// one, so a limb stands off the body behind it. On a dark uniform that line is lighter, or it would vanish.
	const RIM = '#e9ece7';
	const GAP = '#101413';
	const GAP_ON_DARK = '#5a615d';
	const SLEEVE = '#26292a';
	const CLEAT = '#c4c8c4';
	const MASK = '#c9cdc9';
	const BALL = '#8b4a22';
	const LACES = '#f4efe6';
	const GOLD = '#f2c230';
	const ORANGE = '#ff6a1a';
	/** The other team, in grey, so the eye goes to the one in colour. */
	const GREY: Team['uniform'] = { main: '#5d6360', trim: '#878d89' };

	function dark(hex: string) {
		const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
		return 0.2126 * r + 0.7152 * g + 0.0722 * b < 45;
	}

	/** How a part is drawn: the width it's swollen by, and one colour for all of it, or its own. */
	type Paint = { edge: number; ink?: string };
	const RIM_PAINT: Paint = { edge: 5, ink: RIM };
	const OWN: Paint = { edge: 0 };
	const gapFor = (kit: Team['uniform']): Paint => ({
		edge: 2.2,
		ink: dark(kit.main) ? GAP_ON_DARK : GAP
	});
</script>

{#snippet arm(limb: Body['arms']['near'], kit: Team['uniform'], { edge, ink }: Paint)}
	{@const e = edge / 2}
	<path d={taper(limb.shoulder, limb.elbow, 4.6 + e, 3.6 + e)} fill={ink ?? kit.main} />
	<path d={taper(limb.elbow, limb.hand, 3.4 + e, 2.7 + e)} fill={ink ?? SLEEVE} />
	<circle cx={limb.hand[0]} cy={limb.hand[1]} r={3.4 + e} fill={ink ?? SLEEVE} />
{/snippet}

{#snippet leg(limb: Body['legs']['near'], kit: Team['uniform'], { edge, ink }: Paint)}
	{@const e = edge / 2}
	<path d={taper(limb.hip, limb.knee, 6.4 + e, 4.6 + e)} fill={ink ?? kit.trim} />
	<path d={taper(limb.knee, limb.foot, 4.4 + e, 2.9 + e)} fill={ink ?? kit.main} />
	<path d={taper(limb.foot, limb.toe, 3.4 + e, 2.4 + e)} fill={ink ?? CLEAT} />
{/snippet}

{#snippet body(b: Body, kit: Team['uniform'], { edge, ink }: Paint)}
	{@const e = edge / 2}
	<path d={taper(b.neck, b.waist, 9 + e, 7.2 + e)} fill={ink ?? kit.main} />
	<path d={taper(b.waist, b.hip, 7.2 + e, 7 + e)} fill={ink ?? kit.trim} />
	<ellipse
		cx={b.shoulder[0]}
		cy={b.shoulder[1]}
		rx={11.5 + e}
		ry={6.5 + e}
		transform="rotate({b.lean} {b.shoulder[0]} {b.shoulder[1]})"
		fill={ink ?? kit.main}
	/>
{/snippet}

{#snippet helmet(b: Body, kit: Team['uniform'], { edge, ink }: Paint)}
	{@const [x, y] = b.head}
	<g transform="rotate({b.lean - b.look} {x} {y})">
		{#if ink}
			<circle cx={x} cy={y} r={8.5 + edge / 2} fill={ink} />
			<path d="M{x + 6} {y - 1}h5v7h-7" stroke={ink} stroke-width={1.4 + edge} />
		{:else}
			<circle cx={x} cy={y} r="8.5" fill={kit.main} />
			<!-- The stripe over the crown, and the facemask on the side it faces. -->
			<path
				d="M{x - 1} {y - 8.4}A8.5 8.5 0 0 1 {x + 7.4} {y - 4}"
				stroke={kit.trim}
				stroke-width="2"
			/>
			<path d="M{x + 6} {y - 1}h5v7h-7M{x + 7} {y + 2.5}h4" stroke={MASK} stroke-width="1.4" />
			<circle cx={x - 1.5} cy={y + 1} r="1.4" fill={SLEEVE} />
		{/if}
	</g>
{/snippet}

{#snippet ball(b: Body, { edge, ink }: Paint)}
	{#if b.ball}
		{@const [x, y] = b.ball.at}
		<g transform="rotate({b.ball.turn} {x} {y})">
			<ellipse cx={x} cy={y} rx={6 + edge / 2} ry={3.7 + edge / 2} fill={ink ?? BALL} />
			{#if !ink}
				<path d="M{x - 2.4} {y}h4.4" stroke={LACES} stroke-width="0.8" />
				<path
					d="M{x - 1.2} {y - 0.9}v1.8M{x} {y - 0.9}v1.8M{x + 1.2} {y - 0.9}v1.8"
					stroke={LACES}
					stroke-width="0.5"
				/>
			{/if}
		</g>
	{/if}
{/snippet}

<!-- Back to front: the far arm and leg in shadow, the body, the near leg, the helmet, then the near arm, which is
     the nearest thing to us even when it's raised past the helmet. The whole figure goes down first in its rim,
     then each part over it in its gap and its own colours. -->
{#snippet figure(pose: Pose, kit: Team['uniform'])}
	{@const b = build(pose)}
	{#each [[RIM_PAINT], [gapFor(kit), OWN]] as paints, layer (layer)}
		<!-- A ball in the far hand goes under that glove, and under the body. -->
		{#if b.held === 'far'}
			{#each paints as paint, i (i)}{@render ball(b, paint)}{/each}
		{/if}
		{#each paints as paint, i (i)}
			<g style:filter={paint.ink ? undefined : 'brightness(0.68)'}>
				{@render arm(b.arms.far, kit, paint)}
				{@render leg(b.legs.far, kit, paint)}
			</g>
		{/each}
		{#each paints as paint, i (i)}{@render body(b, kit, paint)}{/each}
		{#each paints as paint, i (i)}{@render leg(b.legs.near, kit, paint)}{/each}
		{#each paints as paint, i (i)}{@render helmet(b, kit, paint)}{/each}
		{#if b.held === 'near'}
			{#each paints as paint, i (i)}{@render ball(b, paint)}{/each}
		{/if}
		{#each paints as paint, i (i)}{@render arm(b.arms.near, kit, paint)}{/each}
		{#if !b.held}
			{#each paints as paint, i (i)}{@render ball(b, paint)}{/each}
		{/if}
	{/each}
	{#if b.wave}
		{@const [x, y] = b.arms.near.hand}
		<path
			d="M{x - 7} {y - 6}Q{x - 11} {y} {x - 7} {y + 6}M{x + 7} {y - 6}Q{x + 11} {y} {x + 7} {y + 6}"
			stroke={RIM}
			stroke-width="1.6"
		/>
	{/if}
{/snippet}

<svg
	viewBox="-4 -6 108 108"
	aria-hidden="true"
	class={className}
	fill="none"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	{#if scene.goal}
		<!-- The goal posts, behind everything: two uprights on a crossbar, on its post. -->
		{#each [{ ink: RIM, width: 5 }, { ink: GOLD, width: 2.6 }] as { ink, width } (ink)}
			<path d="M76 0V46H96V0M86 46V91" stroke={ink} stroke-width={width} />
		{/each}
	{/if}
	{#if scene.opponent}
		{@const { pose, at, scale, mirror } = scene.opponent}
		<g transform="translate({at[0]} {at[1]}) scale({mirror ? -scale : scale} {scale})">
			{@render figure(pose, GREY)}
		</g>
	{/if}
	{#if scene.pylon}
		{@const [x, y] = scene.pylon}
		<rect x={x - 2.5} y={y - 2.5} width="13" height={91 - y + 5} rx="2.5" fill={RIM} />
		<rect {x} {y} width="8" height={91 - y} rx="1" fill={ORANGE} />
	{/if}
	{#if scene.tee}
		{@const [x, y] = scene.tee}
		{#each [{ ink: RIM, grow: 2 }, { ink: ORANGE, grow: 0 }] as { ink, grow } (ink)}
			<path
				d="M{x - 6 - grow} {y + grow / 2}H{x + 6 + grow}L{x + 2.5 + grow / 2} {y - 8 - grow}H{x -
					2.5 -
					grow / 2}Z"
				fill={ink}
			/>
		{/each}
	{/if}
	{#each scene.trails ?? [] as [from, to], i (i)}
		<path d={line(from, to)} stroke={RIM} stroke-width="1.6" />
	{/each}
	{@render figure(scene.pose, uniform)}
</svg>
