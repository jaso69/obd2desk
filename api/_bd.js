// Utilidades comunes de las funciones de Vercel (los archivos que empiezan por «_» no son rutas).
// Base de datos: Neon (PostgreSQL), variable DATABASE_URL puesta por la integración de Vercel.
import { neon } from "@neondatabase/serverless";
import { createHash, timingSafeEqual } from "node:crypto";

let _sql = null;
export function sql() {
  if (!_sql) {
    if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL");
    _sql = neon(process.env.DATABASE_URL);
  }
  return _sql;
}

export const ESQUEMA = `
CREATE TABLE IF NOT EXISTS opiniones (
  id         serial PRIMARY KEY,
  creada     timestamptz NOT NULL DEFAULT now(),
  nombre     text NOT NULL,
  tipo       text NOT NULL CHECK (tipo IN ('opinion', 'idea', 'problema')),
  estrellas  smallint NOT NULL CHECK (estrellas BETWEEN 1 AND 5),
  mensaje    text NOT NULL,
  correo     text,
  idioma     text NOT NULL DEFAULT 'es',
  estado     text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'publicada')),
  respuesta  text,
  ip_hash    text
);
CREATE INDEX IF NOT EXISTS opiniones_estado ON opiniones (estado, creada DESC);
CREATE INDEX IF NOT EXISTS opiniones_ip ON opiniones (ip_hash, creada DESC);
`;

/** Responde con JSON (sirve en Vercel y en el servidor de pruebas local). */
export function json(res, codigo, datos, cache = "no-store") {
  res.statusCode = codigo;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.end(JSON.stringify(datos));
}

/** Cuerpo JSON de la petición (Vercel ya lo trae en req.body; si no, se lee). */
export async function cuerpo(req) {
  if (req.body !== undefined && req.body !== null && typeof req.body !== "string") return req.body;
  let texto = typeof req.body === "string" ? req.body : "";
  if (!texto) {
    for await (const trozo of req) {
      texto += trozo;
      if (texto.length > 20000) throw new Error("demasiado grande");
    }
  }
  return texto ? JSON.parse(texto) : {};
}

/** Huella de la IP (no se guarda la IP en claro): solo sirve para limitar envíos. */
export function huellaIp(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  return createHash("sha256").update("obd2desk:" + (process.env.ADMIN_CLAVE || "") + ":" + ip).digest("hex").slice(0, 32);
}

/** Comprueba la contraseña de moderación (cabecera Authorization: Bearer ...). */
export function esAdmin(req) {
  const clave = process.env.ADMIN_CLAVE || "";
  const dada = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (clave.length < 12 || !dada) return false;
  const a = createHash("sha256").update(clave).digest();
  const b = createHash("sha256").update(dada).digest();
  return timingSafeEqual(a, b);
}
