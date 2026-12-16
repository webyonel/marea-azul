import { fetchProducts, toLegacyProduct, supabase } from '../lib/supabase';
import { clearAppError, reportAppError } from '../lib/app-errors';

const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

const categoryTitleElement = document.querySelector<HTMLElement>('#category-title');
const requestedCategory =
	categoryTitleElement?.dataset.category?.trim() ||
	categoryTitleElement?.textContent?.trim() ||
	new URLSearchParams(window.location.search).get('categoria') ||
	'Haircare';
const products = await fetchProducts(`Productos de ${requestedCategory}`);

if (products) {
	localStorage.setItem('marea-admin-products', JSON.stringify(products.map(toLegacyProduct)));
}

if (supabase) {
	const errorContext = `Subcategorías de ${requestedCategory}`;
	try {
		const { data: category, error: categoryError } = await supabase
			.from('categories')
			.select('id')
			.eq('name', requestedCategory)
			.maybeSingle();

		if (categoryError) throw categoryError;
		if (!category) {
			localStorage.setItem('marea-category-subcategories', '[]');
			reportAppError(errorContext, `No se encontró la categoría «${requestedCategory}».`);
		} else {
			const { data, error } = await supabase
				.from('subcategories')
				.select('name, image_url')
				.eq('category_id', category.id)
				.order('created_at')
				.order('name');

			if (error) throw error;
			localStorage.setItem(
				'marea-category-subcategories',
				JSON.stringify((data ?? []).map((item) => ({ name: item.name, image: item.image_url }))),
			);
			clearAppError(errorContext);
		}
	} catch (error) {
		reportAppError(errorContext, error, 'Se mostrarán las subcategorías disponibles localmente.');
	}
} else {
	reportAppError(`Subcategorías de ${requestedCategory}`, 'No está disponible la conexión con Supabase.');
}

try {
	await import(/* @vite-ignore */ new URL(`${baseUrl}media/categoria.js`, window.location.origin).href);
} catch (error) {
	const context = `Categoría ${requestedCategory}`;
	reportAppError(context, error, 'No se pudo inicializar esta categoría.');
	document.querySelector<HTMLElement>('#subcategory-list')!.textContent = 'No se pudieron cargar las subcategorías.';
	document.querySelector<HTMLElement>('#category-product-grid')!.textContent = 'No se pudieron cargar los productos.';
	document.querySelector('.subcategory-section')?.setAttribute('aria-busy', 'false');
	document.querySelector('.category-products')?.setAttribute('aria-busy', 'false');
}
