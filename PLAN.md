# Apuntes Mate & Física — Plan

## Licencias (todas gratis y aptas para uso comercial)
React, Vite, KaTeX, MathLive, perfect-freehand, zustand, jsPDF, html2canvas, vite-plugin-pwa: MIT.
math.js, Firebase SDK, idb-keyval: Apache-2.0. JSXGraph: MIT o LGPL (elegimos MIT).
Cloudflare Pages (plan gratis), Firebase Spark (Auth Google + Firestore).

## Estructura
src/
  main.tsx, App.tsx, styles.css
  types.ts                  modelo de datos
  lib/ db.ts (IndexedDB) · ink.ts (perfect-freehand, simplificar, comprimir) · mathEval.ts (math.js)
       images.ts (reducir) · firebase.ts · sync.ts · backup.ts · export.ts · templates.ts
  store/ useApp.ts          estado global (zustand) + guardado automático
  components/ Sidebar, Toolbar, PageView (hoja), BlockFrame, InkLayer, Search, SettingsDialog
  components/blocks/ TextBlock, FormulaBlock, GraphBlock, PhysicsBlock, ImageBlock, DrawBlock

## Modelo de datos
Subject {id,name,color,order,updatedAt}
Unit    {id,subjectId,name,order,updatedAt}
Note    {id,unitId,title,pageIds[],background,updatedAt}
Page    {id,noteId,background,blocks[],ink:Stroke[],updatedAt}   ← 1 documento Firestore por página (<1 MiB)
Block   {id,type,x,y,w,h,z,data}  type: text|formula|graph|physics|image|draw
Stroke  {t:'pen'|'hl', c:color, w:width, p:"puntos x,y,presión cuantizados y comprimidos"}
Firestore: users/{uid}/subjects|units|notes|pages/{id}. Local primero (IndexedDB), sync último-gana por updatedAt.
Compartir: shares/{token} = copia de solo lectura de la nota (reglas: leer público, escribir solo dueño).

## Etapas
1 editor y texto · 2 lápiz · 3 gráficos+física · 4 Firebase · 5 despliegue (dist/) · 6 extras
