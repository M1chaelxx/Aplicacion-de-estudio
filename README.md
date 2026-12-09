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
Cloudflare Pages solo aloja los archivos de la app; **no guarda tus apuntes**. Para sincronizar hace falta Firebase (plan Spark, gratis) y **no pide iniciar sesión**: usás un **código de sincronización**.
1. En el equipo principal: ⚙️ Ajustes → *Crear código nuevo*.
2. En el otro equipo: ⚙️ Ajustes → escribir el código → *Vincular*.
Sin Firebase, cada equipo guarda lo suyo (funciona sin conexión) y podés pasar datos con *Copia de seguridad (JSON)*.

## Configurar Firebase (una vez)
1. https://console.firebase.google.com → *Agregar proyecto* (plan Spark).
2. *Authentication → Sign-in method* → activar **Anónimo** (es invisible para el usuario; solo da un permiso técnico para usar la base).
3. *Firestore Database → Crear base de datos* (modo producción) y en la pestaña *Reglas* pegá el contenido de `firestore.rules` → Publicar.
4. *Configuración del proyecto → Tus apps → Web (</>)* → registrá la app y copiá `apiKey`, `authDomain`, `projectId`, `appId`.
5. Completá esos valores en **`firebase-config.json`** (raíz de `dist/`; también en `public/`) y volvé a subirlo a Cloudflare. No hace falta recompilar. (Alternativa: pegarlos en la app, *Ajustes*, solo para ese equipo.)
6. *Authentication → Configuración → Dominios autorizados*: agregá tu dominio de Cloudflare (`algo.pages.dev`).

La config web de Firebase no es secreta. **El código de sincronización sí**: quien lo tenga puede ver y editar tus apuntes; es largo (20 caracteres al azar) y no se puede listar ni adivinar, pero tratalo como una contraseña.

## Datos
Local primero (IndexedDB), guardado automático. Con un código vinculado se suben los cambios y se descargan los del otro equipo (gana la modificación más reciente de cada página). Una página = un documento; los trazos se simplifican y comprimen (límite 1 MiB, se controla antes de subir); las imágenes se reducen a ≤1000 px y se guardan en documentos aparte.

## Cloudflare Web Analytics
Cloudflare → Web Analytics → agregar sitio; si el sitio está en Pages, se activa con un clic en *Pages → tu proyecto → Metrics → Enable* (no requiere código).
