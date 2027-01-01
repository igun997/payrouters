<script lang="ts">
	/*
	 * Customer page frame. The order sits on a deep green ground; what to do next sits on a light
	 * sheet over it. With `order` the sheet covers the rest of the page (rounded top on phones and
	 * tablets, a pane on the right from lg, where the order stays in view). Without `order` (results,
	 * errors) `children` is a centred column on the ground and brings its own card.
	 * The customer knows the merchant, not PayRouters, so the merchant leads and PayRouters signs the
	 * footer. `livemode` null (unknown, e.g. not found) hides the Sandbox badge and the merchant name.
	 */
	import type { Snippet } from 'svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Lock from '@lucide/svelte/icons/lock';
	import BrandMark from '#lib/components/app/brand-mark.svelte';
	import Pill from '#lib/components/app/pill.svelte';
	import { Skeleton } from '#lib/components/ui/skeleton';
	import { navigateTo } from '#lib/url';
	import { cn } from '#lib/utils';

	let {
		merchant = null,
		livemode = null,
		backUrl = null,
		loading = false,
		order,
		children
	}: {
		merchant?: string | null;
		livemode?: boolean | null;
		/** Merchant return URL. When null the back control goes to the previous page. */
		backUrl?: string | null;
		/** True while the payment is being fetched: the app bar shows a name placeholder. */
		loading?: boolean;
		/** What is being paid: amount, order, deadline. */
		order?: Snippet;
		children: Snippet;
	} = $props();

	const sandbox = $derived(livemode === false);
</script>

{#snippet bar()}
	<header
		class="flex min-h-14 shrink-0 items-center gap-3 px-page pt-[max(8px,env(safe-area-inset-top))] pb-1 text-foreground"
	>
		<button
			type="button"
			aria-label={merchant && backUrl ? `Back to ${merchant}` : 'Go back'}
			onclick={() => (backUrl ? navigateTo(backUrl) : history.back())}
			class="-ml-2 flex size-control shrink-0 items-center justify-center rounded-full text-foreground transition-transform duration-150 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none active:scale-95 sm:hidden"
		>
			<ArrowLeft class="size-5" aria-hidden="true" />
		</button>
		{#if merchant}
			<span
				class="min-w-0 flex-1 text-card-title font-semibold break-words"
				data-testid="snap-merchant-bar"
			>
				{merchant}
			</span>
		{:else if loading}
			<Skeleton class="h-4 w-28" />
		{:else}
			<span class="flex min-w-0 flex-1 items-center gap-2 text-card-title font-bold">
				<BrandMark size={18} />
				PayRouters
			</span>
		{/if}
		{#if sandbox}<Pill tone="sandbox">Sandbox</Pill>{/if}
	</header>
{/snippet}

{#snippet signature(split = false)}
	<footer
		class={cn(
			'flex items-center justify-center gap-1.5 px-page pt-2 pb-[max(20px,env(safe-area-inset-bottom))] text-helper text-muted-foreground',
			split && 'lg:justify-start lg:pl-14'
		)}
	>
		<Lock class="size-3.5" aria-hidden="true" />
		<span>Secured by</span>
		<BrandMark size={14} class="text-foreground" />
		<span class="font-semibold text-foreground">PayRouters</span>
	</footer>
{/snippet}

{#if order}
	<div
		class="flex min-h-svh flex-col bg-ground lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
		data-testid="snap-shell"
	>
		<div class="snap-ground flex flex-col lg:sticky lg:top-0 lg:h-svh lg:overflow-y-auto">
			<div class="contents lg:ml-auto lg:flex lg:w-full lg:max-w-[460px] lg:flex-col lg:pt-4">
				{@render bar()}
				<section
					aria-label="Your order"
					class="mx-auto flex w-full flex-col gap-section px-page pt-3 pb-6 text-foreground sm:max-w-[528px] lg:max-w-none lg:pt-14"
				>
					{@render order()}
				</section>
			</div>
		</div>
		<div
			class="flex min-w-0 flex-1 flex-col rounded-t-[28px] bg-background lg:rounded-l-[32px] lg:rounded-tr-none"
		>
			<main
				class="mx-auto flex w-full flex-1 flex-col px-page pt-6 pb-4 sm:max-w-[528px] sm:pt-8 lg:mx-0 lg:max-w-[620px] lg:pt-16 lg:pl-14"
			>
				{@render children()}
			</main>
			{@render signature(true)}
		</div>
	</div>
{:else}
	<div class="flex min-h-svh flex-col bg-ground" data-testid="snap-shell">
		<div class="snap-ground">{@render bar()}</div>
		<main
			class="mx-auto flex w-full flex-1 flex-col justify-center px-page py-6 sm:max-w-[528px] sm:py-8"
		>
			{@render children()}
		</main>
		<div class="snap-ground">{@render signature()}</div>
	</div>
{/if}
