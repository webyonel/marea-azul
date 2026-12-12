import { cacheAppearance, fetchAppearance } from '../lib/supabase';
import { reportAppError } from '../lib/app-errors';

const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

export async function syncAppearance() {
	const settings = await fetchAppearance();
	if (settings) cacheAppearance(settings);

	try {
		await import(/* @vite-ignore */ new URL(`${baseUrl}media/site-settings.js`, window.location.origin).href);
	} catch (error) {
		reportAppError('Apariencia del sitio', error, 'No se pudieron aplicar los ajustes guardados.');
	}
}
