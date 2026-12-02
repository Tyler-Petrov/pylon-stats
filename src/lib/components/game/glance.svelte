<script lang="ts">
	import TeamLogo from '#lib/components/team-logo.svelte';
	import TeamCompare from '#lib/components/game/team-compare.svelte';
	import { cn } from '#lib/utils.js';
	import type { GameDetail } from '#lib/types.js';

	let { game }: { game: GameDetail } = $props();

	const { away, home } = $derived({ away: game.away.team, home: game.home.team });

	/** Which side is ahead, if either: more is better, but for turnovers and the like, fewer. */
	function ahead(lead: GameDetail['teamStats']['glance'][number]['lead']) {
		if (!lead || lead.away === lead.home) return null;
		return lead.away > lead.home !== lead.fewer ? 'away' : 'home';
	}
</script>

<!-- The game at a glance: the numbers that tell it, each team's share of them as a bar in its colour. The rest
     follow, smaller. -->
<section aria-label={game.teamStats.title}>
	<div class="mb-3 flex items-center justify-between gap-3 text-sm font-medium">
		<span class="flex items-center gap-2"
			><TeamLogo team={away} class="size-6" />{away.abbreviation}</span
		>
		{#if game.state === 'pre'}
			<span class="text-xs text-muted-foreground">{game.teamStats.title}</span>
		{/if}
		<span class="flex items-center gap-2"
			>{home.abbreviation}<TeamLogo team={home} class="size-6" /></span
		>
	</div>
	<ul class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
		{#each game.teamStats.glance as stat (stat.label)}
			{@const leader = ahead(stat.lead)}
			<!-- The longer bar is the better side. Where fewer is better (turnovers), each side's bar is the other's
			     count, so the side with none doesn't go without one. -->
			{@const bar =
				stat.lead && (stat.lead.fewer ? { away: stat.lead.home, home: stat.lead.away } : stat.lead)}
			{@const total = bar ? bar.away + bar.home : 0}
			<li class="rounded-xl border border-border bg-muted/30 px-3 pt-2.5 pb-3">
				<p class="text-xs text-muted-foreground">{stat.label}</p>
				<p class="sr-only">{away.abbreviation} {stat.away}, {home.abbreviation} {stat.home}</p>
				<p
					aria-hidden="true"
					class="mt-1 flex items-baseline justify-between gap-2 stat text-xl font-semibold"
				>
					<span class={cn(leader === 'home' && 'text-muted-foreground')}>{stat.away}</span>
					<span class={cn(leader === 'away' && 'text-muted-foreground')}>{stat.home}</span>
				</p>
				{#if bar}
					<!-- Each side's share, the one behind faded. Nothing to share out, it's an even split. -->
					<div aria-hidden="true" class="mt-2 flex h-1.5 gap-0.5">
						<span
							class={cn('rounded-full', leader === 'home' && 'opacity-40')}
							style:flex-grow={total ? bar.away : 1}
							style:background={away.color}
						></span>
						<span
							class={cn('rounded-full', leader === 'away' && 'opacity-40')}
							style:flex-grow={total ? bar.home : 1}
							style:background={home.color}
						></span>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
	{#if game.teamStats.more.length}
		<div class="mt-4">
			<TeamCompare {game} stats={game.teamStats.more} />
		</div>
	{/if}
</section>
