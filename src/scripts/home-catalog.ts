import { fetchProducts, toLegacyProduct } from '../lib/supabase';
import { reportAppError } from '../lib/app-errors';
import { syncAppearance } from './sync-appearance';

const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

await syncAppearance();

const products = await fetchProducts('Catálogo de Inicio');

if (products) {
	localStorage.setItem('marea-products', JSON.stringify(products.map(toLegacyProduct)));
}

try {
	await import(/* @vite-ignore */ new URL(`${baseUrl}media/script.js`, window.location.origin).href);
} catch (error) {
	reportAppError('Catálogo de Inicio', error, 'No se pudo inicializar la vista de productos.');
	document.querySelector<HTMLElement>('#product-grid')!.textContent = 'No se pudo cargar el catálogo. Recarga la página para volver a intentarlo.';
}
