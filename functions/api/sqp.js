// SQP: saludo personal y votación de los SQP Awards (/SQP/).
// Usa la misma KV que Mamba 81 (binding RECORDS), con claves propias: sqp:v:<apodo>|<categoría> (un voto por clave).
// Cada integrante entra con su link personal (#k=token); acá solo están los SHA-256 de los tokens.
// Los hashes los escribe ~/ClaudeCode/Personal/sqp/sqp.py — no editarlos a mano.
const INTEGRANTES = {
  // <integrantes>
  'cfd88d5dabbe84ab25b09b009f235cff86315f42cdc05d1576c1f7128f115e85': 'Dolfi',
  '7438f49571200873be1bf675573de86ebe96a655a8b38787bb99d4d44134d717': 'Pedrobben',
  '5257b830c0b2763c24df531b504373ccbdcdab580b52490d2b3551cb1f6031d1': 'Piwi',
  '5a05e1b3c1e25ae4fb94dd60491ebedb75064fea6f0156ba60b17be746610367': 'Rayo Rai',
  '4d2ad04d4f44345a5e4d0ab4b2c26b809e49ccc1691bf77db7de0485ee560738': 'Lolo',
  '4561bfc32c1fe590987493a17cd5afec3adf8bdb9bbfa24591d37b7c31308d77': 'Pipe',
  '637c3e184db4dadd2acbbcd94c0e192bf3bcc3d198960315d45f37c2634aa316': 'PZ',
  '83a5378b103845b25ce8326698989404c4efd642a3acd5dbac014a8ce1239995': 'Bruhn',
  'd10a2fb801c49eada948a9479c97837e3d693c21ecb7dd38e25ebadcfeb6a5a7': 'Rotten',
  // </integrantes>
};
const ADMIN = '3d64628bf0a6b34b3701e45d99e8ce404e2aeceb988d10d48484b7a997962a6d';

const NOMBRES = ['Dolfi', 'Pedrobben', 'Piwi', 'Rayo Rai', 'Lolo', 'Pipe', 'PZ', 'Bruhn', 'Rotten'];
// Después de esto no se puede votar ni cambiar votos. Los resultados se ven con el link de admin.
const CIERRE = Date.parse('2026-12-25T20:00:00-03:00');

const CATEGORIAS = [
  { id: 'simp', emoji: '💘', titulo: 'El más simp', nota: 'Alguien hizo una escala de simps. Hoy se oficializa.' },
  { id: 'aura', emoji: '✨', titulo: 'El con más aura', nota: 'El aura no se farmea a lo bestia (Meta AI, 2026).' },
  { id: 'aura-negativa', emoji: '📉', titulo: 'El con el aura más negativa', nota: 'Perdió más aura de la que tenía.' },
  { id: 'npc', emoji: '🤖', titulo: 'El más NPC', nota: 'Sigue el script, no la quest del equipo.', extra: ['Meta AI'] },
  { id: 'basado', emoji: '🗿', titulo: 'El más basado', nota: 'Se dijo "basado" 310 veces. Alguien se lo merece.' },
  { id: 'cooked', emoji: '🍳', titulo: 'El más cooked', nota: 'Ni aura ni nada.' },
  { id: 'lider', emoji: '👑', titulo: 'El que más se cree líder', nota: 'Autoproclamarse está permitido. Ganar, también.' },
  { id: 'camino', emoji: '🚿', titulo: 'El más probable que diga "voy en camino" desde la ducha', nota: 'Se dijo 16 veces. Ninguna verificada.' },
  { id: 'apano', emoji: '🙅', titulo: 'El más probable que diga "apaño" y no apañe', nota: '404 "apaño" en el grupo. Los apaños reales, en revisión.' },
  { id: 'sin-regalo', emoji: '🎁', titulo: 'El más probable que llegue al Viñazo sin regalo', nota: 'O con el regalo comprado en la bencinera de camino.' },
  { id: 'dormido', emoji: '💤', titulo: 'El primero en quedarse dormido en el Viñazo', nota: 'Se le van a hacer cosas.' },
  { id: 'parrilla', emoji: '🔥', titulo: 'El jefe de parrilla', nota: 'Democracia SQP con veto de asador.' },
];

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

