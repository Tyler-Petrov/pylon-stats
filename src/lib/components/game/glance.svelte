<script lang="ts">
	import TeamLogo from '#lib/components/team-logo.svelte';
	import TeamCompare from '#lib/components/game/team-compare.svelte';
	import type { GameDetail } from '#lib/types.js';

	let { game }: { game: GameDetail } = $props();

	const { away, home } = $derived({ away: game.away.team, home: game.home.team });
</script>

<!-- The game's team numbers, the handful that tell it first (lib/server/espn.ts), under whose side is whose. -->
<section aria-label={game.teamStats.title}>
	<div class="mb-1 flex items-center justify-between gap-3 text-sm font-medium">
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
	<TeamCompare {game} stats={game.teamStats.rows} />
</section>
