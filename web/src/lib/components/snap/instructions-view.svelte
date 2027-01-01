<script lang="ts">
	/*
	 * A pending payment with a method chosen: the instructions for that method, then the live
	 * waiting line. Chooses the variant from `instructions.type` (plus the Mandiri biller code and
	 * the IDRX breakdown). The amount and the time left are in OrderSummary.
	 */
	import MandiriBill from './mandiri-bill.svelte';
	import QrisInstructions from './qris-instructions.svelte';
	import RedirectPanel from './redirect-panel.svelte';
	import SimulatorBox from './simulator-box.svelte';
	import StatusLine from './status-line.svelte';
	import VaInstructions from './va-instructions.svelte';
	import { providerMark } from '#lib/admin-view';
	import { PROVIDER_LABEL } from '#lib/format';
	import type { Instructions, SimulateOutcome, SnapPayment } from '#lib/api/types';

	let {
		payment,
		instructions,
		allowSimulate,
		simulating,
		autoRedirect = true,
		onsimulate
	}: {
		payment: SnapPayment;
		instructions: Instructions;
		allowSimulate: boolean;
		simulating: boolean;
		autoRedirect?: boolean;
		onsimulate: (outcome: SimulateOutcome) => void;
	} = $props();

	const total = $derived(payment.payable_amount ?? payment.amount);
	// IDRX: the provider adds a fee on top of the minted amount, so the customer pays more than `amount`.
	const breakdown = $derived(
		payment.payable_amount != null && payment.payable_amount > payment.amount
	);
</script>

<div class="flex flex-1 flex-col gap-6" data-testid="snap-instructions">
	{#if instructions.type === 'redirect'}
		<RedirectPanel
			url={instructions.url}
			providerLabel={PROVIDER_LABEL[payment.provider] ?? payment.provider}
			mark={providerMark(payment.provider)}
			amount={payment.amount}
			currency={payment.currency}
			charge={payment.charge}
			auto={autoRedirect}
		/>
	{:else}
		{#if instructions.type === 'qris'}
			<QrisInstructions {payment} {instructions} />
		{:else if instructions.biller_code}
			<MandiriBill {total} currency={payment.currency} {instructions} />
		{:else}
			<VaInstructions {payment} {instructions} {breakdown} />
		{/if}
		{#if allowSimulate}
			<SimulatorBox busy={simulating} {onsimulate} />
		{/if}
		<StatusLine title="Waiting for payment" hint="Updates automatically" />
	{/if}
</div>