async function sha256(texto) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Un voto por clave, con el candidato también en la metadata: un solo list() trae todos los votos.
// Así votar es una escritura ciega: KV no garantiza leer lo último ni deja escribir la misma clave
// más de una vez por segundo, y con una clave por persona los votos seguidos se pisaban.
const PV = 'sqp:v:';
const claveVoto = (apodo, cat) => `${PV}${apodo}|${cat}`;
const legado = (apodo) => 'sqp:voto:' + apodo;  // formato antiguo: todos los votos de uno en una sola clave

async function listarVotos(kv, prefijo = PV) {
  const out = {};
  let cursor;
  do {
    const r = await kv.list({ prefix: prefijo, cursor });
    for (const { name, metadata } of r.keys) {
      const [apodo, cat] = name.slice(PV.length).split('|');
      if (NOMBRES.includes(apodo) && cat && metadata && metadata.c) (out[apodo] ||= {})[cat] = metadata.c;
    }
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  return out;
}
// Suma los votos que quedaron en el formato antiguo (se migran la próxima vez que esa persona vota).
async function conLegado(kv, votos, apodos) {
  for (const n of apodos) {
    const viejo = await kv.get(legado(n), { type: 'json' });
    if (!viejo) continue;
    const v = (votos[n] ||= {});
    for (const [c, x] of Object.entries(viejo)) if (!(c in v)) v[c] = x;
  }
  return votos;
}
const todosLosVotos = async (kv) => conLegado(kv, await listarVotos(kv), (await kv.list({ prefix: 'sqp:voto:' })).keys.map((k) => k.name.slice(9)).filter((n) => NOMBRES.includes(n)));
// Los votos de uno se leen con un get por categoría: list() tarda en mostrar claves recién escritas, get no.
async function leerNuevos(kv, apodo) {
  const ids = [...CATEGORIAS, ...(await propuestas(kv))].map((c) => c.id);
  const vals = await Promise.all(ids.map((id) => kv.get(claveVoto(apodo, id))));
  const v = {};
  ids.forEach((id, i) => { if (vals[i]) v[id] = vals[i]; });
  return v;
}
const leerVotos = async (kv, apodo) => (await conLegado(kv, { [apodo]: await leerNuevos(kv, apodo) }, [apodo]))[apodo];
const MAX_PROPUESTAS = 3;
const leerPropuestasDe = async (kv, apodo) => (await kv.get('sqp:prop:' + apodo, { type: 'json' })) || [];

// Categorías que proponen los cabros: cada integrante guarda las suyas en sqp:prop:<apodo>.
async function propuestas(kv) {
  const out = [];
  for (const n of NOMBRES) for (const p of await leerPropuestasDe(kv, n)) out.push({ ...p, autor: n, emoji: '🗣️' });
  return out.sort((a, b) => a.creada - b.creada);
}

async function quienesVotaron(kv, todos) {
  todos ||= await todosLosVotos(kv);
  return NOMBRES.filter((n) => todos[n] && Object.keys(todos[n]).length).map((n) => ({ nombre: n, n: Object.keys(todos[n]).length }));
}

export async function onRequestGet({ env }) {
  const base = { categorias: CATEGORIAS, integrantes: NOMBRES, cierre: new Date(CIERRE).toISOString(), cerrada: Date.now() >= CIERRE };
  if (!env.RECORDS) return json({ ...base, activo: false, votaron: [], propuestas: [] });
  return json({ ...base, activo: true, votaron: await quienesVotaron(env.RECORDS), propuestas: await propuestas(env.RECORDS) });
}

export async function onRequestPost({ request, env }) {
  if (!env.RECORDS) return json({ error: 'La votación todavía no está activa.' }, 503);
  const origen = request.headers.get('origin');
  if (origen && new URL(origen).host !== new URL(request.url).host) return json({ error: 'Origen no permitido.' }, 403);

  let datos;
  try { datos = await request.json(); } catch { return json({ error: 'Datos inválidos.' }, 400); }
  const token = String(datos.k ?? '').slice(0, 100);
  if (!token) return json({ error: 'Falta tu link personal.' }, 401);
  const huella = await sha256(token);

  const esAdmin = Boolean(ADMIN) && huella === ADMIN;

  if (datos.accion === 'resultados') {
    if (!esAdmin) return json({ error: 'Solo el líder ve los resultados, sapo.' }, 403);
    const todos = await todosLosVotos(env.RECORDS);
    const props = await propuestas(env.RECORDS);
    const resultados = [...CATEGORIAS, ...props].map((c) => {
      const conteo = {};
      for (const [quien, v] of Object.entries(todos)) if (v[c.id] && v[c.id] !== quien) conteo[v[c.id]] = (conteo[v[c.id]] || 0) + 1;
      const filas = Object.entries(conteo).map(([nombre, votos]) => ({ nombre, votos })).sort((a, b) => b.votos - a.votos);
      return { id: c.id, emoji: c.emoji, titulo: c.titulo, autor: c.autor, filas, total: filas.reduce((s, f) => s + f.votos, 0) };
    });
    return json({ resultados, votaron: await quienesVotaron(env.RECORDS, todos), propuestas: props });
  }

  if (datos.accion === 'borrar-propuesta' && esAdmin) {
    for (const n of NOMBRES) {
      const lista = await leerPropuestasDe(env.RECORDS, n);
      const resto = lista.filter((p) => p.id !== datos.id);
      if (resto.length !== lista.length) await env.RECORDS.put('sqp:prop:' + n, JSON.stringify(resto));
    }
    return json({ propuestas: await propuestas(env.RECORDS) });
  }

  const yo = INTEGRANTES[huella];
  if (!yo) return json({ error: 'Ese link no es de nadie de SQP.' }, 403);

  if (datos.accion === 'yo') return json({ nombre: yo, votos: await leerVotos(env.RECORDS, yo) });

  if (datos.accion === 'proponer' || datos.accion === 'retirar') {
    if (Date.now() >= CIERRE) return json({ error: 'Ya cerró. Haberlo propuesto antes, weón.' }, 409);
    const mias = await leerPropuestasDe(env.RECORDS, yo);
    if (datos.accion === 'retirar') {
      const resto = mias.filter((p) => p.id !== datos.id);
      await env.RECORDS.put('sqp:prop:' + yo, JSON.stringify(resto));
      return json({ propuestas: await propuestas(env.RECORDS) });
    }
    const titulo = String(datos.titulo ?? '').replace(/\s+/g, ' ').trim();
    if (titulo.length < 6 || titulo.length > 90) return json({ error: 'Entre 6 y 90 caracteres. Ni un tuit ni un audio.' }, 400);
    if (mias.length >= MAX_PROPUESTAS) return json({ error: `Máximo ${MAX_PROPUESTAS} por cabeza. Retira una si quieres proponer otra.` }, 400);
    const id = 'p-' + crypto.randomUUID().slice(0, 8);
    mias.push({ id, titulo, creada: Date.now() });
    await env.RECORDS.put('sqp:prop:' + yo, JSON.stringify(mias));
    return json({ propuestas: await propuestas(env.RECORDS) });
  }

  if (datos.accion === 'votar') {
    if (Date.now() >= CIERRE) return json({ error: 'La votación ya cerró. Los resultados, en la ceremonia.' }, 409);
    const cat = CATEGORIAS.find((c) => c.id === datos.categoria) || (await propuestas(env.RECORDS)).find((p) => p.id === datos.categoria);
    if (!cat) return json({ error: 'Esa categoría no existe.' }, 400);
    const candidato = datos.candidato == null ? null : String(datos.candidato);
    if (candidato !== null && !NOMBRES.includes(candidato) && !(cat.extra || []).includes(candidato)) {
      return json({ error: 'Ese candidato no está en SQP.' }, 400);
    }
    if (candidato === yo) return json({ error: 'No te podís votar a ti mismo, ego culiao.' }, 400);
    const kv = env.RECORDS;
    const viejo = await kv.get(legado(yo), { type: 'json' });
    if (viejo) {  // primera vez que vota con el formato nuevo: pasa sus votos antiguos a una clave cada uno
      const ya = await leerNuevos(kv, yo);
      for (const [c, x] of Object.entries(viejo)) if (c !== cat.id && !(c in ya)) await kv.put(claveVoto(yo, c), x, { metadata: { c: x } });
      await kv.delete(legado(yo));
    }
    if (candidato === null) await kv.delete(claveVoto(yo, cat.id));
    else await kv.put(claveVoto(yo, cat.id), candidato, { metadata: { c: candidato } });
    const votos = await leerVotos(kv, yo);
    if (viejo) for (const [c, x] of Object.entries(viejo)) if (!(c in votos)) votos[c] = x;
    if (candidato === null) delete votos[cat.id]; else votos[cat.id] = candidato;
    return json({ nombre: yo, votos });
  }

  return json({ error: 'Acción desconocida.' }, 400);
}
