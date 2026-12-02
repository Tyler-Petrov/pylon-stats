<script lang="ts">
	import { resolve } from '$app/paths';
	import { getStandings } from '#lib/nfl.remote.js';
	import { record, signed } from '#lib/format.js';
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
	const medium = 'w-12 @min-[54rem]:w-14';
	const split = 'w-14 @min-[54rem]:w-18';
	const columns = [
		{ label: 'REC', title: 'Record', width: 'w-16 @min-[54rem]:w-20' },
		{ label: 'PCT', title: 'Win percentage', width: medium },
		{ label: 'PF', title: 'Points for', width: 'w-11 @min-[54rem]:w-14' },
		{ label: 'PA', title: 'Points against', width: 'w-11 @min-[54rem]:w-14' },
		{ label: 'DIFF', title: 'Point differential', width: medium },
		{ label: 'HOME', title: 'Home record', width: split },
		{ label: 'AWAY', title: 'Road record', width: split },
		{ label: 'DIV', title: 'Division record', width: split },
		{ label: 'STRK', title: 'Streak', width: 'w-12 @min-[54rem]:w-16' }
	];

	/* The team column stays put while the stats scroll under it (`.pinned` below). Its last 1rem of right padding
	   is where they fade into it. */
	const pinned = 'pinned sticky left-0 z-10';
</script>

<!-- A record ("9-7-1") with its wins in green, losses in red and ties left white. -->
{#snippet colored(value: string)}
	{#each value.split('-') as part, i (i)}{#if i}-{/if}<span
			class={cn(i === 0 && 'text-turf', i === 1 && 'text-flag')}>{part}</span
		>{/each}
{/snippet}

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

			<!-- Its width is the width the tables have to show in; the grid inside is as wide as they need. -->
			<div class="@container">
				<!-- While the tables don't fit, the stats fade out at the right edge, and 1rem of padding past the last
				     column (the fade's width) means they're all clear of it once scrolled to the end. -->
				<div
					class="overflow-x-auto overscroll-x-contain mask-[linear-gradient(to_left,transparent,black_1rem)] pr-4 @min-[41rem]:mask-none @min-[41rem]:pr-0"
				>
					<div class="grid min-w-[36.5rem] gap-8 md:gap-10 @min-[30rem]:min-w-[39.75rem]">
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
													'py-2 pr-4 pl-2.5 text-left font-display text-lg font-bold text-foreground @min-[30rem]:pl-3 @min-[54rem]:pl-4',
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
												class="border-b border-border transition-colors last:border-0 hover:bg-[color-mix(in_oklab,var(--team)_14%,transparent)] [&>td]:px-1.5 [&>td]:text-right [&>td]:stat @min-[54rem]:[&>td]:px-2 [&>td:last-child]:pr-4"
											>
												<td class={cn('p-0!', pinned)}>
													<a
														href={resolve('/teams/[id=id]', { id: row.team.id })}
														class="flex min-w-0 items-center gap-1.5 py-2 pr-4 pl-2.5 font-sans -outline-offset-2 hover:underline @min-[30rem]:pl-3 @min-[54rem]:gap-2.5 @min-[54rem]:pl-4"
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
												<td>{@render colored(record(row))}</td>
												<td>{row.pct}</td>
												<td>{row.pointsFor}</td>
												<td>{row.pointsAgainst}</td>
												<td class={cn(row.diff > 0 && 'text-turf', row.diff < 0 && 'text-flag')}>
													{signed(row.diff)}
												</td>
												<td>{@render colored(row.home)}</td>
												<td>{@render colored(row.road)}</td>
												<td>{@render colored(row.division)}</td>
												<td
													class={cn(
														row.streak.startsWith('W') && 'text-turf',
														row.streak.startsWith('L') && 'text-flag'
													)}
												>
													{row.streak}
												</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{/each}
					</div>
				</div>
			</div>
		</section>
	{/each}
</div>

<style>
	/* A pinned cell's background: the section's colour under the tables' blur, fading out over its last 1rem so
	   the stats passing under it fade into it. It comes in over the first 1rem of scrolling, so at rest the
	   cell shows the conference's wash like the rest of its row; with nothing to scroll it never shows. */
	.pinned::before {
		--pin: color-mix(in oklab, var(--conference) 4.5%, var(--background));
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		pointer-events: none;
		background: linear-gradient(to right, var(--pin) calc(100% - 1rem), transparent);
		opacity: 0;
		animation: pin linear both;
		animation-timeline: scroll(nearest inline);
		animation-range: 0 1rem;
	}

	/* The row's hover tint is under the cell, so the cell takes it itself. */
	tbody tr:hover > .pinned::before {
		--pin: color-mix(
			in oklab,
			var(--team) 14%,
			color-mix(in oklab, var(--conference) 4.5%, var(--background))
		);
	}

	/* Where scroll timelines aren't supported the animation just ends at once, so the background shows from the
	   start; at least keep it off tables that fit. */
	@container (min-width: 41rem) {
		.pinned::before {
			display: none;
		}
	}

	@keyframes pin {
		to {
			opacity: 1;
		}
	}
</style>
