const reports = new Map<string, string>();

function errorText(error: unknown) {
	if (typeof error === 'string') return error;
	if (error && typeof error === 'object' && 'message' in error) {
		const message = String(error.message ?? '').trim();
		const code = 'code' in error ? String(error.code ?? '').trim() : '';
		return [message, code && code !== 'undefined' ? `código ${code}` : ''].filter(Boolean).join(' · ');
	}
	return 'Error inesperado.';
}

export function reportAppError(context: string, error: unknown, fallback?: string) {
	const details = errorText(error);
	const message = `${context}: ${fallback ? `${fallback} ` : ''}${details}`.trim();
	reports.set(context, message);

	const container = document.querySelector<HTMLElement>('#app-errors');
	if (!container) {
		console.error(message);
		return;
	}

	container.replaceChildren(
		...Array.from(reports.values(), (report) => {
			const line = document.createElement('p');
			line.textContent = report;
			return line;
		}),
	);
	container.hidden = false;
}

export function clearAppError(context: string) {
	reports.delete(context);
	const container = document.querySelector<HTMLElement>('#app-errors');
	if (!container) return;
	container.replaceChildren(
		...Array.from(reports.values(), (report) => {
			const line = document.createElement('p');
			line.textContent = report;
			return line;
		}),
	);
	container.hidden = reports.size === 0;
}
