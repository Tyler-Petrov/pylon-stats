<script lang="ts">
	import { SvelteMap } from 'svelte/reactivity';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { getPlays } from '#lib/nfl.remote.js';
	import { period } from '#lib/format.js';
	import { cn } from '#lib/utils.js';
	import { duration } from '#lib/motion.js';
	import { fade } from 'svelte/transition';
	import TeamLogo from '#lib/components/team-logo.svelte';
	import Scoring from '#lib/components/game/scoring.svelte';
	import DriveChart, { charted, colorOf, tagOf } from '#lib/components/game/drive-chart.svelte';
	import type { Drive, GameDetail } from '#lib/types.js';

	let { game }: { game: GameDetail } = $props();

	// Through primitives: the page refreshes `game` every 30 seconds while it's on, and a new object that says
	// the same thing mustn't start the query, or the timer below, over again.
	const id = $derived(game.id);
	const live = $derived(game.state === 'in');

	const query = $derived(getPlays(id));
	const drives = $derived(await query);

	// While the game is on, keep up with it, as the page does with the score. The server caches ESPN for 20
	// seconds, and it's the response the score comes from, so this asks ESPN for nothing more.
	let watching: string | undefined;
	let ended = $state<string>();
	$effect(() => {
		const current = query;
		if (!live) {
			// The final whistle: one more look, for the plays since the timer's last.
			if (watching === id) {
				current.refresh();
				ended = id;
			}
			watching = undefined;
			return;
		}
		watching = id;
		const timer = setInterval(() => current.refresh(), 30_000);
		return () => clearInterval(timer);
	});

	// A drive goes under the quarter it started in, as a scoring play does under the one it happened in.
	const quarters = $derived([...Map.groupBy(drives, (drive) => drive.period)]);

	// The drive being played starts open and closes once the next one begins. A drive the reader opened or
	// closed themselves stays how they left it: a refresh would otherwise put it back. When the game ends
	// under a reader, its last drive stays open: that's where the plays they were waiting for arrive.
	const playing = $derived(live || ended === id ? drives.at(-1)?.id : undefined);
	const chosen = new SvelteMap<string, boolean>();
	function toggled(drive: string, open: boolean) {
		if (open === (drive === playing)) chosen.delete(drive);
		else chosen.set(drive, open);
	}

	// An open drive draws itself on the field. The plays it draws carry their down, there and in the list, and
	// pointing at one in either picks it out in both.
	const teams = $derived([game.away.team, game.home.team]);
	const drawn = $derived(
		new Map(drives.flatMap((drive) => charted(drive).map((play) => [play.id, play] as const)))
	);
	let pointing = $state<string | null>(null);

	/**
	 * A drive that scored, as the game's scoring summary has it: the play, in its words ("Jahmyr Gibbs 3 Yd Rush
	 * (Jake Bates Kick)"), and the side that scored, which isn't always the one with the ball: a pick-six, a
	 * safety. Where the summary hasn't got the play, the drive's own words and score stand in.
	 */
	const summarized = $derived(new Map(game.scoring.map((play) => [play.id, play])));
	function scoreOf(drive: Drive) {
		if (!drive.scored) return null;
		const play = drive.plays.find((p) => p.scoring);
		const known = play && summarized.get(play.id);
		const by = drive.score?.by;
		const team = known?.team ?? (by ? game[by].team : drive.team);
		return team ? { team, text: known?.text || play?.text } : null;
	}
</script>

