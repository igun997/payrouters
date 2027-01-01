<script lang="ts">
	// Overview headline: what was received (the one large figure), how it came about (gross, fees,
	// paid, conversion) and the same net amount per day. One card, one DOM for every width.
	import type { Currency, StatsSummary, TimeseriesPoint } from '#lib/api/types';
	import BarChart from './bar-chart.svelte';
	import CurrencyToggle from './currency-toggle.svelte';
	import { Skeleton } from '#lib/components/ui/skeleton';
	import { formatRatio, fullDay, shareOf, shortDay } from '#lib/admin-view';
	import { formatInt, formatMoney, percentChange } from '#lib/format';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import TrendingDown from '@lucide/svelte/icons/trending-down';
	import { cn } from '#lib/utils';

	let {
		summary,
		series,
		currency,
		days,
		from,
		to
	}: {
		summary: StatsSummary | undefined;
		series: TimeseriesPoint[] | undefined;
		currency: Currency;
		/** Length of the range, named in the comparison line. */
		days: number;
		from: string;
		to: string;
	} = $props();

	const signed = new Intl.NumberFormat('id-ID', {
		style: 'percent',
		signDisplay: 'exceptZero',
		maximumFractionDigits: 1
	});

	const money = (value: number) => formatMoney(value, currency);
	const closed = $derived(
		summary
			? summary.payments.paid +
					summary.payments.expired +
					summary.payments.failed +
					summary.payments.cancelled
			: 0
	);
	/** Relative change of net vs the previous equal-length range; null when not comparable. */
	const change = $derived.by(() => {
		if (!summary) return null;
		const now = summary.cash_in.net;
		const before = summary.previous.net;
		return now === 0 && before === 0 ? null : percentChange(now, before);
	});
	const up = $derived(change !== null && change >= 0);
	const peak = $derived(
		(series ?? []).reduce<TimeseriesPoint | null>(
			(best, p) => (p.net > 0 && (!best || p.net > best.net) ? p : best),
			null
		)
	);
	const chartData = $derived(
		(series ?? []).map((p) => ({
			label: shortDay(p.date),
			value: p.net,
			title: `${fullDay(p.date)}: ${formatInt(p.count)} paid, ${money(p.gross)} gross, ${money(p.net)} net`
		}))
	);
</script>

{#snippet metric(label: string, value: string, hint: string, testid: string)}
	<div class="flex min-w-0 flex-col gap-0.5" data-testid={testid}>
		<dt class="text-helper text-muted-foreground">{label}</dt>
		<dd class="flex min-w-0 flex-col gap-0.5">
			<span class="amount-box block text-card-title">
				<span class="tabular block whitespace-nowrap" class:amount-fit={value.length > 14}>
					{value}
				</span>
			</span>
			<span class="text-helper text-muted-foreground">{hint}</span>
		</dd>
	</div>
{/snippet}

<section
	class="flex min-w-0 flex-col gap-6 rounded-lg border border-border bg-card p-card"
	data-testid="performance-card"
>
	<div class="flex flex-col gap-1">
		<div class="flex items-center justify-between gap-3">
			<h2 class="text-label text-muted-foreground">Net received</h2>
			<CurrencyToggle />
		</div>
		<div class="flex min-w-0 flex-col gap-1" data-testid="kpi-net">
			{#if summary}
				<div class="amount-box text-amount-lg">
					<p
						class="tabular whitespace-nowrap"
						class:amount-fit={money(summary.cash_in.net).length > 12}
					>
						{money(summary.cash_in.net)}
					</p>
				</div>
				{#if change !== null}
					<p
						class={cn(
							'flex items-center gap-1.5 text-helper',
							up ? 'text-success-foreground' : 'text-failed-foreground'
						)}
					>
						{#if up}
							<TrendingUp class="size-3.5 shrink-0" aria-hidden="true" />
						{:else}
							<TrendingDown class="size-3.5 shrink-0" aria-hidden="true" />
						{/if}
						{signed.format(change)} vs previous {days} days
					</p>
				{:else}
					<p class="text-helper text-muted-foreground">
						{summary.payments.total === 0 ? 'No payments in this range' : 'After provider fees'}
					</p>
				{/if}
			{:else}
				<Skeleton class="h-10 w-56" />
				<Skeleton class="h-4 w-40" />
			{/if}
		</div>
	</div>

	{#if summary}
		<dl
			class="grid grid-cols-2 gap-x-4 gap-y-5 border-t border-border pt-5 lg:grid-cols-4"
			data-testid="stat-grid"
		>
			{@render metric(
				'Gross cash-in',
				money(summary.cash_in.gross),
				'Before provider fees',
				'kpi-gross'
			)}
			{@render metric(
				'Provider fees',
				money(summary.cash_in.fee),
				`${formatRatio(shareOf(summary.cash_in.fee, summary.cash_in.gross))} of gross`,
				'kpi-fees'
			)}
			{@render metric(
				'Conversion',
				closed > 0 ? formatRatio(summary.conversion_rate) : '—',
				`${formatInt(summary.payments.paid)} paid of ${formatInt(closed)} closed`,
				'kpi-conversion'
			)}
			{@render metric(
				'Waiting to be paid',
				formatInt(summary.payments.pending),
				`of ${formatInt(summary.payments.total)} created`,
				'kpi-pending'
			)}
		</dl>
	{:else}
		<div
			class="grid grid-cols-2 gap-x-4 gap-y-5 border-t border-border pt-5 lg:grid-cols-4"
			data-testid="overview-skeleton-stats"
		>
			{#each [0, 1, 2, 3] as i (i)}
				<div class="flex flex-col gap-1.5">
					<Skeleton class="h-4 w-20" />
					<Skeleton class="h-7 w-28" />
					<Skeleton class="h-3.5 w-24" />
				</div>
			{/each}
		</div>
	{/if}

	<div class="flex flex-col gap-2" data-testid="chart-card">
		<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
			<h3 class="text-label">Net received per day</h3>
			{#if peak}
				<p class="text-helper text-muted-foreground">
					Best day {shortDay(peak.date)}, {money(peak.net)}
				</p>
			{/if}
		</div>
		{#if series}
			<BarChart
				data={chartData}
				{currency}
				empty={`No cash-in between ${shortDay(from)} and ${shortDay(to)}`}
			/>
		{:else}
			<Skeleton class="mt-5 h-56 w-full" />
		{/if}
	</div>
</section>
