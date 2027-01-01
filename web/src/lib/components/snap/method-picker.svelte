<script lang="ts">
	/*
	 * Choose-how-to-pay state: QRIS first, then a grid of banks, then the provider's own checkout
	 * pages. The page owns the request; this only renders.
	 */
	import CheckoutRow from './checkout-row.svelte';
	import MethodRow from './method-row.svelte';
	import MethodTile from './method-tile.svelte';
	import { choiceKey } from './method-meta';
	import { cn } from '#lib/utils';
	import type { Method, PayChoice, Provider, SnapCheckout, SnapMethod } from '#lib/api/types';

	let {
		methods,
		checkouts,
		connecting,
		failed,
		onpick
	}: {
		methods: SnapMethod[];
		checkouts: SnapCheckout[];
		/** Key of the choice whose request is in flight (see choiceKey). */
		connecting: string | null;
		/** Last choice the provider refused to start, by its key. */
		failed: { key: string } | null;
		onpick: (choice: PayChoice) => void;
	} = $props();

	const qris = $derived(methods.filter((m) => m.group === 'qris'));
	const banks = $derived(methods.filter((m) => m.group === 'virtual_account'));

	function rowState(key: string) {
		if (connecting === key) return 'connecting' as const;
		if (failed?.key === key) return 'error' as const;
		return 'idle' as const;
	}
</script>

<section class="flex flex-col gap-6" data-testid="snap-methods">
	<header class="flex flex-col gap-1">
		<h1 class="text-page-title font-extrabold">Choose how to pay</h1>
		<p class="text-body text-muted-foreground">The account number or QR code comes next.</p>
	</header>

	{#if qris.length > 0}
		<div class="flex flex-col gap-2.5">
			<h2 class="text-label font-semibold text-muted-foreground">Scan to pay</h2>
			{#each qris as method (method.code)}
				<MethodRow
					{method}
					state={rowState(choiceKey({ method: method.code }))}
					disabled={connecting !== null}
					onpick={(code: Method) => onpick({ method: code })}
				/>
			{/each}
		</div>
	{/if}

	{#if banks.length > 0}
		<div class="flex flex-col gap-2.5">
			<h2 class="text-label font-semibold text-muted-foreground">Bank transfer</h2>
			<ul class={cn('grid grid-cols-2 gap-2.5', banks.length > 2 && 'sm:grid-cols-3')}>
				{#each banks as method, index (method.code)}
					<li class={cn('last:odd:col-span-2', banks.length > 2 && 'sm:last:odd:col-span-1')}>
						<MethodTile
							{method}
							wide={index === banks.length - 1 && index % 2 === 0}
							state={rowState(choiceKey({ method: method.code }))}
							disabled={connecting !== null}
							onpick={(code: Method) => onpick({ method: code })}
						/>
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	{#if checkouts.length > 0}
		<div class="flex flex-col gap-2.5" data-testid="snap-checkouts">
			<h2 class="text-label font-semibold text-muted-foreground">Other ways to pay</h2>
			<ul class="flex flex-col gap-2.5">
				{#each checkouts as checkout (checkout.provider)}
					<li>
						<CheckoutRow
							{checkout}
							state={rowState(choiceKey({ provider: checkout.provider }))}
							disabled={connecting !== null}
							onpick={(provider: Provider) => onpick({ provider })}
						/>
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	{#if methods.length === 0 && checkouts.length === 0}
		<p class="py-4 text-center text-body text-muted-foreground">
			No payment methods are available for this order right now.
		</p>
	{/if}
</section>
