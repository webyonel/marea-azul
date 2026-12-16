import { createClient } from '@supabase/supabase-js';
import { clearAppError, reportAppError } from './app-errors';

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const publishableKey = import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase =
	supabaseUrl && publishableKey ? createClient(supabaseUrl, publishableKey) : null;

export interface Product {
	id: string;
	name: string;
	category: string;
	subcategory: string | null;
	description: string;
	price: number;
	sale_price: number | null;
	image: string;
	tag: string;
	sizes: string[];
}

export interface AppearanceSettings {
	heroPrefix: string;
	heroHighlight: string;
	heroSuffix: string;
	introText: string;
	exchangeRate: number;
	heroImages: string[];
	introImages: string[];
	heroImage: string;
	categoryImage: string;
}

export async function fetchProducts(context = 'Catálogo de productos'): Promise<Product[] | null> {
	if (!supabase) {
		reportAppError(context, 'Falta configurar la conexión con Supabase.', 'Se mostrarán datos locales si están disponibles.');
		return null;
	}

	try {
		const { data, error } = await supabase
			.from('products')
			.select('id, name, category, subcategory, description, price, sale_price, image, tag, sizes')
			.eq('is_active', true)
			.order('created_at', { ascending: false });

		if (error) {
			reportAppError(context, error, 'Se mostrarán datos locales si están disponibles.');
			return null;
		}

		clearAppError(context);
		return data as Product[];
	} catch (error) {
		reportAppError(context, error, 'Se mostrarán datos locales si están disponibles.');
		return null;
	}
}

export function toLegacyProduct(product: Product) {
	return { ...product, subcategory: product.subcategory ?? '' };
}

export async function fetchAppearance(): Promise<AppearanceSettings | null> {
	if (!supabase) {
		reportAppError('Apariencia del sitio', 'Falta configurar la conexión con Supabase.', 'Se usarán los últimos ajustes locales o los valores predeterminados.');
		return null;
	}

	try {
		const { data, error } = await supabase
			.from('site_settings')
			.select('hero_prefix, hero_highlight, hero_suffix, intro_text, exchange_rate, hero_image_urls, hero_image_url, intro_image_urls, category_image_url')
			.eq('id', 1)
			.maybeSingle();

		if (error) {
			reportAppError('Apariencia del sitio', error, 'Se usarán los últimos ajustes locales o los valores predeterminados.');
			return null;
		}
		if (!data) {
			reportAppError('Apariencia del sitio', 'No se encontró una configuración guardada.', 'Se usarán los valores predeterminados.');
			return null;
		}

		clearAppError('Apariencia del sitio');
		const heroImages = (data.hero_image_urls ?? []).filter((image): image is string => Boolean(image));
		if (heroImages.length === 0 && data.hero_image_url) heroImages.push(data.hero_image_url);
		const introImages = (data.intro_image_urls ?? []).filter((image): image is string => Boolean(image));
		return {
			heroPrefix: data.hero_prefix,
			heroHighlight: data.hero_highlight,
			heroSuffix: data.hero_suffix,
			introText: data.intro_text ?? '',
			exchangeRate: Number(data.exchange_rate),
			heroImages,
			introImages,
			heroImage: heroImages[0] ?? '',
			categoryImage: data.category_image_url ?? '',
		};
	} catch (error) {
		reportAppError('Apariencia del sitio', error, 'Se usarán los últimos ajustes locales o los valores predeterminados.');
		return null;
	}
}

export function cacheAppearance(settings: AppearanceSettings) {
	localStorage.setItem('marea-site-settings', JSON.stringify(settings));
	localStorage.setItem('marea-rate', String(settings.exchangeRate));
}
