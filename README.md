# Apuntes de Matemática y Física

PWA (React + Vite + TypeScript) para preparar y dar clases: hoja con bloques (texto, fórmulas, gráficos, dibujo a mano, imágenes, figuras de física), lápiz con presión y rechazo de palma, pizarra infinita, modo clase, exportación a PDF/PNG y sincronización opcional con Firebase.

Ver `PLAN.md` para licencias, estructura y modelo de datos.

## Desarrollo
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # genera la carpeta dist/
```

## Publicar en Cloudflare Pages
**A mano:** Cloudflare → Workers & Pages → Create → Pages → *Upload assets* → subí el contenido de `dist/` (o el zip).
**Desde GitHub:** build command `npm run build`, output directory `dist`.

## ¿Se sincroniza entre compu y tablet?
Cloudflare Pages solo aloja los archivos de la app; **no guarda tus apuntes**. Sin Firebase, cada equipo guarda lo suyo (en el navegador, funciona sin conexión) y podés pasar datos con *Ajustes → Copia de seguridad (JSON)*.
Con Firebase (plan Spark, gratis) iniciás sesión con Google en ambos equipos y se sincroniza solo.

## Configurar Firebase (una vez)
1. https://console.firebase.google.com → *Agregar proyecto* (plan Spark).
2. *Authentication → Sign-in method* → activar **Google**. En *Settings → Authorized domains* agregá tu dominio de Cloudflare (`algo.pages.dev` y el propio, si tenés).
3. *Firestore Database → Crear base de datos* (modo producción) y en la pestaña *Rules* pegá el contenido de `firestore.rules`.
4. *Project settings → Your apps → Web (</>)* → registrá la app y copiá `apiKey`, `authDomain`, `projectId`, `appId`.
5. Completá esos valores en **`firebase-config.json`** (está en la raíz de `dist/`; también en `public/`). Volvé a subir el archivo a Cloudflare. No hace falta recompilar. (Alternativa: pegarlos en la app, *Ajustes*, solo para ese equipo.)

La config web de Firebase no es secreta; la seguridad la dan las reglas de Firestore.

## Datos
Local primero (IndexedDB), guardado automático. Con sesión iniciada se suben los cambios y se descargan los del otro equipo (gana la modificación más reciente de cada página). Una página = un documento; los trazos se simplifican y comprimen (límite 1 MiB, se controla antes de subir); las imágenes se reducen a ≤1000 px y se guardan en documentos aparte.

## Cloudflare Web Analytics
Cloudflare → Web Analytics → agregar sitio; si el sitio está en Pages, se activa con un clic en *Pages → tu proyecto → Metrics → Enable* (no requiere código).
