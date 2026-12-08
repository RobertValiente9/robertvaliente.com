# robertvaliente.com

Sitio personal de Roberto Valiente. HTML estático, sin build ni dependencias.

## Estructura

```
index.html              portada — bio, notas, menciones y contacto
recursos-ia/index.html  nota — ¿Deberíamos tenerle miedo a la IA?
recursos-ia/mitchell/    redirige a /recursos-ia/#mitchell (la mini nota se integró a la nota como mirada 3)
recursos-ia/audio/       podcasts en español (mp3 mono 64k; Pages no acepta archivos de más de 25 MB)
juegomati/index.html    Mamba 81, juego de las tablas del 1 al 12 para Mati, con interruptores para agregar sumas y restas, y divisiones, y un modo Todo vale con su propio ranking, en 3D con Three.js desde cdnjs (noindex, sin link desde la portada)
_redirects              /mamba, /mamba/*, /juegomativ2 y /juegomativ2/* redirigen a /juegomati/ para que no se rompan los links antiguos
functions/api/records.js  ranking del juego (Pages Function + KV)
functions/api/records-todovale.js  ranking del modo Todo vale (misma KV, clave `top-todovale`)
SQP/index.html          landing del amigo secreto del grupo SQP: sorteo privado, Wrapped, Awards tapados y votación (noindex)
SQP/sorteo.json         sorteo cifrado; cada uno descifra solo el suyo con su link personal (#k=…)
SQP/m/                  fotos, stickers y audios del grupo, cifrados (AES-CTR); llaves.json trae la llave envuelta con el token de cada integrante
functions/api/sqp.js    votación y propuestas de categorías del SQP (misma KV, claves `sqp:voto:*` y `sqp:prop:*`)
```

En español. Cada nota es una carpeta con su `index.html` y repite el
CSS de la portada (no hay hoja compartida). Tipografía Newsreader + IBM Plex Mono
(Google Fonts), paleta en variables CSS al inicio del archivo.

## Deploy

Cloudflare Pages conectado a este repo (rama `main`).
Framework preset: None · Build command: vacío · Output directory: `/`

Cada push a `main` despliega solo. El dominio apunta vía CNAME al
proyecto de Pages, con el correo `hola@` en Cloudflare Email Routing.

## Ranking de Mamba 81

`functions/api/records.js` guarda los puntajes en KV. En Pages hay que conectar un
namespace con el binding `RECORDS` y volver a desplegar. Sin eso el juego funciona
igual, solo con el récord personal de cada navegador.

Para borrar un apodo: en Cloudflare, KV → `mamba-records` → editar la clave `top`.

## SQP

Cada integrante entra con un link personal `/SQP/#k=<token>`. El servidor solo guarda
hashes de los tokens (en `functions/api/sqp.js`) y `SQP/sorteo.json` va cifrado con
cada token, así que nadie ve el amigo secreto de otro. Los tokens, los links y el
script que sortea viven fuera de este repo. Lo mismo con los medios: en `SQP/m/` solo hay
archivos cifrados, que se ven únicamente con un link personal. La votación cierra según `CIERRE` en
`functions/api/sqp.js`; los resultados se ven con el link de admin.

## Pendiente

- Links de la sección Contacto más allá de email y LinkedIn
