// What a page's own address asks for: `?category=rushing&sort=rushing.rushingTouchdowns`. A route's
// `load` and its page both read it here, so they ask the remote function for exactly the same thing (lib/warm.ts).
// Anything in the address that makes no sense is as good as left out, so a hand-edited one still shows a page.

import type { GameDetail } from './types.js';

/** A page's address: `page.url`, or the `url` a `load` is given. */
type Address = { searchParams: { get(name: string): string | null } };

/** The seasons the remote functions (lib/nfl.remote.ts) will take. */
export const SEASONS = { min: 1920, max: 2100 };

/** "passing.passingYards": a stat group and a stat in it, as the columns of a leaders table name them. */
export const SORT = /^[A-Za-z]{1,30}\.[A-Za-z0-9_]{1,40}$/;

export function leadersOf(url: Address) {
	const sort = url.searchParams.get('sort');
	return {
		category: url.searchParams.get('category')?.slice(0, 20) || undefined,
		sort: sort && SORT.test(sort) ? sort : undefined
	};
}

/** A game page's tabs: the numbers, and the game drive by drive. */
export type GameTab = 'stats' | 'drives';

/**
 * The tabs a game has something in, in the order the page shows them. Before kickoff that's only the stats, as
 * season averages. The drives don't come from the box score, so a game ESPN has no box score for still has them.
 */
export function gameTabs(game: GameDetail) {
	return (
		[
			{
				key: 'stats',
				label: 'Stats',
				shown: game.boxScore.length > 0 || game.teamStats.glance.length > 0
			},
			{ key: 'drives', label: 'Drives', shown: game.state !== 'pre' }
		] satisfies { key: GameTab; label: string; shown: boolean }[]
	).filter((tab) => tab.shown);
}

/** What each tab was called when a game had four, so a link from then opens the tab that took it in. */
const OLD_TABS: Record<string, GameTab> = { box: 'stats', plays: 'drives', scoring: 'drives' };

/** The tab a game page's address asks for, `?tab=drives`. Without one, or one the game hasn't got, its first. */
export function gameTabOf(game: GameDetail, url: Address): GameTab | undefined {
	const tabs = gameTabs(game);
	const param = url.searchParams.get('tab');
	const asked = (param && OLD_TABS[param]) || param;
	return (tabs.find(({ key }) => key === asked) ?? tabs[0])?.key;
}
