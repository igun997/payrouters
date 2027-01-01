<script lang="ts">
	/*
	 * Customer payment page. The URL token is the capability; no login. State comes from
	 * GET /snap/api/:token: polled every 3 s while pending, paused while the tab is hidden, and
	 * refreshed as soon as the tab is visible again.
	 */
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import { toast } from 'svelte-sonner';
	import { snapApi } from '#lib/api/snap';
	import { ApiError, errorMessage } from '#lib/api/client';
	import type { PayChoice, SimulateOutcome, SnapState } from '#lib/api/types';
	import { Button } from '#lib/components/ui/button';
	import { Skeleton } from '#lib/components/ui/skeleton';
	import InstructionsView from '#lib/components/snap/instructions-view.svelte';
	import MethodPicker from '#lib/components/snap/method-picker.svelte';
	import { choiceKey } from '#lib/components/snap/method-meta';
	import OrderSummary from '#lib/components/snap/order-summary.svelte';
	import PaymentResult from '#lib/components/snap/payment-result.svelte';
	import ResultHero from '#lib/components/snap/result-hero.svelte';
	import RestartPanel from '#lib/components/snap/restart-panel.svelte';
	import Unlink from '@lucide/svelte/icons/unlink';
	import SnapShell from '#lib/components/snap/snap-shell.svelte';
	import { safeHttpUrl } from '#lib/url';

	const POLL_MS = 3000;

	const token = $derived(page.params.token ?? '');

	let snap = $state<SnapState | null>(null);
	let notFound = $state(false);
	let loadError = $state<string | null>(null);
	let visible = $state(true);
	// Key of the choice whose request is in flight or refused (see choiceKey).
	let connecting = $state<string | null>(null);
	let failed = $state<{ key: string; message: string } | null>(null);
	let simulating = $state(false);
	let restarting = $state(false);
	// Every request takes a number; a response is applied only if no newer request started after it.
	// That keeps a slow poll from overwriting the result of a pay or simulate call.
	let latest = 0;

	const payment = $derived(snap?.payment ?? null);
	const pending = $derived(payment?.status === 'pending');
	const merchant = $derived(snap?.merchant_name ?? null);
	const backUrl = $derived(safeHttpUrl(payment?.return_url ?? null));
	const canRestart = $derived(snap?.can_restart ?? false);
	const loading = $derived(!snap && !notFound && !loadError);

	/** The step the customer is on. Polls that do not change it must not move the page. */
	function stepOf(state: SnapState | null): string {
		if (!state) return 'loading';
		if (state.payment.status !== 'pending') return state.payment.status;
		if (state.can_restart) return 'restart';
		return state.payment.instructions?.type ?? 'choose';
	}

	/**
	 * Shows a new state. A change of step runs as a view transition: the amount and the logo of the
	 * chosen method travel to their new place (see `snap-vt-*` in layout.css). Resolves once the new
	 * state is in the DOM; the motion itself is not waited for.
	 */
	async function show(next: SnapState) {
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (stepOf(snap) === stepOf(next) || still || !document.startViewTransition) {
			snap = next;
			return;
		}
		const transition = document.startViewTransition(async () => {
			snap = next;
			await tick();
		});
		// Skipped (hidden tab, or a newer step): the state is applied all the same.
		transition.ready.catch(() => {});
		await transition.updateCallbackDone;
	}

	async function load(current: string, silent: boolean) {
		const seq = ++latest;
		try {
			const next = await snapApi.get(current);
			if (seq !== latest) return;
			notFound = false;
			loadError = null;
			await show(next);
		} catch (error) {
			if (seq !== latest) return;
			if (error instanceof ApiError && error.status === 404) {
				notFound = true;
				snap = null;
			} else if (!silent || !snap) {
				loadError = errorMessage(error);
			}
		}
	}

	// New token: reset everything and load the payment.
	$effect(() => {
		const current = token;
		snap = null;
		notFound = false;
		loadError = null;
		connecting = null;
		failed = null;
		void load(current, false);
	});

	// Poll while pending and visible. Terminal statuses stop the timer.
	$effect(() => {
		if (!pending || !visible) return;
		const current = token;
		const timer = setInterval(() => void load(current, true), POLL_MS);
		return () => clearInterval(timer);
	});

	onMount(() => {
		const onVisibilityChange = () => {
			visible = document.visibilityState === 'visible';
			if (visible) void load(token, true);
		};
		visible = document.visibilityState === 'visible';
		document.addEventListener('visibilitychange', onVisibilityChange);
		return () => document.removeEventListener('visibilitychange', onVisibilityChange);
	});

	async function pay(choice: PayChoice) {
		if (connecting) return;
		const key = choiceKey(choice);
		connecting = key;
		failed = null;
		const seq = ++latest;
		try {
			const next = await snapApi.pay(token, choice);
			if (seq === latest) await show(next);
		} catch (error) {
			const message = errorMessage(error);
			failed = { key, message };
			toast.error(message);
			// Another tab may already have chosen a method (409): show what the server holds now.
			await load(token, true);
		} finally {
			connecting = null;
		}
	}

	async function restart() {
		if (restarting) return;
		restarting = true;
		failed = null;
		const seq = ++latest;
		try {
			const next = await snapApi.restart(token);
			if (seq === latest) await show(next);
		} catch (error) {
			toast.error(errorMessage(error));
			// Another tab may have started it over, or it was paid meanwhile: show what the server holds.
			await load(token, true);
		} finally {
			restarting = false;
		}
	}

	async function simulate(outcome: SimulateOutcome) {
		simulating = true;
		const seq = ++latest;
		try {
			const next = await snapApi.simulate(token, outcome);
			if (seq === latest) await show(next);
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			simulating = false;
		}
	}
