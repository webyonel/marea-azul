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
	heroSubtitle: string;
	introHeadingLine1: string;
	introHeadingLine2: string;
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

const APPEARANCE_SELECT =
	'hero_prefix, hero_highlight, hero_suffix, intro_text, exchange_rate, hero_image_urls, hero_image_url, intro_image_urls, category_image_url';

interface SiteSettingsRow {
	hero_prefix: string;
	hero_highlight: string;
	hero_suffix: string;
	intro_text: string | null;
	exchange_rate: number | string;
	hero_image_urls: string[] | null;
	hero_image_url: string | null;
	intro_image_urls: string[] | null;
	category_image_url: string | null;
}

export const HOME_TEXT_DEFAULTS = {
	heroSubtitle: 'El cuidado que florece cuando te eliges.',
	introHeadingLine1: 'Nacimos para celebrar',
	introHeadingLine2: 'el arte de cuidarte.',
};

function parseHomeTexts(value: string | null) {
	const fallback = { ...HOME_TEXT_DEFAULTS, introText: value ?? '' };
	if (!value || !value.trim().startsWith('{')) return fallback;

	try {
		const parsed = JSON.parse(value) as Record<string, unknown>;
		return {
			introText: typeof parsed.introText === 'string' ? parsed.introText : '',
			heroSubtitle: typeof parsed.heroSubtitle === 'string' ? parsed.heroSubtitle : HOME_TEXT_DEFAULTS.heroSubtitle,
			introHeadingLine1: typeof parsed.introHeadingLine1 === 'string' ? parsed.introHeadingLine1 : HOME_TEXT_DEFAULTS.introHeadingLine1,
			introHeadingLine2: typeof parsed.introHeadingLine2 === 'string' ? parsed.introHeadingLine2 : HOME_TEXT_DEFAULTS.introHeadingLine2,
		};
	} catch {
		return fallback;
	}
}

function mapAppearance(data: SiteSettingsRow): AppearanceSettings {
	const heroImages = (data.hero_image_urls ?? []).filter((image): image is string => Boolean(image));
	if (heroImages.length === 0 && data.hero_image_url) heroImages.push(data.hero_image_url);
	const introImages = (data.intro_image_urls ?? []).filter((image): image is string => Boolean(image));
	const homeTexts = parseHomeTexts(data.intro_text);

	return {
		heroPrefix: data.hero_prefix,
		heroHighlight: data.hero_highlight,
		heroSuffix: data.hero_suffix,
		heroSubtitle: homeTexts.heroSubtitle,
		introHeadingLine1: homeTexts.introHeadingLine1,
		introHeadingLine2: homeTexts.introHeadingLine2,
		introText: homeTexts.introText,
		exchangeRate: Number(data.exchange_rate),
		heroImages,
		introImages,
		heroImage: heroImages[0] ?? '',
		categoryImage: data.category_image_url ?? '',
	};
}

export async function fetchAppearance(): Promise<AppearanceSettings | null> {
	if (!supabase) {
		reportAppError('Apariencia del sitio', 'Falta configurar la conexión con Supabase.', 'Se usarán los últimos ajustes locales o los valores predeterminados.');
		return null;
	}

	try {
		const { data, error } = await supabase
			.from('site_settings')
			.select(APPEARANCE_SELECT)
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
		return mapAppearance(data as SiteSettingsRow);
	} catch (error) {
		reportAppError('Apariencia del sitio', error, 'Se usarán los últimos ajustes locales o los valores predeterminados.');
		return null;
	}
}

export async function fetchAppearanceForBuild(): Promise<AppearanceSettings | null> {
	if (!supabase) return null;

	try {
		const { data, error } = await supabase
			.from('site_settings')
			.select(APPEARANCE_SELECT)
			.eq('id', 1)
			.maybeSingle();

		if (error || !data) return null;
		return mapAppearance(data as SiteSettingsRow);
	} catch {
		return null;
	}
}


export function cacheAppearance(settings: AppearanceSettings) {
	localStorage.setItem('marea-site-settings', JSON.stringify(settings));
	localStorage.setItem('marea-rate', String(settings.exchangeRate));
}
