import { supabase } from '../lib/supabase';
import { clearAppError, reportAppError } from '../lib/app-errors';

const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

declare global {
	interface Window {
		mareaSupabase: NonNullable<typeof supabase>;
		mareaReportAppError: typeof reportAppError;
		mareaClearAppError: typeof clearAppError;
	}
}

const loginScreen = document.querySelector<HTMLElement>('#login-screen');
const loginForm = document.querySelector<HTMLFormElement>('#login-form');
const adminApp = document.querySelector<HTMLElement>('#admin-app');
const loginError = document.querySelector<HTMLElement>('#login-error');
const submitButton = loginForm?.querySelector<HTMLButtonElement>('button[type="submit"]');
let adminPanelLoaded = false;
let isSubmitting = false;
const submitButtonLabel = submitButton?.innerHTML ?? '';

function showLogin(message = '') {
	if (adminApp) {
		adminApp.hidden = true;
		adminApp.style.display = '';
	}
	if (loginScreen) loginScreen.hidden = false;
	if (loginError) loginError.textContent = message;
}

async function showAdminPanel() {
	if (loginScreen) loginScreen.hidden = true;
	if (adminApp) {
		adminApp.hidden = false;
		adminApp.style.display = 'grid';
	}
	if (loginError) loginError.textContent = '';

	if (!adminPanelLoaded) {
		adminPanelLoaded = true;
		window.mareaReportAppError = reportAppError;
		window.mareaClearAppError = clearAppError;
		try {
			await import(/* @vite-ignore */ new URL(`${baseUrl}media/admin.js`, window.location.origin).href);
		} catch (error) {
			adminPanelLoaded = false;
			reportAppError('Panel de administración', error, 'No se pudo cargar el panel. Recarga la página e inténtalo de nuevo.');
			showLogin('No se pudo cargar el panel de administración.');
		}
	}
}

if (!supabase || !loginForm) {
	showLogin('No se pudo conectar con Supabase. Revisa la configuración del sitio.');
} else {
	window.mareaSupabase = supabase;

	loginForm.addEventListener('submit', async (event) => {
		event.preventDefault();
		if (isSubmitting) return;
		isSubmitting = true;
		if (submitButton) {
			submitButton.disabled = true;
			submitButton.setAttribute('aria-busy', 'true');
			submitButton.textContent = 'VERIFICANDO…';
		}
		if (loginError) loginError.textContent = '';

		try {
			const formData = new FormData(loginForm);
			const email = String(formData.get('email') ?? '').trim();
			const password = String(formData.get('password') ?? '');
			const { error } = await supabase.auth.signInWithPassword({ email, password });

			if (error) {
				showLogin('No se pudo iniciar sesión. Revisa el correo y la contraseña de tu cuenta.');
			} else {
				await showAdminPanel();
			}
		} catch {
			showLogin('No se pudo completar la solicitud. Comprueba tu conexión e inténtalo de nuevo.');
		} finally {
			isSubmitting = false;
			if (submitButton) {
				submitButton.disabled = false;
				submitButton.removeAttribute('aria-busy');
				submitButton.innerHTML = submitButtonLabel;
			}
		}
	});

	loginForm.querySelector<HTMLInputElement>('input[name="password"]')?.addEventListener('input', () => {
		if (loginError) loginError.textContent = '';
	});

	document.querySelector<HTMLButtonElement>('#logout-button')?.addEventListener('click', async () => {
		try {
			const { error } = await supabase.auth.signOut();
			if (error) throw error;
			loginForm.reset();
			showLogin();
		} catch (error) {
			reportAppError('Cerrar sesión', error, 'No se pudo cerrar la sesión.');
		}
	});

	supabase.auth.onAuthStateChange((event) => {
		if (event === 'SIGNED_OUT') showLogin();
	});

	void supabase.auth.getSession().then(({ data, error }) => {
		if (error) {
			reportAppError('Sesión de administración', error, 'No se pudo verificar la sesión.');
			showLogin('No se pudo verificar la sesión. Inicia sesión de nuevo.');
		} else if (data.session) {
			void showAdminPanel();
		}
	}).catch((error) => {
		reportAppError('Sesión de administración', error, 'No se pudo verificar la sesión.');
		showLogin('No se pudo verificar la sesión. Inicia sesión de nuevo.');
	});
}
