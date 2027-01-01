<script lang="ts">
	/* Square tile with a short mark or an icon: a provider, or QRIS. `morph` as in BankTile. */
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils';

	let {
		tone = 'quiet',
		morph = false,
		children
	}: { tone?: 'quiet' | 'primary'; morph?: boolean; children: Snippet } = $props();
</script>

<span
	class={cn(
		'flex size-11 shrink-0 items-center justify-center rounded-md text-label font-semibold',
		tone === 'primary' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-foreground',
		morph && 'snap-vt-method'
	)}
	aria-hidden="true"
>
	{@render children()}
</span>