<section aria-labelledby="plays">
	<h2 id="plays" class="mb-3 text-xl">Play-by-play</h2>
	<div class="text-sm">
		{#each quarters as [quarter, list] (quarter)}
			<h3
				class="border-b border-border pt-4 pb-1.5 font-sans text-xs font-medium tracking-normal text-muted-foreground first:pt-0"
			>
				{period(quarter, true)}
			</h3>
			{#each list as drive (drive.id)}
				<!-- One drive: how it ended and the score after it. Open it for every play. -->
				{@const open = chosen.get(drive.id) ?? drive.id === playing}
				{@const defense = teams.find((team) => team.id !== drive.team?.id)}
				{@const scored = scoreOf(drive)}
				<details
					{open}
					ontoggle={(event) => toggled(drive.id, event.currentTarget.open)}
					class="group border-b border-border last:border-0"
				>
					<summary
						class="hover-row flex list-none items-center gap-3 py-2.5 [&::-webkit-details-marker]:hidden"
					>
						{#if scored}
							<!-- A drive that scored is the scoring summary too: washed in the colour of the side that scored,
							     its result in that colour, and the play that scored under it. -->
							<span
								aria-hidden="true"
								in:fade={{ duration: duration(400) }}
								class="absolute -inset-x-3 inset-y-0 -z-10 rounded-lg"
								style:background="linear-gradient(90deg, color-mix(in oklab, {scored.team.color} 26%,
								transparent), color-mix(in oklab, {scored.team.color} 4%, transparent))"
							></span>
						{/if}
						{#if drive.team}
							<TeamLogo team={drive.team} class="size-6" />
						{:else}
							<span class="size-6 shrink-0"></span>
						{/if}
						<span class="min-w-0 flex-1">
							<!-- In the team's hue, lightened where it's too dark to read on the page (the Giants' navy). -->
							<span
								class="font-semibold transition-colors duration-400"
								style:color={scored && `oklch(from ${scored.team.color} max(l, 0.72) c h)`}
							>
								{drive.result ?? (live ? 'In progress' : 'Drive')}
							</span>
							{#if scored?.text}
								<span class="block text-foreground/85">{scored.text}</span>
							{/if}
							<span class="block truncate text-xs text-muted-foreground">{drive.summary}</span>
						</span>
						<!-- Away–home, like the header. A drive that scored picks out the side that did. -->
						{#if drive.score}
							<span class="shrink-0 stat text-muted-foreground">
								<span class={drive.score.by === 'away' ? 'font-semibold text-foreground' : ''}
									>{drive.score.away}</span
								>–<span class={drive.score.by === 'home' ? 'font-semibold text-foreground' : ''}
									>{drive.score.home}</span
								>
							</span>
						{/if}
						<ChevronDown
							class="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
						/>
					</summary>
					{#if open && drive.team && defense && drive.plays.some((p) => p.path)}
						<div class="border-t border-border/60 py-3">
							<DriveChart
								drive={{ ...drive, team: drive.team }}
								{defense}
								home={game.home.team}
								bind:active={pointing}
							/>
						</div>
					{/if}
					<ol class="border-t border-border/60">
						{#each drive.plays as play (play.id)}
							{@const n = drawn.get(play.id)}
							{@const tag = n && tagOf(n)}
							<li
								class={cn(
									'relative border-b border-border/60 py-2 pl-9 transition-colors last:border-0',
									n && pointing === play.id && 'bg-foreground/5'
								)}
								onpointerenter={() => (pointing = n ? play.id : null)}
								onpointerleave={() => (pointing = null)}
							>
								{#if n}
									<!-- The play's down, as on the field above. A kickoff has none: just its colour. -->
									<span
										class={cn(
											'absolute rounded-full font-mono text-[0.6rem] font-semibold text-background',
											tag
												? 'top-2 left-1.5 grid size-5 place-items-center'
												: 'top-3.5 left-3.5 size-2'
										)}
										style:background={colorOf(n.path)}>{tag}</span
									>
								{/if}
								<p class="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
									<span class="stat"
										>{play.period <= 4 ? 'Q' : ''}{period(play.period)} {play.clock}</span
									>
									{#if play.down}<span>{play.down}</span>{/if}
								</p>
								<p class={cn('mt-0.5', play.scoring ? 'text-foreground' : 'text-muted-foreground')}>
									{play.text}
								</p>
							</li>
						{/each}
					</ol>
				</details>
			{/each}
		{:else}
			<p class="py-6 text-center text-muted-foreground">
				{live ? 'No plays yet.' : 'ESPN has no play-by-play for this game.'}
			</p>
			<!-- Without drives, the scoring plays are still the game in brief. -->
			{#if game.scoring.length}
				<div class="mt-4">
					<Scoring {game} />
				</div>
			{/if}
		{/each}
	</div>
</section>
