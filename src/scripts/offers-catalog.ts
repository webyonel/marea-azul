import { fetchProducts, toLegacyProduct } from '../lib/supabase';
import { reportAppError } from '../lib/app-errors';
import { syncAppearance } from './sync-appearance';

const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

const filters = document.querySelector<HTMLElement>('#offer-filters');
filters?.addEventListener('click', (event) => {
	const button = (event.target as Element).closest<HTMLElement>('[data-category]');
	if (!button || !filters) return;
	filters.dataset.activeCategory = button.dataset.category || 'Todos';
	filters.querySelectorAll('[data-category]').forEach((item) => {
		item.classList.toggle('active', item === button);
	});
	filters.dispatchEvent(new CustomEvent('marea:offer-filter', { detail: filters.dataset.activeCategory }));
});

const [, products] = await Promise.all([syncAppearance(), fetchProducts('Ofertas y catálogo')]);

if (products) {
	const activeProducts = products.map(toLegacyProduct);
	const offers = products
		.filter((product) => product.sale_price !== null)
		.map((product) => ({ productId: product.id, salePrice: product.sale_price }));

	localStorage.setItem('marea-admin-products', JSON.stringify(activeProducts));
	localStorage.setItem('marea-admin-offers', JSON.stringify(offers));
}

try {
	await import(/* @vite-ignore */ new URL(`${baseUrl}media/ofertas.js`, window.location.origin).href);
} catch (error) {
	reportAppError('Ofertas', error, 'No se pudo inicializar la vista de ofertas.');
	document.querySelector<HTMLElement>('#offers-grid')!.textContent = 'No se pudieron cargar las ofertas. Recarga la página para volver a intentarlo.';
	document.querySelector<HTMLElement>('#offers-grid')?.setAttribute('aria-busy', 'false');
}
