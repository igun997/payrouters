<script lang="ts">
	/* QRIS in the choose-how-to-pay list. Banks are MethodTile. */
	import QrCode from '@lucide/svelte/icons/qr-code';
	import MarkTile from './mark-tile.svelte';
	import PayRow from './pay-row.svelte';
	import { methodShortName } from './method-meta';
	import type { Method, SnapMethod } from '#lib/api/types';

	let {
		method,
		state = 'idle',
		disabled = false,
		onpick
	}: {
		method: SnapMethod;
		state?: 'idle' | 'connecting' | 'error';
		/** Another row is starting; this one cannot be tapped. */
		disabled?: boolean;
		onpick: (code: Method) => void;
	} = $props();

	const sub = $derived.by(() => {
		if (state === 'connecting') return `Connecting to ${methodShortName(method.code)}…`;
		if (state === 'error') return 'Could not start this payment. Try again.';
		return 'Any e-wallet or m-banking app';
	});
</script>

<PayRow
	testid={`snap-method-${method.code}`}
	{state}
	{disabled}
	title={method.label}
	{sub}
	onclick={() => onpick(method.code)}
>
	{#snippet leading()}
		<MarkTile tone="primary" morph={state === 'connecting'}><QrCode class="size-5" /></MarkTile>
	{/snippet}
</PayRow>
