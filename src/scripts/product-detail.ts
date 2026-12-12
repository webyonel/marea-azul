import { syncAppearance } from './sync-appearance';
import { reportAppError } from '../lib/app-errors';

const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

declare global {
	interface Window {
		mareaReportAppError: typeof reportAppError;
	}
}

window.mareaReportAppError = reportAppError;

await syncAppearance();
try {
	await import(/* @vite-ignore */ new URL(`${baseUrl}media/producto.js`, window.location.origin).href);
} catch (error) {
	reportAppError('Detalle del producto', error, 'No se pudo cargar la información del producto.');
	const info = document.querySelector<HTMLElement>('.product-detail-info');
	if (info) info.textContent = 'No se pudo cargar este producto. Recarga la página para volver a intentarlo.';
	document.querySelector('.product-detail-info')?.setAttribute('aria-busy', 'false');
	document.querySelector('#product-photo-loading')?.setAttribute('hidden', '');
	document.querySelector('#product-photo-error')?.removeAttribute('hidden');
	document.querySelector('#product-photo-frame')?.setAttribute('aria-busy', 'false');
}
