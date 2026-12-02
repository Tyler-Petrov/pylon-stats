<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { resolve } from '$app/paths';
	import { getStandings } from '#lib/nfl.remote.js';
	import { signed } from '#lib/format.js';
	import { fadeIn } from '#lib/motion.js';
	import { cn } from '#lib/utils.js';
	import PageHeader from '#lib/components/page-header.svelte';
	import SeasonPicker from '#lib/components/season-picker.svelte';
	import { season } from '#lib/season.svelte.js';
	import TeamLogo from '#lib/components/team-logo.svelte';

	const conferences = $derived(await getStandings(season.picked));

	const fullNames: Record<string, string> = {
		AFC: 'American Football Conference',
		NFC: 'National Football Conference'
	};

	/* Every column shows at every width. Each conference's four tables scroll sideways together when they don't
	   fit, with the team column pinned to the left. Sizes go by the width the tables have to show in, not the
	   window, since the sidebar takes a share of it on larger screens: under 30rem a team is its abbreviation,
	   then its nickname, and from 55rem its full name. Every division's table gets the same widths
	   (`table-fixed`), so the columns line up down the page and the team column takes what's left. */
	const narrow = 'w-8 @min-[54rem]:w-9';
	const medium = 'w-12 @min-[54rem]:w-14';
	const record = 'w-14 @min-[54rem]:w-18';
	const columns = [
		{ label: 'W', title: 'Wins', width: narrow },
		{ label: 'L', title: 'Losses', width: narrow },
		{ label: 'T', title: 'Ties', width: narrow },
		{ label: 'PCT', title: 'Win percentage', width: medium },
		{ label: 'PF', title: 'Points for', width: 'w-11 @min-[54rem]:w-14' },
		{ label: 'PA', title: 'Points against', width: 'w-11 @min-[54rem]:w-14' },
		{ label: 'DIFF', title: 'Point differential', width: medium },
		{ label: 'HOME', title: 'Home record', width: record },
		{ label: 'AWAY', title: 'Road record', width: record },
		{ label: 'DIV', title: 'Division record', width: record },
		{ label: 'STRK', title: 'Streak', width: 'w-12 @min-[54rem]:w-16' }
	];

	/* The team column stays put while the stats scroll under it. Once the tables have moved it takes a solid
	   background (the section's colour under the tables' blur) and casts a shadow (a gradient: table cells don't
	   draw box-shadow) over the stats passing under it, so at rest it shows the conference's wash behind it like the rest of the row. */
	const pinned =
		'sticky left-0 z-10 group-data-scrolled/scroller:bg-[color-mix(in_oklab,var(--conference)_4.5%,var(--background))] after:pointer-events-none after:absolute after:inset-y-0 after:left-full after:w-5 after:bg-linear-to-r after:from-black/50 after:to-transparent after:opacity-0 group-data-scrolled/scroller:after:opacity-100';

	/** For each conference, whether its tables have scrolled from their start and whether there's more to the right. */
	const edges: Record<string, { start: boolean; end: boolean }> = $state({});

	/** Keeps a conference's `edges` up to date as its tables scroll or change size. */
	function trackEdges(name: string): Attachment<HTMLElement> {
		return (scroller) => {
			const update = () => {
				const start = scroller.scrollLeft > 0;
				const end = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1;
				// Only when one flips, so scrolling doesn't touch the page's state on every frame.
				if (edges[name]?.start !== start || edges[name]?.end !== end) edges[name] = { start, end };
			};
			update();
			const observer = new ResizeObserver(update);
			observer.observe(scroller);
			if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);
			scroller.addEventListener('scroll', update, { passive: true });
			return () => {
				observer.disconnect();
				scroller.removeEventListener('scroll', update);
			};
		};
	}
</script>

<PageHeader
	title="Standings"
	description={season.picked
		? `How the ${season.picked} season ended`
		: 'Seeds 1–7 would make the playoffs if the season ended today'}
