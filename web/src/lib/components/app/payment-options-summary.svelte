<script lang="ts">
	/**
	 * A product's payment options at a glance: one line per provider with what it serves as chips
	 * ("QRIS", "BCA VA", "Hosted checkout"). With nothing set it says which provider takes a payment
	 * that names none: the default provider, or the first enabled account when there is no default.
	 */
	import type { PaymentOption } from '#lib/api/types';
	import Pill from '#lib/components/app/pill.svelte';
	import { groupPaymentOptions } from '#lib/payment-options';

	let {
		options,
		providers,
		methods,
		defaultLabel
	}: {
		options: PaymentOption[];
		/** Provider id → label. */
		providers: Record<string, string>;
		/** Method code → label. */
		methods: Record<string, string>;
		/** Label of the product's default provider; null when it has none. */
		defaultLabel: string | null;
	} = $props();

	const groups = $derived(groupPaymentOptions(options, providers, methods));
</script>

{#if groups.length === 0}
	<div class="flex min-w-0 flex-col gap-0.5" data-testid="payment-options-single">
		<span class="text-body text-foreground">
			{defaultLabel ? `Everything through ${defaultLabel}` : 'First enabled provider'}
		</span>
		<span class="text-helper text-muted-foreground"> Unless the payment request names one. </span>
	</div>
{:else}
	<ul class="flex min-w-0 flex-col gap-2.5" data-testid="payment-options-groups">
		{#each groups as group (group.provider)}
			<li
				class="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3"
				data-testid="payment-options-group"
				data-provider={group.provider}
			>
				<span class="text-label break-words text-foreground sm:w-20 sm:shrink-0">
					{group.label}
				</span>
				<span class="flex min-w-0 flex-wrap gap-1.5">
					{#each group.items as item (item.key)}
						<Pill tone="neutral">{item.label}</Pill>
					{/each}
				</span>
			</li>
		{/each}
	</ul>
{/if}
