<script lang="ts">
	/* Outcome header for terminal payments and load errors: halo icon, title, optional amount and detail. */
	import type { Snippet } from 'svelte';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import Clock from '@lucide/svelte/icons/clock';
	import Ban from '@lucide/svelte/icons/ban';

	import { cn } from '#lib/utils';

	type Tone = 'success' | 'expired' | 'failed' | 'cancelled' | 'neutral';

	let {
		tone,
		title,
		amount = null,
		detail = null,
		status,
		icon = null,
		children
	}: {
		tone: Tone;
		title: string;
		amount?: string | null;
		detail?: string | null;
		/** Value of data-status on the live region (payment status, or a page state such as `not_found`). */
		status: string;
		/** Replaces the tone's default icon, e.g. the unlink icon for a payment link that is not valid. */
		icon?: typeof CircleAlert | null;
		children?: Snippet;
	} = $props();

	// The hero sits on the ground, so the core carries the colour: solid signal for success.
	const tones = {
		success: { core: 'bg-signal text-inverse', icon: null },
		failed: { core: 'bg-failed text-failed-foreground', icon: CircleX },
		expired: { core: 'bg-expired text-expired-foreground', icon: Clock },
		cancelled: { core: 'bg-expired text-expired-foreground', icon: Ban },
		neutral: { core: 'bg-expired text-expired-foreground', icon: CircleAlert }
	} as const;

	const t = $derived(tones[tone]);
	const Icon = $derived(icon ?? t.icon);
</script>

<section
	data-testid="snap-status"
	data-status={status}
	role="status"
	aria-live="polite"
	class="snap-ground flex flex-col items-center gap-5 text-center text-foreground"
>
	<div class="flex size-24 items-center justify-center rounded-full bg-card">
		<div
			class={cn(
				'flex size-16 items-center justify-center rounded-full',
				t.core,
				tone === 'success' && 'snap-pop'
			)}
		>
			{#if Icon}
				<Icon class="size-8" aria-hidden="true" />
			{:else}
				<svg viewBox="0 0 24 24" class="size-9" fill="none" aria-hidden="true">
					<path
						class="snap-check"
						d="M5.5 12.5l4.2 4.2L18.5 8"
						pathLength="1"
						stroke="currentColor"
						stroke-width="2.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			{/if}
		</div>
	</div>
	<div class="flex flex-col items-center gap-1.5">
		<h1 class="text-result-title">{title}</h1>
		{#if amount}
			<div class="amount-box w-full text-stat">
				<p
					class="snap-vt-amount tabular mx-auto w-fit text-center font-bold whitespace-nowrap"
					class:amount-fit={amount.length > 12}
				>
					{amount}
				</p>
			</div>
		{/if}
		{#if detail}
			<p class="max-w-[30rem] text-body text-muted-foreground">{detail}</p>
		{/if}
	</div>
	{#if children}{@render children()}{/if}
</section>
