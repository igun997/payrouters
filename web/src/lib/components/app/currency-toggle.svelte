<script lang="ts">
	// IDR / MYR switch for the admin stats and cash-in pages. Like the mode switch it is a dashboard
	// preference (`prefs.currency`, kept in localStorage). Sums never mix currencies: a page asks the
	// API for one currency at a time.
	import * as ToggleGroup from '#lib/components/ui/toggle-group';
	import { prefs } from '#lib/state/prefs.svelte';

	function choose(value: string) {
		if (value !== 'IDR' && value !== 'MYR') return;
		if (value !== prefs.currency) prefs.setCurrency(value);
	}
</script>

<div class="inline-flex self-start" data-testid="currency-toggle">
	<ToggleGroup.Root
		type="single"
		variant="outline"
		size="sm"
		bind:value={() => prefs.currency, choose}
		aria-label="Currency"
		class="h-auto gap-1 rounded-full border-0 bg-secondary p-1 shadow-none"
	>
		<ToggleGroup.Item
			value="IDR"
			class="rounded-full! border-0 px-3 text-label font-semibold text-muted-foreground shadow-none data-[state=on]:bg-card! data-[state=on]:text-foreground data-[state=on]:shadow-sm"
		>
			IDR
		</ToggleGroup.Item>
		<ToggleGroup.Item
			value="MYR"
			class="rounded-full! border-0 px-3 text-label font-semibold text-muted-foreground shadow-none data-[state=on]:bg-card! data-[state=on]:text-foreground data-[state=on]:shadow-sm"
		>
			MYR
		</ToggleGroup.Item>
	</ToggleGroup.Root>
</div>
