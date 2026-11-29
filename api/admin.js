// /api/admin (moderación; cabecera Authorization: Bearer <ADMIN_CLAVE>)
//   GET  → todas las opiniones (pendientes primero), con correo.
//   POST → { accion: "aprobar" | "ocultar" | "borrar" | "responder", id, respuesta? }
import { sql, json, cuerpo, esAdmin } from "./_bd.js";

export default async function handler(req, res) {
  try {
    if (!esAdmin(req)) return json(res, 401, { error: "clave" });
    const db = sql();
    if (req.method === "GET") {
      const filas = await db`SELECT id, creada, nombre, tipo, estrellas, mensaje, correo, idioma, estado, respuesta
                             FROM opiniones ORDER BY (estado = 'pendiente') DESC, creada DESC LIMIT 500`;
      return json(res, 200, { opiniones: filas });
    }
    if (req.method !== "POST") return json(res, 405, { error: "metodo" });
    const d = await cuerpo(req);
    const id = parseInt(d.id, 10);
    if (!(id > 0)) return json(res, 400, { error: "id" });
    if (d.accion === "aprobar") await db`UPDATE opiniones SET estado = 'publicada' WHERE id = ${id}`;
    else if (d.accion === "ocultar") await db`UPDATE opiniones SET estado = 'pendiente' WHERE id = ${id}`;
    else if (d.accion === "borrar") await db`DELETE FROM opiniones WHERE id = ${id}`;
    else if (d.accion === "responder") {
      const r = String(d.respuesta ?? "").trim().slice(0, 1500);
      await db`UPDATE opiniones SET respuesta = ${r || null} WHERE id = ${id}`;
    } else return json(res, 400, { error: "accion" });
    return json(res, 200, { ok: true });
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: "servidor" });
  }
}
