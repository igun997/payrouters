<script lang="ts">
	// Overview answers three questions in order: how much came in, is anything broken, what just
	// happened. Money sits in one card, problems next to it, the latest payments below.
	import { resolve } from '$app/paths';
	import { adminApi, type PaymentsQuery, type StatsQuery } from '#lib/api/admin';
	import type {
		AdminPayment,
		BreakdownRow,
		Meta,
		Page,
		StatsSummary,
		TimeseriesPoint
	} from '#lib/api/types';
	import { loadAttention, type AttentionItem } from '#lib/attention';
	import { Resource } from '#lib/state/resource.svelte';
	import { prefs } from '#lib/state/prefs.svelte';
	import { shell } from '#lib/state/shell.svelte';
	import { loadMeta, methodLabels, providerLabels } from '#lib/state/catalog.svelte';
	import { Skeleton } from '#lib/components/ui/skeleton';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import PerformanceCard from '#lib/components/app/performance-card.svelte';
	import AttentionCard from '#lib/components/app/attention-card.svelte';
	import BarList from '#lib/components/app/bar-list.svelte';
	import PaymentList from '#lib/components/app/payment-list.svelte';
	import DateRangeFilter from '#lib/components/app/date-range-filter.svelte';
	import ErrorAlert from '#lib/components/app/error-alert.svelte';
	import { formatRatio, inclusiveDays, rangeLabel, shareOf } from '#lib/admin-view';
	import { formatInt, formatMoney, PROVIDER_LABEL } from '#lib/format';

	const RECENT = 5;

	const meta = new Resource<Meta>();
	const summary = new Resource<StatsSummary>();
	const series = new Resource<TimeseriesPoint[]>();
	const byProvider = new Resource<BreakdownRow[]>();
	const recent = new Resource<Page<AdminPayment>>();
	const attention = new Resource<AttentionItem[]>();

	const currency = $derived(prefs.currency);
	const query = $derived<StatsQuery>({
		mode: prefs.mode,
		currency,
		from: shell.range.from,
		to: shell.range.to
	});

	function load(q: StatsQuery) {
		const recentQuery: PaymentsQuery = { mode: q.mode, from: q.from, to: q.to, limit: RECENT };
		void summary.load(() => adminApi.statsSummary(q));
		void series.load(() => adminApi.statsTimeseries(q).then((r) => r.data));
		void byProvider.load(() => adminApi.statsBreakdown('provider', q).then((r) => r.data));
		void recent.load(() => adminApi.listPayments(recentQuery));
	}

	$effect(() => {
		void meta.load(loadMeta);
	});
	$effect(() => {
		load(query);
	});
	// Independent of the date range and currency, so changing those does not check again.
	$effect(() => {
		const mode = prefs.mode;
		void attention.load(() => loadAttention(mode));
	});

	function reload() {
		load(query);
		void attention.load(() => loadAttention(prefs.mode));
	}

	const providerName = $derived({ ...PROVIDER_LABEL, ...providerLabels(meta.data) });
	const methodName = $derived(methodLabels(meta.data));
	const rangeText = $derived(rangeLabel(shell.range.from, shell.range.to));

	const providerRows = $derived.by(() => {
		const rows = byProvider.data ?? [];
		const total = rows.reduce((sum, r) => sum + r.gross, 0);
		return rows.map((r) => {
			const share = shareOf(r.gross, total);
			return {
				key: r.key,
				label: providerName[r.key] ?? r.label,
				provider: r.key,
				amount: r.gross,
				share,
				detail: `${formatRatio(share)} · ${formatInt(r.paid)} payments`
			};
		});
	});
</script>

<PageHeader
	title="Overview"
	description={`What came in, in ${prefs.mode === 'live' ? 'live' : 'sandbox'} mode. Days follow Asia/Jakarta.`}
	rangeControl
/>

<div class="md:hidden">
	<DateRangeFilter variant="segmented" />
</div>

<ErrorAlert
	subject="the overview"
	error={summary.error ?? series.error ?? byProvider.error ?? recent.error ?? attention.error}
	onretry={reload}
/>

<!-- Reading order is money, problems, latest payments; from xl the problems sit in a side column. -->
<div
	class="grid items-start gap-section xl:grid-cols-[minmax(0,1fr)_380px] xl:grid-rows-[auto_1fr]"
>
	<PerformanceCard
		summary={summary.data}
		series={series.data}
		{currency}
		days={inclusiveDays(shell.range.from, shell.range.to)}
		from={shell.range.from}
		to={shell.range.to}
	/>

	<div class="flex min-w-0 flex-col gap-section xl:col-start-2 xl:row-span-2 xl:row-start-1">
		<AttentionCard items={attention.data} failed={attention.error !== null} />

		<section
			class="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-card p-card"
			data-testid="provider-card"
		>
			<div class="flex items-baseline justify-between gap-3">
				<h2 class="text-card-title">By provider</h2>
				<p class="text-helper text-muted-foreground">Share of gross</p>
			</div>
			{#if byProvider.loading && !byProvider.data}
				<div class="flex flex-col gap-3">
					<Skeleton class="h-12 w-full" />
					<Skeleton class="h-12 w-full" />
				</div>
			{:else}
				<BarList
					rows={providerRows}
					format={(value: number) => formatMoney(value, currency)}
					empty="No provider activity in this range."
				/>
			{/if}
		</section>
	</div>

	<section
		class="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card"
		data-testid="recent-section"
	>
		<div class="flex items-center justify-between gap-3 px-card py-1">
			<h2 class="text-card-title">Recent payments</h2>
			<a
				href={resolve('/(admin)/payments')}
				class="inline-flex min-h-touch items-center gap-1 text-label underline-offset-4 hover:underline"
			>
				View all
				<ChevronRight class="size-4" aria-hidden="true" />
			</a>
		</div>
		<PaymentList
			payments={recent.data?.data ?? []}
			loading={(recent.loading && !recent.data) || (meta.loading && !meta.data)}
			variant="recent"
			bare
			providerLabels={providerName}
			methodLabels={methodName}
			testid="recent-payments-list"
		>
			{#snippet empty()}
				<div class="flex flex-col items-center gap-1 px-card py-10 text-center">
					<p class="text-card-title">No payments in this range</p>
					<p class="text-body text-muted-foreground">Payments in {rangeText} appear here.</p>
				</div>
			{/snippet}
		</PaymentList>
	</section>
</div>
