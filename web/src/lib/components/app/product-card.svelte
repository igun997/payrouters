<script lang="ts">
	/**
	 * One product: identity and actions on top, then what it is wired to (the webhook URL and the
	 * payment options, with a button to edit them where they are shown), then the API keys as a
	 * disclosure (the table is `ApiKeyTable`), so keys stay with their product. Rotating the secret
	 * and archiving are rare and disruptive, so they sit in the overflow menu.
	 * From lg the identity and the actions share a row and the details sit in two columns; below lg
	 * everything is one column: identity, details, keys box, then Edit / API keys.
	 */
	import type { ApiKey, Product } from '#lib/api/types';
	import ApiKeyTable from '#lib/components/app/api-key-table.svelte';
	import OverflowMenu, { type MenuItem } from '#lib/components/app/overflow-menu.svelte';
	import PaymentOptionsSummary from '#lib/components/app/payment-options-summary.svelte';
	import { Button } from '#lib/components/ui/button';
	import Archive from '@lucide/svelte/icons/archive';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import KeyRound from '@lucide/svelte/icons/key-round';
	import Pencil from '@lucide/svelte/icons/pencil';
	import RotateCw from '@lucide/svelte/icons/rotate-cw';
	import Wallet from '@lucide/svelte/icons/wallet';
	import { cn } from '#lib/utils';
	import { keyDate } from '#lib/key-format';
	import { IsMobile } from '#lib/hooks/is-mobile.svelte';

	let {
		product,
		providerLabel,
		providers,
		methods,
		expanded,
		onToggle,
		onEdit,
		onPaymentOptions,
		onRotate,
		onArchive,
		onCreateKey,
		onRevoke
	}: {
		product: Product;
		/** Human label of the default provider; null when the product has none. */
		providerLabel: string | null;
		/** Provider id → label, for the payment options. */
		providers: Record<string, string>;
		/** Method code → label, for the payment options. */
		methods: Record<string, string>;
		expanded: boolean;
		onToggle: () => void;
		onEdit: () => void;
		onPaymentOptions: () => void;
		onRotate: () => void;
		onArchive: () => void;
		onCreateKey: () => void;
		onRevoke: (key: ApiKey) => void;
	} = $props();

	// At 320 the keys are always listed (design); from 360 up they sit behind the disclosure.
	const tiny = new IsMobile(360);
	const open = $derived(expanded || tiny.current);
	const initials = $derived(
		product.name
			.split(/\s+/)
			.map((w) => w[0])
			.join('')
			.slice(0, 2)
			.toUpperCase()
	);
	/** Active keys per mode, e.g. "1 sandbox, 1 live": shows at a glance if a product can go live. */
	const keySummary = $derived.by(() => {
		const active = product.api_keys.filter((k) => !k.revoked_at);
		if (active.length === 0) return 'None active';
		const live = active.filter((k) => k.mode === 'live').length;
		const parts = [];
		if (active.length > live) parts.push(`${active.length - live} sandbox`);
		if (live > 0) parts.push(`${live} live`);
		return parts.join(', ');
	});
	const keysId = $derived(`product-${product.id}-keys`);
	const configured = $derived(product.payment_options.length > 0);

	const menuItems = $derived<MenuItem[]>([
		{ label: 'Edit', icon: Pencil, onselect: onEdit },
		{ label: 'Payment options', icon: Wallet, onselect: onPaymentOptions },
		{ label: 'Rotate secret', icon: RotateCw, onselect: onRotate },
		{ label: 'Archive product', icon: Archive, destructive: true, onselect: onArchive }
	]);
</script>

<!-- Below lg the card is one column: identity, details, keys box, then Edit / API keys (design order). -->
<article
	class="rounded-lg border bg-card max-lg:flex max-lg:flex-col max-lg:gap-4 max-lg:p-card"
	data-testid="product-row"
	data-product-slug={product.slug}