</script>

<svelte:head>
	<title>{payment ? `Pay ${payment.order_id}` : 'Payment'} | PayRouters</title>
	<meta name="robots" content="noindex" />
	<meta name="theme-color" content="#0b3b2e" />
</svelte:head>

{#snippet order()}
	{#if payment}
		<OrderSummary {payment} overdue={canRestart} />
	{:else}
		<Skeleton class="h-4 w-24" />
		<Skeleton class="h-11 w-56" />
		<Skeleton class="h-4 w-48" />
	{/if}
{/snippet}

<SnapShell
	{merchant}
	livemode={payment?.livemode ?? null}
	{backUrl}
	{loading}
	order={loading || pending ? order : undefined}
>
	<div class="snap-vt-step flex flex-1 flex-col" data-testid="page-snap" data-step={stepOf(snap)}>
		{#if notFound}
			<ResultHero
				tone="neutral"
				title="This payment link is not valid"
				detail="The link may have expired, been replaced or been mistyped. Ask the merchant for a new payment link."
				status="not_found"
				icon={Unlink}
			/>
		{:else if loadError && !snap}
			<div class="flex flex-col gap-7">
				<ResultHero
					tone="neutral"
					title="Could not load this payment"
					detail={loadError}
					status="error"
				/>
				<div class="rounded-xl bg-background p-card">
					<Button size="lg" class="w-full" onclick={() => load(token, false)}>Try again</Button>
				</div>
			</div>
		{:else if !snap || !payment}
			<div class="flex flex-col gap-6" data-testid="snap-loading" role="status" aria-busy="true">
				<span class="sr-only">Loading payment</span>
				<div class="flex flex-col gap-2">
					<Skeleton class="h-6 w-48" />
					<Skeleton class="h-4 w-64" />
				</div>
				<Skeleton class="h-[74px] w-full rounded-lg" />
				<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
					{#each [0, 1, 2, 3] as tile (tile)}
						<Skeleton class="h-[114px] w-full rounded-lg" />
					{/each}
				</div>
			</div>
		{:else if pending && canRestart}
			<RestartPanel
				title={Date.parse(payment.expires_at) <= Date.now()
					? 'This payment ran out of time'
					: 'Your payment has not been started'}
				detail={Date.parse(payment.expires_at) <= Date.now()
					? 'The time to pay ended. Only start again if you have not already paid.'
					: 'Start it to continue to the payment page.'}
				{restarting}
				onrestart={restart}
			/>
		{:else if pending && payment.instructions}
			<InstructionsView
				{payment}
				instructions={payment.instructions}
				allowSimulate={snap.allow_simulate}
				{simulating}
				autoRedirect={!page.url.searchParams.has('paused')}
				onsimulate={simulate}
			/>
		{:else if pending}
			<MethodPicker
				methods={snap.methods}
				checkouts={snap.checkouts}
				{connecting}
				{failed}
				onpick={pay}
			/>
		{:else}
			<PaymentResult
				{payment}
				merchantName={merchant ?? ''}
				restartable={canRestart}
				actions={canRestart ? again : undefined}
			/>
		{/if}
	</div>
</SnapShell>

{#snippet again()}
	<RestartPanel
		title="Pay this order again"
		detail="This payment ran out of time. Start it again and choose how to pay. Only do this if you have not already paid."
		{restarting}
		onrestart={restart}
	/>
{/snippet}
