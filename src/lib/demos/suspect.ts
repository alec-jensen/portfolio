/**
 * The join and first-message scoring from kidney bot's heuristics_engine.py, with its default weights. Only the
 * signals that the figure can set are here; each one works the way it does there.
 */
export interface Newcomer {
	username: string;
	displayName: boolean;
	avatar: 'none' | 'still' | 'animated';
	/** Of the account, in seconds. */
	age: number;
	/** How many joined in the last five minutes. */
	joins: number;
	/** How many of those have the same avatar. */
	sameAvatar: number;
	booster: boolean;
	/** Flagged by another server in the network. */
	flagged: boolean;
	/** Their first message. */
	link: boolean;
	everyone: boolean;
}
export interface Signal {
	id: string;
	delta: number;
	text: string;
}

export const ALERT = 40;
/** How far every threshold drops while a server in the network is being raided. */
export const ON_GUARD = 15;

const LOOKALIKES: Record<string, string> = {
	а: 'a',
	е: 'e',
	о: 'o',
	р: 'p',
	с: 'c',
	х: 'x',
	ѕ: 's',
	і: 'i',
	ј: 'j',
	ԁ: 'd',
	ո: 'n',
	һ: 'h',
	ο: 'o',
	ϲ: 'c',
	ɑ: 'a',
	ɡ: 'g',
	ɹ: 'r',
	ʂ: 's',
	ℓ: 'l',
	ｍ: 'm'
};
const PATTERNS = [
	/^[a-z]{4,8}\d{4}$/i,
	/discord\.gg\//i,
	/nitro.{0,5}free/i,
	/free.{0,5}nitro/i,
	/steam.{0,5}gift/i,
	/^bot\d+$/i,
	/official.{0,10}discord/i,
	/discord.{0,10}official/i,
	/admin.{0,5}\d+$/i,
	/^[a-z0-9]{20,}$/i
];

export function entropy(s: string) {
	const counts = new Map<string, number>();
	const all = [...s];
	for (const c of all) counts.set(c, (counts.get(c) ?? 0) + 1);
	let sum = 0;
	for (const n of counts.values()) sum -= (n / all.length) * Math.log2(n / all.length);
	return sum;
}

function distance(a: string[], b: string[]) {
	let row = b.map((_, i) => i + 1);
	row.unshift(0);
	a.forEach((c, i) => {
		const next = [i + 1];
		b.forEach((d, j) =>
			next.push(Math.min(row[j + 1] + 1, next[j] + 1, row[j] + (c === d ? 0 : 1)))
		);
		row = next;
	});
	return row[b.length];
}

const plain = (s: string) => [...s.toLowerCase().normalize('NFKD')].map((c) => LOOKALIKES[c] ?? c);

export function ago(seconds: number) {
	const of = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;
	if (seconds < 3600) return of(Math.floor(seconds / 60), 'minute');
	if (seconds < 86400) return of(Math.floor(seconds / 3600), 'hour');
	if (seconds < 86400 * 365 * 2) return of(Math.floor(seconds / 86400), 'day');
	return of(Math.floor(seconds / 86400 / 365), 'year');
}

const total = (signals: Signal[]) =>
	Math.max(
		0,
		Math.min(
			100,
			signals.reduce((sum, s) => sum + s.delta, 0)
		)
	);

export function score(who: Newcomer, staff: string[]) {
	const join: Signal[] = [];
	const add = (id: string, delta: number, text: string) => join.push({ id, delta, text });
	const days = who.age / 86400;
	const old = `Account is ${ago(who.age)} old`;
	if (who.age < 3600) add('account_age_under_1h', 25, old);
	else if (days < 1) add('account_age_under_1d', 15, old);
	else if (days < 7) add('account_age_under_7d', 10, old);
	else if (days < 30) add('account_age_under_30d', 5, old);
	else if (days < 90) add('account_age_under_90d', 3, old);
	if (days >= 365 * 2) add('account_age_over_2y', -10, 'Account is over 2 years old');
	if (days >= 365 * 5) add('account_age_over_5y', -20, 'Account is over 5 years old');

	if (who.avatar === 'none') add('default_avatar', 8, 'No avatar');
	else if (who.avatar === 'animated')
		add('animated_avatar', -20, 'Animated avatar, which costs money');
	if (!who.displayName) add('no_global_name', 3, 'No display name');

	const name = [...who.username];
	const random = entropy(who.username);
	if (random >= 3.3)
		add('username_high_entropy', 10, `Name looks random, entropy ${random.toFixed(2)}`);
	if (name.length <= 4) add('username_very_short', -5, 'Very short name, so an early one');
	if (name.length) {
		const digits = name.filter((c) => /\d/.test(c)).length / name.length;
		if (digits >= 0.6)
			add('username_many_numbers', 7, `Name is ${Math.round(digits * 100)}% digits`);
	}
	if (PATTERNS.some((p) => p.test(who.username)))
		add('username_suspicious_pattern', 15, 'Name fits a common bot pattern');
	if (name.some((c) => c in LOOKALIKES))
		add('homoglyph_detected', 30, 'Name has letters from another alphabet');
	const like = staff.find(
		(s) =>
			s.toLowerCase() !== who.username.toLowerCase() && distance(plain(who.username), plain(s)) <= 2
	);
	if (like) add('impersonation_staff', 40, `Nearly the name of a moderator, ${like}`);

	if (who.booster) add('is_server_booster', -50, 'Pays to boost this server');
	if (who.joins >= 5) add('join_cluster', 20, `${who.joins} joined within 5 minutes`);
	if (who.avatar !== 'none' && who.sameAvatar >= 2)
		add('avatar_hash_cluster', 40, `${who.sameAvatar + 1} of them share an avatar`);
	if (who.flagged) add('network_prior_flag', 25, 'Flagged by another server');

	const message: Signal[] = [];
	if (who.everyone)
		message.push({
			id: 'mention_everyone',
			delta: 45,
			text: 'Pinged everyone in an early message'
		});
	if (who.link)
		message.push({ id: 'link_in_early_messages', delta: 15, text: 'First message has a link' });

	return { signals: [...join, ...message], score: Math.min(100, total(join) + total(message)) };
}
