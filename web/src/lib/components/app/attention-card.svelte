<script lang="ts">
	// "Needs attention" on the Overview: each row names a problem, says what it means and opens the
	// page (already filtered) where it is fixed. Always rendered, so nothing jumps when it loads.
	import type { AttentionItem } from '#lib/attention';
	import { Skeleton } from '#lib/components/ui/skeleton';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';

	let { items, failed = false }: { items: AttentionItem[] | undefined; failed?: boolean } =
		$props();
</script>

<section
	class="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card"
	data-testid="attention-card"
	aria-busy={!items && !failed}
>
	<div class="flex items-baseline justify-between gap-3 px-card pt-card pb-3">
		<h2 class="text-card-title">Needs attention</h2>
		<span class="text-helper text-muted-foreground">Last 7 days</span>
	</div>
	{#if failed}
		<p class="px-card pb-card text-body text-muted-foreground">Could not check right now.</p>
	{:else if !items}
		<!-- Two rows at the height of real ones, so the cards below move as little as possible. -->
		{#each [0, 1] as i (i)}
			<div class="flex h-[83px] flex-col gap-2 border-t border-border px-card py-3.5">
				<Skeleton class="h-4 w-48" />
				<Skeleton class="h-3.5 w-full" />
				<Skeleton class="h-3.5 w-24" />
			</div>
		{/each}
	{:else if items.length === 0}
		<p
			class="flex items-center gap-2.5 px-card pb-card text-body text-muted-foreground"
			data-testid="attention-clear"
		>
			<CircleCheck class="size-5 shrink-0 text-success-foreground" aria-hidden="true" />
			Nothing. Webhooks and accounts are working.
		</p>
	{:else}
		<ul class="flex flex-col">
			<!-- eslint-disable svelte/no-navigation-without-resolve -- hrefs come from attention.ts, already resolved -->
			{#each items as item (item.key)}
				<li class="border-t border-border">
					<a
						href={item.href}
						class="flex min-h-touch items-start gap-2.5 px-card py-3 transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset"
						data-testid="attention-item"
						data-key={item.key}
					>
						{#if item.tone === 'failed'}
							<CircleAlert
								class="mt-0.5 size-4 shrink-0 text-failed-foreground"
								aria-hidden="true"
							/>
						{:else}
							<TriangleAlert
								class="mt-0.5 size-4 shrink-0 text-pending-foreground"
								aria-hidden="true"
							/>
						{/if}
						<span class="flex min-w-0 flex-1 flex-col gap-0.5">
							<span class="text-label text-foreground">{item.title}</span>
							<span class="text-helper text-muted-foreground">{item.detail}</span>
						</span>
						<ChevronRight class="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
					</a>
				</li>
			{/each}
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</ul>
	{/if}
</section>
