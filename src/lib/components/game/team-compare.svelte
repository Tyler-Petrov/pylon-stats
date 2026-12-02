<script lang="ts">
	import { cn } from '#lib/utils.js';
	import type { GameDetail, TeamStat } from '#lib/types.js';

	let { game, stats }: { game: GameDetail; stats: TeamStat[] } = $props();

	/**
	 * Each side's bar, out from the middle, as a share of the longer one: the longer bar is the side ahead. Where
	 * fewer is better (turnovers), each side's bar is the other's count, so the side with none still has one.
	 */
	function bars(lead: NonNullable<TeamStat['lead']>) {
		const [a, h] = lead.better === 'fewer' ? [lead.home, lead.away] : [lead.away, lead.home];
		// Yards can go below nothing (−9 net passing): measured up from the lower of the two, then.
		const floor = Math.min(0, a, h);
		const [away, home] = [a - floor, h - floor];
		const most = Math.max(away, home);
		const ahead = lead.better && away !== home ? (away > home ? 'away' : 'home') : null;
		return { away: most ? away / most : 0, home: most ? home / most : 0, ahead };
	}
</script>

<!-- Away on the left and home on the right, as in the header, each with a bar in its colour down its side of the
     middle. Two columns of them on a wide screen. -->
<dl class="grid gap-x-10 text-sm sm:grid-cols-2">
	{#each stats as stat, i (i)}
		{@const bar = stat.lead && bars(stat.lead)}
		<div class="border-b border-border pt-2 pb-2.5">
			<div class="grid grid-cols-[5rem_minmax(0,1fr)_5rem] items-center">
				<dt class="col-start-2 row-start-1 px-2 text-center text-muted-foreground">{stat.label}</dt>
				<dd
					class={cn(
						'col-start-1 row-start-1 stat',
						bar?.ahead === 'home' && 'text-muted-foreground'
					)}
				>
					<span class="sr-only">{game.away.team.abbreviation}</span>
					{stat.away}
				</dd>
				<dd
					class={cn(
						'col-start-3 row-start-1 text-right stat',
						bar?.ahead === 'away' && 'text-muted-foreground'
					)}
				>
					<span class="sr-only">{game.home.team.abbreviation}</span>
					{stat.home}
				</dd>
			</div>
			{#if bar}
				<div aria-hidden="true" class="mt-1.5 grid grid-cols-2 gap-1">
					<div class="flex justify-end">
						<span
							class={cn('h-1 rounded-full', bar.ahead === 'home' && 'opacity-50')}
							style:width="{bar.away * 100}%"
							style:background={game.away.team.color}
						></span>
					</div>
					<div class="flex">
						<span
							class={cn('h-1 rounded-full', bar.ahead === 'away' && 'opacity-50')}
							style:width="{bar.home * 100}%"
							style:background={game.home.team.color}
						></span>
					</div>
				</div>
			{/if}
		</div>
	{/each}
</dl>
