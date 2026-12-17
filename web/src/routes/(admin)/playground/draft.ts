import type { AdminCreatePaymentBody, Currency, Method, Mode, Provider } from '#lib/api/types';
import { formatMoney } from '#lib/format';
import { safeHttpUrl } from '#lib/url';

/**
 * The playground form. Money is kept as typed text so the input can format it as it is typed:
 * digits for IDR, ringgit with up to two decimals for MYR (sent as sen).
 */
export type PaymentDraft = {
	productId: string;
	currency: Currency;
	provider: Provider | '';
	checkout: 'snap' | 'provider';
	method: Method | '';
	/** Typed amount: whole rupiah for IDR, ringgit with up to two decimals for MYR. */
	amount: string;
	orderId: string;
	description: string;
	customerName: string;
	customerEmail: string;
	customerPhone: string;
	/** Seconds, digits only; empty uses the server default (24 h). */
	expiresIn: string;
	returnUrl: string;
	idrxWallet: string;
	/** Chain id as text; empty uses the IDRX account default. */
	idrxChain: '' | '8453';
};

export type DraftField = keyof PaymentDraft;
export type DraftErrors = Partial<Record<DraftField, string>>;

/** The smallest amount, in the smallest unit of the currency: 1 rupiah or 1 sen. */
export const MIN_AMOUNT = 1;
/** IDRX mints at least this many rupiah-equivalent units (api.md: IDRX amount min 20000). */
export const IDRX_MIN_AMOUNT = 20000;
export const MIN_EXPIRES_IN = 300;
export const ORDER_ID_MAX = 64;

/** The amount a new draft starts with for each currency (typed text, not units): Rp 150.000, RM 12.50. */
export const DEFAULT_AMOUNT: Record<Currency, string> = { IDR: '150000', MYR: '12.50' };

/** Providers that take ringgit. The API answers any other provider with `422 currency_unsupported`. */
const MYR_PROVIDERS: readonly Provider[] = ['paypal', 'mock'];

/** Whether a provider can take the currency. Rupiah has no restriction. */
export function providerTakes(provider: Provider, currency: Currency): boolean {
	return currency === 'IDR' || MYR_PROVIDERS.includes(provider);
}

const WALLET = /^0x[0-9a-fA-F]{40}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?\d{8,15}$/;

