<script lang="ts">
	/* What is being paid, on the ground of the Snap page: amount, order and the time left. */
	import AmountBlock from './amount-block.svelte';
	import BreakdownCard from './breakdown-card.svelte';
	import CopyAction from './copy-action.svelte';
	import Countdown from './countdown.svelte';
	import OrderMeta from './order-meta.svelte';
	import PayBefore from './pay-before.svelte';
	import { formatMoney } from '#lib/format';
	import type { SnapPayment } from '#lib/api/types';

	let { payment, overdue = false }: { payment: SnapPayment; overdue?: boolean } = $props();

	const total = $derived(payment.payable_amount ?? payment.amount);
	// An overdue payment is about to be started over: its old instructions no longer count.
	const kind = $derived(overdue ? null : (payment.instructions?.type ?? null));
	const transfer = $derived(kind === 'virtual_account' || kind === 'qris');
</script>

<AmountBlock amount={total} currency={payment.currency} size={kind ? 'lg' : 'xl'}>
	{#snippet actions()}
		{#if kind === 'virtual_account'}
			<CopyAction
				text={String(total)}
				label="Copy amount"
				toastMessage="Amount copied"
				testid="snap-copy-amount"
			/>
		{/if}
	{/snippet}
</AmountBlock>
<OrderMeta orderId={payment.order_id} description={payment.description} />
{#if transfer}
	<Countdown
		expiresAt={payment.expires_at}
		label={kind === 'qris' ? 'Scan within' : 'Pay within'}
	/>
{:else if !overdue}
	<PayBefore expiresAt={payment.expires_at} />
{/if}
{#if kind === 'redirect' && payment.items.length > 0}
	<BreakdownCard
		title="Order summary"
		rows={payment.items.map((item) => ({
			label: `${item.name} × ${item.quantity}`,
			value: formatMoney(item.price * item.quantity, payment.currency)
		}))}
		total={{ label: 'Total', value: formatMoney(payment.amount, payment.currency) }}
	/>
{/if}
