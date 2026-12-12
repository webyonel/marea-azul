# Marea Azul

Tienda de belleza en Astro, conectada al catálogo público de Supabase.

Las categorías se publican en rutas estáticas `/categoria/<slug>` para que su título se renderice de inmediato, con placeholders mientras cargan subcategorías y productos.

## Desarrollo local

```sh
pnpm install
cp .env.example .env
pnpm dev
```

Completa `.env` con `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_PUBLISHABLE_KEY` antes de iniciar el servidor. La clave publicable puede usarse en el navegador; nunca agregues una clave `service_role` o `secret` al frontend.
Configura también `PUBLIC_SITE_URL` con la URL pública final; se usa para los enlaces canónicos y las tarjetas Open Graph/Twitter.

## Supabase

- La migración inicial se encuentra en `supabase/migrations/`.
- `public.categories` contiene las 12 categorías ordenadas de la tienda.
- `public.subcategories` vincula subcategorías (nombre y foto) con su categoría. El panel permite crearlas, editarlas y eliminarlas; se muestran en la página de categoría correspondiente.
- `public.site_settings` guarda el eslogan del hero, tasa CUP/USD y hasta tres imágenes rotativas; el Inicio alterna las imágenes en el orden configurado cada dos segundos.
- Las imágenes de apariencia y subcategorías se guardan en el bucket público `site-appearance`; solo usuarios autenticados pueden subirlas.
- `public.products` contiene los campos del catálogo, incluyendo `sale_price` para ofertas.
- Las ofertas se guardan en `products.sale_price`; usuarios autenticados solo tienen permiso de actualizar esa columna.
- RLS está habilitado. Los visitantes solo pueden leer productos activos; no hay políticas públicas de escritura.
- Las páginas de Inicio, Categoría y Ofertas consultan Supabase. Si la conexión falla, Inicio y Categoría conservan su comportamiento local de respaldo.

El panel usa Supabase Auth para iniciar sesión. Apariencia, subcategorías y ofertas se guardan en Supabase; la edición general de productos desde el panel todavía usa almacenamiento local.

## Comandos

| Comando | Acción |
| --- | --- |
| `pnpm dev` | Servidor local en `localhost:4321` |
| `pnpm build` | Compila el sitio estático en `dist/` |
| `pnpm preview` | Previsualiza el build |

## Publicar en GitHub Pages

El workflow `.github/workflows/deploy.yml` publica automáticamente al hacer push a `main`. El repositorio debe llamarse `marea-azul` y en **Settings → Pages → Build and deployment** se debe elegir **GitHub Actions**.

En **Settings → Secrets and variables → Actions → Variables**, crea estas variables para que el sitio siga conectado a Supabase:

- `PUBLIC_SUPABASE_URL`
- `PUBLIC_SUPABASE_PUBLISHABLE_KEY`

`PUBLIC_SITE_URL` es opcional; por defecto se usa `https://webyonel.github.io/marea-azul`.
