<script lang="ts">
	import type { GameDetail, TeamStat } from '#lib/types.js';

	let { game, stats }: { game: GameDetail; stats: TeamStat[] } = $props();
</script>

<!-- Away on the left and home on the right, as in the header. Two columns of them on a wide screen. -->
<dl class="grid gap-x-10 text-sm sm:grid-cols-2">
	{#each stats as stat (stat.label)}
		<div class="grid grid-cols-[5rem_minmax(0,1fr)_5rem] items-center border-b border-border py-2">
			<dt class="col-start-2 row-start-1 px-2 text-center text-muted-foreground">{stat.label}</dt>
			<dd class="col-start-1 row-start-1 stat">
				<span class="sr-only">{game.away.team.abbreviation}</span>
				{stat.away}
			</dd>
			<dd class="col-start-3 row-start-1 text-right stat">
				<span class="sr-only">{game.home.team.abbreviation}</span>
				{stat.home}
			</dd>
		</div>
	{/each}
</dl>
