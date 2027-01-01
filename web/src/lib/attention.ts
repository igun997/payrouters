import { resolve } from '$app/paths';
import { adminApi } from '#lib/api/admin';
import type { Mode, Page, Product, ProviderAccount, WebhookOutcome } from '#lib/api/types';

/** One thing the admin should look at, with the page (and filter) where it is fixed. */
export type AttentionItem = {
	key: string;
	/** `failed`: money or messages are being lost. `pending`: setup is incomplete. */
	tone: 'failed' | 'pending';
	title: string;
	detail: string;
	href: string;
};

const WINDOW_DAYS = 7;
const PAGE = 50;

type Count = { n: number; more: boolean };

/** Rows newer than `since` on the first page; `more` when older pages may hold further ones. */
function countSince<T>(page: Page<T>, at: (row: T) => string, since: number): Count {
	const n = page.data.filter((row) => Date.parse(at(row)) >= since).length;
	return { n, more: n === page.data.length && page.next_cursor !== null };
}

function plural(count: Count, one: string, many: string): string {
	return `${count.n}${count.more ? '+' : ''} ${count.n === 1 && !count.more ? one : many}`;
}

function names(products: Product[]): string {
	const shown = products.slice(0, 2).map((p) => p.name);
	const rest = products.length - shown.length;
	return rest > 0 ? `${shown.join(', ')} and ${rest} more` : shown.join(' and ');
}

function setupItems(mode: Mode, accounts: ProviderAccount[], products: Product[]): AttentionItem[] {
	const items: AttentionItem[] = [];
	if (!accounts.some((a) => a.mode === mode && a.enabled)) {
		items.push({
			key: 'no-provider',
			tone: 'failed',
			title: `No ${mode} provider account is enabled`,
			detail: 'Payments in this mode cannot be created until one is.',
			href: resolve('/(admin)/providers')
		});
	}
	const silent = products.filter((p) => !p.webhook_url);
	if (silent.length > 0) {
		items.push({
			key: 'no-webhook',
			tone: 'pending',
			title: `${silent.length} ${silent.length === 1 ? 'product has' : 'products have'} no webhook URL`,
			detail: `${names(silent)} will not hear about paid payments.`,
			href: resolve('/(admin)/products')
		});
	}
	return items;
}

/**
 * Problems of the last seven days plus incomplete setup, worst first. Webhook events and deliveries
 * are not split by mode in the API, so those counts cover both modes.
 */
export async function loadAttention(mode: Mode): Promise<AttentionItem[]> {
	const since = Date.now() - WINDOW_DAYS * 86_400_000;
	const events = (outcome: WebhookOutcome) =>
		adminApi
			.listWebhookEvents({ outcome, limit: PAGE })
			.then((page) => countSince(page, (e) => e.received_at, since));
	const [failed, rejected, errored, unmatched, accounts, products] = await Promise.all([
		adminApi
			.listDeliveries({ status: 'failed', limit: PAGE })
			.then((page) => countSince(page, (d) => d.created_at, since)),
		events('rejected'),
		events('error'),
		events('unmatched'),
		adminApi.listProviders(),
		adminApi.listProducts()
	]);
	const webhooks = resolve('/(admin)/webhooks');
	const items: AttentionItem[] = [];
	if (failed.n > 0) {
		items.push({
			key: 'deliveries',
			tone: 'failed',
			title: plural(failed, 'webhook was not delivered', 'webhooks were not delivered'),
			detail: 'All retries are used up. Fix the product’s endpoint, then retry.',
			href: `${webhooks}?tab=outbound&status=failed`
		});
	}
	if (rejected.n > 0) {
		items.push({
			key: 'rejected',
			tone: 'failed',
			title: plural(rejected, 'provider event was rejected', 'provider events were rejected'),
			detail: 'The signature, token or amount did not check out. Open it to see why.',
			href: `${webhooks}?outcome=rejected`
		});
	}
	if (errored.n > 0) {
		items.push({
			key: 'errors',
			tone: 'failed',
			title: plural(errored, 'provider event had an error', 'provider events had errors'),
			detail: 'It could not be verified with the provider. Open it to see the error.',
			href: `${webhooks}?outcome=error`
		});
	}
	if (unmatched.n > 0) {
		items.push({
			key: 'unmatched',
			tone: 'pending',
			title: plural(unmatched, 'provider event has no payment', 'provider events have no payment'),
			detail: 'Often another app sends its payments to the same provider account.',
			href: `${webhooks}?outcome=unmatched`
		});
	}
	const rank = { failed: 0, pending: 1 };
	return [...setupItems(mode, accounts.data, products.data), ...items].sort(
		(a, b) => rank[a.tone] - rank[b.tone]
	);
}