>
	{#snippet actions()}
		<SeasonPicker align="end" class="md:hidden" />
	{/snippet}
</PageHeader>

<div class="page-column grid gap-10 pb-12 md:gap-12">
	{#each conferences as conference (conference.name)}
		<!-- Each conference sits on a wash of its own colour, with its shield darkened behind the title band. The
		     NFC's navy is much darker than the AFC's red, so its shield is dimmed less to read the same. -->
		{@const nfc = conference.name === 'NFC'}
		<section
			style:--conference={conference.color}
			aria-labelledby="conference-{conference.name}"
			class="@container/conference relative isolate -mx-2 overflow-hidden rounded-2xl border border-[color-mix(in_oklab,var(--conference)_25%,var(--border))] bg-[color-mix(in_oklab,var(--conference)_6%,var(--background))] pb-2 sm:mx-0 sm:rounded-3xl sm:pb-3"
		>
			<div
				class="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 overflow-hidden bg-linear-to-b from-[color-mix(in_oklab,var(--conference)_24%,var(--background))] to-transparent mask-[linear-gradient(to_bottom,black_45%,transparent)] md:h-96"
			>
				<img
					src={conference.logo}
					alt=""
					aria-hidden="true"
					draggable="false"
					decoding="async"
					{@attach fadeIn}
					class={cn(
						'absolute -top-4 -right-6 w-48 max-w-none rotate-8 sm:w-72 md:-top-6 md:right-4 md:w-96',
						nfc ? 'opacity-55 brightness-[0.5] saturate-[0.9]' : 'opacity-45 brightness-[0.38]'
					)}
				/>
				<!-- Keeps the title clear of the shield on narrow screens. -->
				<div
					class="absolute inset-0 bg-linear-to-r from-background/60 via-background/20 to-transparent"
				></div>
			</div>

			<!-- Padded like the team column, so the title lines up with the logos below it. -->
			<header
				class="px-2.5 pt-6 pb-4 md:pt-8 md:pb-6 @min-[30rem]/conference:px-3 @min-[54rem]/conference:px-4"
			>
				<h2 id="conference-{conference.name}" class="text-6xl leading-none md:text-7xl">
					<span
						class="mb-0.5 block font-sans text-[0.7rem] leading-tight font-medium text-foreground/65"
					>
						{fullNames[conference.name] ?? conference.name}
					</span>
					{conference.name}
				</h2>
			</header>

			<div class="relative">
				<!-- Its own width is the width the tables have to show in; the grid inside is as wide as they need. -->
				<div
					data-scrolled={edges[conference.name]?.start || undefined}
					{@attach trackEdges(conference.name)}
					class="group/scroller @container overflow-x-auto overscroll-x-contain"
				>
					<div class="grid min-w-[38.5rem] gap-8 md:gap-10 @min-[30rem]:min-w-[41.75rem]">
						{#each conference.divisions as division (division.name)}
							<div class="relative min-w-0">
								<!-- Blurs the shield behind the table so its rows stay legible, fading out above the division name. -->
								<div
									aria-hidden="true"
									class="pointer-events-none absolute inset-0 bg-background/25 mask-[linear-gradient(to_bottom,transparent,black_2.5rem)] backdrop-blur-md"
								></div>
								<table class="relative w-full table-fixed text-sm">
									<thead>
										<tr
											class="border-b border-[color-mix(in_oklab,var(--conference)_50%,var(--border))] text-xs text-muted-foreground"
										>
											<th
												class={cn(
													'px-2.5 py-2 text-left font-display text-lg font-bold text-foreground @min-[30rem]:px-3 @min-[54rem]:px-4',
													pinned
												)}
											>
												<span class="block truncate">{division.name}</span>
											</th>
											{#each columns as column (column.label)}
												<th
													title={column.title}
													class={cn(
														'px-1.5 py-2 text-right font-medium last:pr-4 @min-[54rem]:px-2',
														column.width
													)}
												>
													{column.label}
												</th>
											{/each}
										</tr>
									</thead>
									<tbody>
										{#each division.teams as row (row.team.id)}
											{@const playoff = row.seed !== null && row.seed <= 7}
											<tr
												style:--team={row.team.color}
												class="group/row border-b border-border transition-colors last:border-0 hover:bg-[color-mix(in_oklab,var(--team)_14%,transparent)] [&>td]:px-1.5 [&>td]:text-right [&>td]:stat @min-[54rem]:[&>td]:px-2 [&>td:last-child]:pr-4"
											>
												<!-- A pinned cell covers the row's hover tint, so it takes the tint itself. -->
												<td
													class={cn(
														'p-0!',
														pinned,
														'group-hover/row:group-data-scrolled/scroller:bg-[color-mix(in_oklab,var(--team)_14%,color-mix(in_oklab,var(--conference)_4.5%,var(--background)))]'
													)}
												>
													<a
														href={resolve('/teams/[id=id]', { id: row.team.id })}
														class="flex min-w-0 items-center gap-1.5 px-2.5 py-2 font-sans -outline-offset-2 hover:underline @min-[30rem]:px-3 @min-[54rem]:gap-2.5 @min-[54rem]:px-4"
													>
														<TeamLogo team={row.team} class="size-6 shrink-0" />
														<!-- The full name where there's room for it, the nickname in narrower tables, the abbreviation on phones. -->
														<span class="hidden truncate @min-[55rem]:inline">{row.team.name}</span>
														<span class="hidden truncate @min-[30rem]:inline @min-[55rem]:hidden"
															>{row.team.nickname}</span
														>
														<span class="@min-[30rem]:hidden">{row.team.abbreviation}</span>
														<!-- Past phone widths every seed reserves the playoff chip's padding, so a team moving into the
													     playoffs (a one-digit seed) never needs more room than its row already has. Phones skip that
													     for lack of room. -->
														{#if row.seed}
															<span
																title={playoff ? `Playoff seed ${row.seed}` : `Seed ${row.seed}`}
																class={cn(
																	'shrink-0 stat text-xs',
																	playoff
																		? 'rounded bg-turf/15 px-1.5 text-turf'
																		: 'text-muted-foreground @min-[30rem]:px-1.5'
																)}
															>
																{row.seed}
															</span>
														{/if}
													</a>
												</td>
												<td>{row.wins}</td>
												<td>{row.losses}</td>
												<td>{row.ties}</td>
												<td>{row.pct}</td>
												<td>{row.pointsFor}</td>
												<td>{row.pointsAgainst}</td>
												<td class={cn(row.diff > 0 && 'text-turf', row.diff < 0 && 'text-flag')}>
													{signed(row.diff)}
												</td>
												<td>{row.home}</td>
												<td>{row.road}</td>
												<td>{row.division}</td>
												<td>{row.streak}</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{/each}
					</div>
				</div>
				<!-- An inset shadow on the right edge while there's more to scroll to, so the stats don't just stop. -->
				<div
					aria-hidden="true"
					class={cn(
						'pointer-events-none absolute inset-y-0 right-0 z-20 w-5 bg-linear-to-l from-black/50 to-transparent transition-opacity',
						!edges[conference.name]?.end && 'opacity-0'
					)}
				></div>
			</div>
		</section>
	{/each}
</div>
