import type { Currency, Mode } from '#lib/api/types';

const MODE_KEY = 'payrouters.mode';
const CURRENCY_KEY = 'payrouters.currency';

function readMode(): Mode {
	if (typeof localStorage === 'undefined') return 'sandbox';
	return localStorage.getItem(MODE_KEY) === 'live' ? 'live' : 'sandbox';
}

/** Rupiah unless ringgit was picked. */
function readCurrency(): Currency {
	if (typeof localStorage === 'undefined') return 'IDR';
	return localStorage.getItem(CURRENCY_KEY) === 'MYR' ? 'MYR' : 'IDR';
}

/** Dashboard-wide preferences, persisted in localStorage. Sandbox and rupiah are the defaults. */
class Prefs {
	mode = $state<Mode>(readMode());
	/** The currency the money on the admin stats and cash-in pages is shown in. */
	currency = $state<Currency>(readCurrency());

	setMode(mode: Mode): void {
		this.mode = mode;
		if (typeof localStorage !== 'undefined') localStorage.setItem(MODE_KEY, mode);
	}

	setCurrency(currency: Currency): void {
		this.currency = currency;
		if (typeof localStorage !== 'undefined') localStorage.setItem(CURRENCY_KEY, currency);
	}
}

export const prefs = new Prefs();
