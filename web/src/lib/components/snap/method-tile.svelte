<script lang="ts">
	/*
	 * One bank in the choose-how-to-pay grid: logo first, name under it. Same states as PayRow. The
	 * logo of the bank being started is a view-transition element, so it travels to the next step.
	 */
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import BankTile from './bank-tile.svelte';
	import { bankBadge } from './method-meta';
	import type { Method, SnapMethod } from '#lib/api/types';
	import { cn } from '#lib/utils';

	let {
		method,
		state = 'idle',
		disabled = false,
		wide = false,
		onpick
	}: {
		method: SnapMethod;
		state?: 'idle' | 'connecting' | 'error';
		/** Another choice is starting; this one cannot be tapped. */
		disabled?: boolean;
		/** Alone on its row of the two-column phone grid: logo and name side by side. */
		wide?: boolean;
		onpick: (code: Method) => void;
	} = $props();

	const SUFFIX = ' Virtual Account';
	const name = $derived(
		method.label.endsWith(SUFFIX) ? method.label.slice(0, -SUFFIX.length) : method.label
	);
	const sub = $derived.by(() => {
		if (state === 'connecting') return 'Connecting…';
		if (state === 'error') return 'Could not start this payment. Try again.';
		return name === method.label ? null : SUFFIX.trim();
	});
</script>

<button
	type="button"
	data-testid={`snap-method-${method.code}`}
	data-state={state}
	aria-busy={state === 'connecting'}
	{disabled}
	onclick={() => onpick(method.code)}
	class={cn(
		'snap-press flex h-full w-full flex-col items-start gap-3 rounded-lg border border-border bg-card p-3.5 text-left hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed',
		wide && 'max-sm:flex-row max-sm:items-center',
		state === 'connecting' && 'border-primary',
		disabled && state !== 'connecting' && 'opacity-60'
	)}
>
	<span class={cn('flex w-full items-start justify-between gap-2', wide && 'max-sm:w-auto')}>
		<BankTile
			text={bankBadge(method.code.replace(/^va_/, ''))}
			code={method.code}
			morph={state === 'connecting'}
		/>
		{#if state === 'connecting'}
			<LoaderCircle
				class="size-5 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
				aria-hidden="true"
			/>
		{:else if state === 'error'}
			<CircleAlert class="size-5 shrink-0 text-failed-foreground" aria-hidden="true" />
		{/if}
	</span>
	<span class="flex min-w-0 flex-col">
		<span class="text-card-title font-semibold break-words text-foreground">{name}</span>
		{#if sub}
			<span
				class={cn(
					'text-helper break-words',
					state === 'error' ? 'text-failed-foreground' : 'text-muted-foreground'
				)}
			>
				{sub}
			</span>
		{/if}
	</span>
</button>