>
	<div
		class="flex flex-col gap-4 p-card max-lg:contents lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-6"
	>
		<div class="flex min-w-0 items-center gap-3 max-lg:order-1">
			<span
				class="flex size-11 shrink-0 items-center justify-center rounded-md bg-secondary text-label text-foreground"
				aria-hidden="true"
			>
				{initials}
			</span>
			<div class="flex min-w-0 flex-col gap-0.5">
				<h2 class="min-w-0 text-card-title break-words text-foreground">{product.name}</h2>
				<span class="min-w-0 font-mono text-helper break-all text-muted-foreground">
					{product.slug}
				</span>
			</div>
		</div>

		<div
			class="grid min-w-0 gap-4 max-lg:order-1 lg:col-span-2 lg:row-start-2 lg:grid-cols-2 lg:gap-8"
		>
			<div class="flex min-w-0 flex-col gap-1">
				<span class="text-helper text-muted-foreground">Webhook URL</span>
				{#if product.webhook_url}
					<span class="text-mono-id font-mono break-all text-foreground">
						{product.webhook_url}
					</span>
				{:else}
					<span class="text-body text-muted-foreground">Not set. Deliveries are skipped.</span>
				{/if}
			</div>
			<div
				class="flex min-w-0 items-start justify-between gap-3"
				data-testid="product-payment-options"
			>
				<div class="flex min-w-0 flex-1 flex-col gap-1">
					<span class="text-helper text-muted-foreground">Payment options</span>
					<PaymentOptionsSummary
						options={product.payment_options}
						{providers}
						{methods}
						defaultLabel={providerLabel}
					/>
				</div>
				<Button
					variant="outline"
					size="sm"
					onclick={onPaymentOptions}
					aria-label="{configured ? 'Manage' : 'Set up'} payment options of {product.name}"
				>
					<Wallet data-icon="inline-start" />
					{configured ? 'Manage' : 'Set up'}
				</Button>
			</div>
			<div class="flex items-center justify-between gap-3 text-body lg:hidden">
				<span class="text-muted-foreground">Created</span>
				<span class="tabular font-semibold">{keyDate(product.created_at)}</span>
			</div>
		</div>

		<div
			class="flex flex-wrap items-center gap-2 max-lg:order-3 max-lg:grid max-lg:grid-cols-[1fr_1fr_auto] max-xs:grid-cols-[1fr_auto] lg:col-start-2 lg:row-start-1 lg:flex-nowrap"
		>
			<Button variant="outline" onclick={onEdit} aria-label="Edit {product.name}">
				<Pencil data-icon="inline-start" />
				Edit
			</Button>
			<Button
				variant="outline"
				class="max-xs:hidden lg:hidden"
				onclick={onToggle}
				aria-label="Toggle API keys of {product.name}"
				aria-expanded={open}
			>
				<KeyRound data-icon="inline-start" />
				API keys
			</Button>
			<OverflowMenu
				label="More actions for {product.name}"
				items={menuItems}
				testid="product-menu"
			/>
		</div>
	</div>

	<div class="border-t max-lg:order-2 max-lg:rounded-md max-lg:border-t-0 max-lg:bg-secondary">
		<button
			type="button"
			class="flex min-h-touch w-full items-center justify-between gap-3 px-card py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-lg:px-3"
			aria-expanded={open}
			aria-controls={keysId}
			onclick={onToggle}
		>
			<span class="text-label text-foreground">API keys</span>
			<span class="flex items-center gap-2 text-helper text-muted-foreground">
				{keySummary}
				<ChevronDown class={cn('size-4 transition-transform', open && 'rotate-180')} />
			</span>
		</button>
		{#if open}
			<div id={keysId} class="px-card pb-card max-lg:bg-card max-lg:px-3 max-lg:pb-3">
				<ApiKeyTable keys={product.api_keys} onCreate={onCreateKey} {onRevoke} />
			</div>
		{/if}
	</div>
</article>