export function newOrderId(): string {
	return `PG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export function blankDraft(): PaymentDraft {
	return {
		productId: '',
		currency: 'IDR',
		provider: '',
		checkout: 'snap',
		method: '',
		amount: DEFAULT_AMOUNT.IDR,
		orderId: newOrderId(),
		description: '',
		customerName: '',
		customerEmail: '',
		customerPhone: '',
		expiresIn: '',
		returnUrl: '',
		idrxWallet: '',
		idrxChain: ''
	};
}

/** Keeps typed text to what the currency takes: digits, or digits and one point with two decimals. */
export function sanitizeAmountInput(text: string, currency: Currency): string {
	if (currency === 'IDR') return text.replace(/\D/g, '');
	const cleaned = text.replace(/[^\d.]/g, '');
	const point = cleaned.indexOf('.');
	if (point === -1) return cleaned;
	const decimals = cleaned
		.slice(point + 1)
		.replace(/\./g, '')
		.slice(0, 2);
	return `${cleaned.slice(0, point)}.${decimals}`;
}

/** Groups the integer digits: "150000" -> "150.000" (id-ID) or "1250" -> "1,250" (en-MY). */
function groupThousands(digits: string, separator: string): string {
	return digits.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/** Typed text to a grouped display string, e.g. "1250.5" -> "1,250.5" for MYR. */
export function formatAmountInput(text: string, currency: Currency): string {
	if (currency === 'IDR') return groupThousands(text, '.');
	const point = text.indexOf('.');
	if (point === -1) return groupThousands(text, ',');
	return `${groupThousands(text.slice(0, point), ',')}.${text.slice(point + 1)}`;
}

/**
 * The amount in the smallest unit of the draft's currency: rupiah, or sen. Parsed from the text
 * digit by digit, so 12.50 is exactly 1250 and no float error reaches the API.
 */
export function amountValue(draft: PaymentDraft): number {
	const text = draft.amount;
	if (text === '') return 0;
	if (draft.currency === 'IDR') return Number(text);
	const point = text.indexOf('.');
	const whole = point === -1 ? text : text.slice(0, point);
	const decimals = point === -1 ? '' : text.slice(point + 1);
	return Number(whole || '0') * 100 + Number(`${decimals}00`.slice(0, 2));
}

/** Client-side checks that mirror the API. Empty optional fields are not errors. */
export function validateDraft(draft: PaymentDraft): DraftErrors {
	const errors: DraftErrors = {};
	const amount = amountValue(draft);

	if (draft.productId === '') errors.productId = 'Choose a product';

	const orderId = draft.orderId.trim();
	if (orderId === '') errors.orderId = 'Enter an order ID';
	else if (orderId.length > ORDER_ID_MAX)
		errors.orderId = `Use ${ORDER_ID_MAX} characters or fewer`;

	if (amount < MIN_AMOUNT)
		errors.amount = `Enter an amount of at least ${formatMoney(MIN_AMOUNT, draft.currency)}`;
	else if (draft.provider === 'idrx' && amount < IDRX_MIN_AMOUNT)
		errors.amount = `IDRX mints at least ${formatMoney(IDRX_MIN_AMOUNT, 'IDR')}`;

	if (draft.customerEmail.trim() !== '' && !EMAIL.test(draft.customerEmail.trim()))
		errors.customerEmail = 'Enter a valid email address';

	if (draft.customerPhone.trim() !== '' && !PHONE.test(draft.customerPhone.replace(/[\s-]/g, '')))
		errors.customerPhone = 'Use digits with the country code, e.g. +628123456789';

	if (draft.expiresIn !== '' && Number(draft.expiresIn) < MIN_EXPIRES_IN)
		errors.expiresIn = `Enter at least ${MIN_EXPIRES_IN} seconds`;

	if (draft.returnUrl.trim() !== '' && safeHttpUrl(draft.returnUrl.trim()) === null)
		errors.returnUrl = 'Enter a full address starting with https://';

	if (
		draft.provider === 'idrx' &&
		draft.idrxWallet.trim() !== '' &&
		!WALLET.test(draft.idrxWallet.trim())
	)
		errors.idrxWallet = 'Enter a 0x wallet address, 42 characters';

	return errors;
}

const optional = (value: string): string | undefined => {
	const trimmed = value.trim();
	return trimmed === '' ? undefined : trimmed;
};

/** The POST /admin/payments body for a valid draft. */
export function buildPaymentBody(draft: PaymentDraft, mode: Mode): AdminCreatePaymentBody {
	const name = optional(draft.customerName);
	const email = optional(draft.customerEmail);
	const phone = optional(draft.customerPhone);
	const wallet = draft.provider === 'idrx' ? optional(draft.idrxWallet) : undefined;
	const chain =
		draft.provider === 'idrx' && draft.idrxChain !== '' ? Number(draft.idrxChain) : undefined;
	const expiresIn = optional(draft.expiresIn);

	return {
		product_id: draft.productId,
		mode,
		order_id: draft.orderId.trim(),
		amount: amountValue(draft),
		currency: draft.currency,
		provider: draft.provider === '' ? undefined : draft.provider,
		checkout: draft.checkout,
		method: draft.checkout === 'snap' && draft.method !== '' ? draft.method : undefined,
		description: optional(draft.description),
		customer: name || email || phone ? { name, email, phone } : undefined,
		expires_in: expiresIn === undefined ? undefined : Number(expiresIn),
		return_url: optional(draft.returnUrl),
		provider_options:
			wallet !== undefined || chain !== undefined
				? { destination_wallet_address: wallet, chain_id: chain }
				: undefined
	};
}
