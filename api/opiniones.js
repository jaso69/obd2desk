// /api/opiniones
//   GET  → opiniones publicadas (sin correo ni IP), nota media y número de opiniones.
//   POST → guarda una opinión nueva como «pendiente» (se publica al aprobarla en /admin/).
import { sql, json, cuerpo, huellaIp } from "./_bd.js";

const TIPOS = ["opinion", "idea", "problema"];
const ENLACE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ru|xyz|top|info|biz|io)\b)/i;
const CORREO = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;

function limpia(texto, max) {
  return String(texto ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
}

async function lista(res) {
  const db = sql();
  const [filas, resumen] = await Promise.all([
    db`SELECT id, creada, nombre, tipo, estrellas, mensaje, idioma, respuesta
       FROM opiniones WHERE estado = 'publicada' ORDER BY creada DESC LIMIT 100`,
    db`SELECT count(*)::int AS total, round(avg(estrellas)::numeric, 1)::float AS media
       FROM opiniones WHERE estado = 'publicada'`,
  ]);
  json(res, 200, { opiniones: filas, total: resumen[0].total, media: resumen[0].media },
       "public, s-maxage=60, stale-while-revalidate=300");
}

async function nueva(req, res) {
  let d;
  try { d = await cuerpo(req); } catch { return json(res, 400, { error: "datos" }); }
  if (d.web) return json(res, 200, { ok: true });            // campo trampa: un bot lo rellena
  const nombre = limpia(d.nombre, 40);
  const mensaje = limpia(d.mensaje, 1500);
  const correo = limpia(d.correo, 254);
  const tipo = TIPOS.includes(d.tipo) ? d.tipo : null;
  const estrellas = Number.isInteger(d.estrellas) ? d.estrellas : parseInt(d.estrellas, 10);
  const idioma = d.idioma === "en" ? "en" : "es";
  if (nombre.length < 2) return json(res, 400, { error: "nombre" });
  if (!tipo) return json(res, 400, { error: "tipo" });
  if (!(estrellas >= 1 && estrellas <= 5)) return json(res, 400, { error: "estrellas" });
  if (mensaje.length < 10) return json(res, 400, { error: "mensaje" });
  if (correo && !CORREO.test(correo)) return json(res, 400, { error: "correo" });
  if (d.acepto !== true) return json(res, 400, { error: "acepto" });
  if (ENLACE.test(mensaje) || ENLACE.test(nombre)) return json(res, 400, { error: "enlaces" });

  const db = sql();
  const ip = huellaIp(req);
  const [{ n }] = await db`SELECT count(*)::int AS n FROM opiniones
                           WHERE ip_hash = ${ip} AND creada > now() - interval '1 hour'`;
  if (n >= 3) return json(res, 429, { error: "limite" });
  const [{ p }] = await db`SELECT count(*)::int AS p FROM opiniones WHERE estado = 'pendiente'`;
  if (p >= 500) return json(res, 503, { error: "limite" });  // freno ante un ataque de spam

  await db`INSERT INTO opiniones (nombre, tipo, estrellas, mensaje, correo, idioma, ip_hash)
           VALUES (${nombre}, ${tipo}, ${estrellas}, ${mensaje}, ${correo || null}, ${idioma}, ${ip})`;
  json(res, 201, { ok: true });
}

export default async function handler(req, res) {
  try {
    if (req.method === "GET") return await lista(res);
    if (req.method === "POST") return await nueva(req, res);
    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { error: "metodo" });
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: "servidor" });
  }
}
