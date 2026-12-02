<script lang="ts">
	import { resolve } from '$app/paths';
	import TeamLogo from '#lib/components/team-logo.svelte';
	import PlayerArt, { activityOf } from '#lib/components/game/player-art.svelte';
	import TeamCompare from '#lib/components/game/team-compare.svelte';
	import { cn } from '#lib/utils.js';
	import { indicator } from '#lib/motion.js';
	import type { GameDetail } from '#lib/types.js';

	let { game }: { game: GameDetail } = $props();

	// One team's players at a time: a box score has too many columns to put both side by side. The away team goes
	// first, as it does everywhere on the page. Each category's team numbers are for both.
	let picked = $state<string>();
	const shown = $derived(game.boxScore.find((side) => side.team.id === picked) ?? game.boxScore[0]);

	const [send, receive] = indicator();
</script>

<section aria-label="Box score">
	<!-- The team being shown stays in reach all the way down. -->
	<div class="sticky top-0 z-10 -mx-1 mb-2 flex bg-background/90 px-1 py-2 backdrop-blur">
		<div role="group" aria-label="Team" class="flex gap-1 rounded-full border border-border p-1">
			{#each game.boxScore as side (side.team.id)}
				{@const active = side === shown}
				<button
					type="button"
					aria-pressed={active}
					onclick={() => (picked = side.team.id)}
					class={cn(
						'relative isolate flex items-center gap-2 rounded-full py-1 pr-3 pl-1.5 text-sm transition-colors',
						active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
					)}
				>
					{#if active}
						<span
							in:receive={{ key: 'team' }}
							out:send={{ key: 'team' }}
							class="absolute inset-0 -z-10 rounded-full bg-accent"
						></span>
					{/if}
					<TeamLogo team={side.team} class="size-5" />
					{side.team.abbreviation}
				</button>
			{/each}
		</div>
	</div>

	<div class="grid gap-12 pt-8">
		{#each shown.tables.filter((t) => t.rows.length) as table (table.name)}
			{@const team = game.teamStats.byCategory[table.key]}
			<!-- `min-w-0`: a grid item would otherwise stretch to its widest table, past a phone's edge. -->
			<section aria-labelledby="box-{table.key}" class="min-w-0">
				<!-- The category's banner: a player at it, in the team's colours, over its yard lines. The player stands
				     on the banner's floor and out over its top. -->
				<div
					class="relative mb-4 flex h-16 items-center rounded-xl pl-24"
					style:background="linear-gradient(90deg, color-mix(in oklab, {shown.team.color} 34%, transparent),
					color-mix(in oklab, {shown.team.color} 8%, transparent))"
				>
					<div
						class="absolute inset-0 overflow-hidden rounded-xl bg-[repeating-linear-gradient(90deg,transparent_0_47px,rgb(255_255_255/0.07)_47px_48px)]"
					>
						<TeamLogo
							team={shown.team}
							class="absolute top-1/2 -right-4 size-28 -translate-y-1/2 opacity-15"
						/>
					</div>
					<PlayerArt
						activity={activityOf(table.key)}
						uniform={shown.team.uniform}
						class="absolute bottom-0 left-2 size-24"
					/>
					<h3 id="box-{table.key}" class="relative text-2xl md:text-3xl">{table.name}</h3>
				</div>
				{#if team}
					<div class="mb-4">
						<TeamCompare {game} stats={team} />
					</div>
				{/if}
				<div class="overflow-x-auto">
					<table class="w-full text-sm whitespace-nowrap">
						<thead>
							<tr class="border-b border-border text-xs text-muted-foreground">
								<th
									scope="col"
									class="sticky left-0 bg-background py-2.5 pr-4 text-left font-medium"
								>
									<span class="sr-only">{shown.team.abbreviation}</span>
									{table.key === 'touchdowns' ? 'Scored by' : 'Player'}
								</th>
								{#each table.labels as label, i (i)}
									<th scope="col" class="px-2.5 py-2.5 text-right font-medium last:pr-0">
										<abbr title={label.long} class="no-underline">{label.short}</abbr>
									</th>
								{/each}
							</tr>
						</thead>
						<tbody>
							{#each table.rows as row (row.player.id)}
								<tr class="border-b border-border last:border-0">
									<th
										scope="row"
										class="sticky left-0 bg-background py-2 pr-4 text-left font-normal"
									>
										<a
											href={resolve('/players/[id=id]', { id: row.player.id })}
											class="hover:underline"
										>
											{row.player.name}
										</a>
									</th>
									{#each row.values as value, i (i)}
										<td class="px-2.5 py-2 text-right stat last:pr-0">{value}</td>
									{/each}
								</tr>
							{/each}
							<!-- With one player, the team line usually says the same again. It doesn't for passing: the
							     team's yards are net of sacks. -->
							{#if table.totals && (table.rows.length > 1 || table.totals.join() !== table.rows[0].values.join())}
								<tr class="border-t border-border text-muted-foreground">
									<th
										scope="row"
										class="sticky left-0 bg-background py-2 pr-4 text-left font-normal"
									>
										Team
									</th>
									{#each table.totals as value, i (i)}
										<td class="px-2.5 py-2 text-right stat last:pr-0">{value}</td>
									{/each}
								</tr>
							{/if}
						</tbody>
					</table>
				</div>
			</section>
		{/each}
	</div>
</section>
