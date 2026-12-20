/**
 * ============================================================================
 * CLOUDFLARE WORKER BACKEND - APP GAPE (SIN SHEETS / SIN APPS SCRIPT)
 * ============================================================================
 * 1. Binding D1: Variable name = DB -> gape-db
 * 2. Assets: binding ASSETS (frontend estático)
 * 3. Correo (opcional): RESEND_API_KEY + FROM_EMAIL = notigape@gapetda.com
 *
 * IMPORTANTE: este código espera las columnas jovenes.id y
 * asistencia_diaria.joven_nombre. Aplica la migración 0002 antes de desplegar.
 * ============================================================================
 */

const BUZONES_GAPE = {
  admin: "admingape@gapetda.com",
  lideres: "lideres.gape@gapetda.com",
  notificaciones: "notigape@gapetda.com",
  finanzas: "finanzas@gapetda.com",
  logistica: "logistica@gapetda.com"
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json;charset=utf-8", ...CORS_HEADERS },
  });
}

function isoHoy() {
  return new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);
}

const ROLES = ["Pastor", "Líder de Apoyo", "Líder Joven"];
const FUNCIONES = ["lideres", "logistica", "finanzas", "notigape"];
const CUENTA_POR_FUNCION = { lideres: "lideres", logistica: "logistica", finanzas: "finanzas", notigape: "notificaciones" };

function normalizarRol(rol) {
  const r = String(rol || "").trim().toLowerCase();
  if (r === "pastor") return "Pastor";
  if (r === "líder de apoyo" || r === "lider de apoyo") return "Líder de Apoyo";
  return "Líder Joven";
}
function normalizarFuncion(f) {
  const x = String(f || "").trim().toLowerCase();
  return FUNCIONES.includes(x) ? x : "lideres";
}
function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function correoValido(c) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(c || "").trim()); }

async function buscarLider(env, u) {
  u = String(u || "").trim().toLowerCase();
  if (!u) return null;
  if (!u.startsWith("@")) u = "@" + u;
  return env.DB.prepare("SELECT usuario, nombre, correo, rol, estado, funcion_correo FROM lideres WHERE LOWER(usuario) = ?").bind(u).first();
}
async function actorActivo(env, u) {
  const l = await buscarLider(env, u);
  return l && String(l.estado || "").toLowerCase() === "activo" ? l : null;
}
async function actorTavo(env, u) {
  const l = await actorActivo(env, u);
  return l && String(l.usuario).toLowerCase() === "@tavo" ? l : null;
}
const SOLO_TAVO = () => json({ status: "error", message: "Acción reservada a @tavo." }, 403);

function resolverCorreoLider(rol, correoIndividual) {
  return correoIndividual || BUZONES_GAPE.lideres;
}

function colorPorDefecto(usuario) {
  const u = String(usuario || "").trim().toLowerCase();
  if (u === "@tavo") return "#2E7D32";
  if (u === "@mafep") return "#6A1B9A";
  if (u === "@valevalss") return "#F9A825";
  if (u === "@julitovergara") return "#AD1457";
  return "#0B2A4A";
}

async function enviarCorreoSiConfigurado(env, { to, subject, html, desde, bcc }) {
  if (!env.RESEND_API_KEY) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `GAPE <${desde || env.FROM_EMAIL || BUZONES_GAPE.notificaciones}>`,
        ...(bcc && bcc.length ? { bcc } : {}),
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
      }),
    });
    if (!res.ok) {
      console.error("Resend respondió", res.status, await res.text().catch(() => ""));
    }
    return res.ok;
  } catch (err) {
    console.error("Error enviando correo:", err && err.message ? err.message : String(err));
    return false;
  }
}

async function leerTablasComoArreglos(env) {
  const [infoRes, evRes, lidRes, jovRes, asisRes, finRes, banRes, altRes, presRes] = await Promise.all([
    env.DB.prepare("SELECT campo, valor FROM info").all(),
    env.DB.prepare("SELECT id, fecha, hora, actividad, lugar, ultimo_editor, color_editor, solo_lideres FROM eventos ORDER BY fecha ASC, hora ASC").all(),
    env.DB.prepare("SELECT usuario, nombre, correo, rol, color, estado, asistencias, zona, funcion_correo FROM lideres").all(),
    env.DB.prepare("SELECT id, fecha_registro, nombre_completo, fecha_nacimiento, telefono, invitado_por, lider_asignado, color_marca, asistencias_estudio, asistencias_servicio, total_asistencias, correo, direccion, faltas_seguidas, estado, excusa_hasta, motivo_excusa FROM jovenes ORDER BY nombre_completo ASC").all(),
    env.DB.prepare("SELECT fecha, apartado, joven_nombre, presente FROM asistencia_diaria ORDER BY fecha ASC").all(),
    env.DB.prepare("SELECT id, tipo, nombre, meta_monto, actual_monto, fecha_registro, responsable, notas_pagos, historial FROM finanzas").all(),
    env.DB.prepare("SELECT id, titulo, mensaje, fuente, media_url, tipo_media, autor, fecha_publicacion, actualizado_en, editado_por FROM banner_media ORDER BY fecha_publicacion ASC").all(),
    env.DB.prepare("SELECT id_alerta, semana, lider_usuario, lider_nombre, joven_nombre, telefono, faltas_seguidas, contactado, fecha_alerta, nivel FROM alertas_faltas ORDER BY fecha_alerta DESC").all(),
    env.DB.prepare("SELECT usuario, last_seen FROM presencia").all(),
  ]);

  const info = [["Campo", "Valor"], ...(infoRes.results || []).map(r => [r.campo, r.valor])];
  const eventos = [["ID", "Fecha", "Hora", "Actividad", "Lugar", "Ultimo_Editor", "Color_Editor"], ...(evRes.results || []).map(r => [r.id, r.fecha, r.hora, r.actividad, r.lugar, r.ultimo_editor, r.color_editor])];
  const lideres = [["Usuario", "Nombre", "Correo", "Rol", "Color", "Estado", "Asistencias", "Zona", "Funcion_Correo"], ...(lidRes.results || []).map(r => [r.usuario, r.nombre, r.correo, r.rol, r.color, r.estado, r.asistencias, r.zona, r.funcion_correo || "lideres"])];
  const jovenes = [[
    "ID_Joven", "Fecha_Registro", "Nombre_Completo", "Fecha_Nacimiento", "Telefono",
    "Invitado_Por", "Lider_Asignado", "Color_Marca", "Asistencias_Estudio",
    "Asistencias_Servicio", "Total_Asistencias", "Correo", "Direccion",
    "Faltas_Seguidas", "Estado", "Excusa_Hasta", "Motivo_Excusa"
  ], ...(jovRes.results || []).map(r => [
    r.id, r.fecha_registro, r.nombre_completo, r.fecha_nacimiento, r.telefono,
    r.invitado_por, r.lider_asignado, r.color_marca, r.asistencias_estudio,
    r.asistencias_servicio, r.total_asistencias, r.correo, r.direccion,
    r.faltas_seguidas, r.estado, r.excusa_hasta, r.motivo_excusa
  ])];

  const fechasSet = new Set();
  const mapAsis = {};
  for (const a of (asisRes.results || [])) {
    const tag = a.apartado === "servicio_gape" ? "[GAPE]" : "[ESTUDIO]";
    const apLabel = a.apartado === "servicio_gape" ? "Servicio GAPE" : "Estudio Bíblico";
    const colKey = `${a.fecha} ${tag}`;
    fechasSet.add(colKey);
    const rowKey = `${apLabel}||${a.joven_nombre}`;
    if (!mapAsis[rowKey]) mapAsis[rowKey] = { apLabel, nombre: a.joven_nombre, cols: {} };
    mapAsis[rowKey].cols[colKey] = a.presente;
  }
  const colsFechas = Array.from(fechasSet).sort();
  const asistenciaDiaria = [["Apartado", "Nombre", "Total_Marcado", ...colsFechas]];
  for (const k of Object.keys(mapAsis)) {
    const item = mapAsis[k];
    const vals = colsFechas.map(c => item.cols[c] ? 1 : 0);
    const total = vals.reduce((acc, v) => acc + v, 0);
    asistenciaDiaria.push([item.apLabel, item.nombre, total, ...vals]);
  }

  const finanzas = [["ID", "Tipo", "Nombre", "Meta_Monto", "Actual_Monto", "Fecha_Registro", "Responsable", "Notas_Pagos", "Historial"], ...(finRes.results || []).map(r => [r.id, r.tipo, r.nombre, r.meta_monto, r.actual_monto, r.fecha_registro, r.responsable, r.notas_pagos, r.historial])];
  const bannerMedia = [["ID", "Titulo", "Mensaje", "Fuente", "Media_URL", "Tipo_Media", "Autor", "Fecha_Publicacion", "Actualizado_En", "Editado_Por"], ...(banRes.results || []).map(r => [r.id, r.titulo, r.mensaje, r.fuente, r.media_url, r.tipo_media, r.autor, r.fecha_publicacion, r.actualizado_en || "", r.editado_por || ""])];
  const alertasFaltas = [["ID_Alerta", "Semana", "Lider_Usuario", "Lider_Nombre", "Joven_Nombre", "Telefono", "Faltas_Seguidas", "Contactado", "Fecha_Alerta", "Nivel"], ...(altRes.results || []).map(r => [r.id_alerta, r.semana, r.lider_usuario, r.lider_nombre, r.joven_nombre, r.telefono, r.faltas_seguidas, r.contactado, r.fecha_alerta, r.nivel])];

  const presencia = {};
  const ahora = Date.now();
  for (const p of (presRes.results || [])) {
    if (ahora - Number(p.last_seen) <= 3 * 60 * 1000) presencia[p.usuario] = Number(p.last_seen);
  }

  return { info, eventos, lideres, jovenes, asistenciaDiaria, finanzas, bannerMedia, alertasFaltas, presencia };
}

async function filaJovenPorIndice(env, filaNum) {
  const idx = Number(filaNum) - 2;
  if (!Number.isInteger(idx) || idx < 0) return null;
  const res = await env.DB.prepare("SELECT id FROM jovenes ORDER BY nombre_completo ASC LIMIT 1 OFFSET ?").bind(idx).first();
  return res ? res.id : null;
}

async function filaLiderPorIndice(env, filaNum) {
  const idx = Number(filaNum) - 2;
  if (!Number.isInteger(idx) || idx < 0) return null;
  const res = await env.DB.prepare("SELECT usuario FROM lideres ORDER BY usuario ASC LIMIT 1 OFFSET ?").bind(idx).first();
  return res ? res.usuario : null;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api")) {
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response("APP GAPE Worker activo", { status: 200 });
    }

    if (!env.DB) {
      return json({ status: "error", message: "Falta configurar el binding D1 'DB' (gape-db) en Cloudflare." }, 500);
    }

    try {
      if (request.method === "GET") {
        const action = (url.searchParams.get("action") || "getPublicData").trim();
        if (action === "ping") {
          return json({ status: "ok", backend: "cloudflare-d1", timestamp: new Date().toISOString() });
        }
        if (action === "getPublicData") {
          const data = await leerTablasComoArreglos(env);
          const bannerPublico = data.bannerMedia.map((r, i) => i === 0 ? r : r.map((c, k) => (k === 6 || k === 9) ? "" : c));
          return json({ status: "ok", info: data.info, eventos: data.eventos, bannerMedia: bannerPublico, presencia: data.presencia });
        }
        if (action === "login") {
          let user = (url.searchParams.get("user") || "").trim().toLowerCase();
          if (!user) return json({ status: "error", message: "Usuario vacío" });
          if (!user.startsWith("@")) user = "@" + user;
          const lid = await env.DB.prepare("SELECT usuario, nombre, correo, rol, color, estado, asistencias, zona, funcion_correo FROM lideres WHERE LOWER(usuario) = ?").bind(user).first();
          if (!lid) return json({ status: "error", message: "Usuario no registrado en Líderes." });
          if (String(lid.estado || "").toLowerCase() !== "activo") {
            return json({ status: "error", message: "Tu usuario está pendiente de aprobación." });
          }
          await env.DB.prepare("INSERT INTO presencia (usuario, last_seen) VALUES (?, ?) ON CONFLICT(usuario) DO UPDATE SET last_seen = excluded.last_seen")
            .bind(lid.usuario, Date.now()).run();
          const data = await leerTablasComoArreglos(env);
          return json({ status: "ok", perfil: [lid.usuario, lid.nombre, lid.correo, lid.rol, lid.color, lid.estado, lid.asistencias, lid.zona, lid.funcion_correo || "lideres"], ...data });
        }
        if (action === "pendientes") {
          if (!(await actorTavo(env, url.searchParams.get("actor")))) return SOLO_TAVO();
          const r = await env.DB.prepare("SELECT usuario, nombre, correo, rol FROM lideres WHERE estado = 'Pendiente' ORDER BY usuario ASC").all();
          return json({ status: "ok", pendientes: r.results || [], roles: ROLES, funciones: FUNCIONES });
        }
        if (action === "destinatarios") {
          const a = await actorActivo(env, url.searchParams.get("actor"));
          const esT = a && String(a.usuario).toLowerCase() === "@tavo";
          const fuente = url.searchParams.get("fuente") === "jovenes" ? "jovenes" : "lideres";
          if (fuente === "lideres" && !esT) return SOLO_TAVO();
          if (fuente === "jovenes" && !(esT || (a && a.funcion_correo === "notigape"))) return SOLO_TAVO();
          const q = fuente === "lideres"
            ? "SELECT nombre, correo FROM lideres WHERE estado = 'Activo' AND correo <> '' ORDER BY nombre ASC"
            : "SELECT nombre_completo AS nombre, correo FROM jovenes WHERE correo IS NOT NULL AND correo <> '' ORDER BY nombre_completo ASC";
          const r = await env.DB.prepare(q).all();
          return json({ status: "ok", fuente, destinatarios: (r.results || []).filter(x => correoValido(x.correo)) });
        }
        if (action === "testCorreo") {
          const t = await actorTavo(env, url.searchParams.get("actor"));
          if (!t) return SOLO_TAVO();
          if (!env.RESEND_API_KEY) return json({ status: "error", message: "Falta el secreto RESEND_API_KEY en el Worker." });
          const cuenta = BUZONES_GAPE[url.searchParams.get("cuenta")] ? url.searchParams.get("cuenta") : "admin";
          const para = correoValido(url.searchParams.get("to")) ? url.searchParams.get("to").trim() : t.correo;
          if (!correoValido(para)) return json({ status: "error", message: "Indica ?to=correo@dominio.com" });
          const ok = await enviarCorreoSiConfigurado(env, { desde: BUZONES_GAPE[cuenta], to: para, subject: "Prueba GAPE desde " + BUZONES_GAPE[cuenta], html: "<p>Prueba de envío correcta.</p>" });
          return json({ status: ok ? "ok" : "error", cuenta: BUZONES_GAPE[cuenta], to: para, message: ok ? "Enviado" : "Falló el envío; revisa los logs del Worker (wrangler tail)." });
        }
        return json({ status: "error", message: "Acción GET no soportada: " + action }, 400);
      }

      if (request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const action = String(body.action || "").trim();

        if (action === "heartbeatLider") {
          if (body.usuario) {
            await env.DB.prepare("INSERT INTO presencia (usuario, last_seen) VALUES (?, ?) ON CONFLICT(usuario) DO UPDATE SET last_seen = excluded.last_seen")
              .bind(String(body.usuario).trim(), Number(body.timestamp) || Date.now()).run();
          }
          const data = await leerTablasComoArreglos(env);
          return json({ status: "ok", presencia: data.presencia });
        }
        if (action === "solicitarAcceso") {
          let user = String(body.usuario || "").trim();
          if (!user.startsWith("@")) user = "@" + user;
          const existe = await env.DB.prepare("SELECT usuario FROM lideres WHERE LOWER(usuario) = ?").bind(user.toLowerCase()).first();
          if (existe) return json({ status: "error", message: "Ese usuario ya existe o está pendiente." });
          const correo = String(body.correo || "").trim() || resolverCorreoLider(body.rol, "");
          await env.DB.prepare("INSERT INTO lideres (usuario, nombre, correo, rol, color, estado, asistencias, zona) VALUES (?, ?, ?, ?, ?, 'Pendiente', 0, '')")
            .bind(user, String(body.nombre || "").trim(), correo, normalizarRol(body.rol), colorPorDefecto(user)).run();
          return json({ status: "ok", message: "Solicitud enviada. @tavo activará tu cuenta." });
        }
        if (action === "inscribirJoven") {
          if (body.web) return json({ status: "ok" });
          const nombre = String(body.nombre || "").trim().replace(/\s+/g, " ").slice(0, 120);
          const tel = String(body.telefono || "").trim().slice(0, 30);
          const correo = String(body.correo || "").trim().slice(0, 120);
          const dir = String(body.direccion || "").trim().slice(0, 200);
          if (nombre.length < 5 || !tel || !dir) return json({ status: "error", message: "Completa nombre, teléfono y dirección." }, 400);
          if (correo && !correoValido(correo)) return json({ status: "error", message: "El correo no es válido." }, 400);
          const ya = await env.DB.prepare("SELECT id FROM jovenes WHERE LOWER(nombre_completo) = ?").bind(nombre.toLowerCase()).first();
          if (ya) return json({ status: "error", message: "Ya estás registrado. Un líder se comunicará contigo." });
          const id = "J-" + Date.now() + "-" + Math.floor(Math.random() * 900 + 100);
          await env.DB.prepare(`INSERT INTO jovenes (id, fecha_registro, nombre_completo, fecha_nacimiento, telefono, invitado_por, lider_asignado, color_marca, asistencias_estudio, asistencias_servicio, total_asistencias, correo, direccion, faltas_seguidas, estado, excusa_hasta, motivo_excusa)
            VALUES (?, ?, ?, ?, ?, ?, '', '#9AA3AF', 0, 0, 0, ?, ?, 0, 'No activo', '', '')`)
            .bind(id, isoHoy(), nombre, String(body.fechaNacimiento || "").slice(0, 10), tel, String(body.invitadoPor || "").trim().slice(0, 120), correo, dir).run();
          return json({ status: "ok", id });
        }
        if (action === "guardarEvento") {
          const id = String(body.id || "EV-" + Date.now()).trim();
          const soloLideres = /\[lideres\]/i.test(String(body.actividad || "")) || id.startsWith("LID-") ? 1 : 0;
          await env.DB.prepare(`
            INSERT INTO eventos (id, fecha, hora, actividad, lugar, ultimo_editor, color_editor, solo_lideres)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              fecha=excluded.fecha, hora=excluded.hora, actividad=excluded.actividad,
              lugar=excluded.lugar, ultimo_editor=excluded.ultimo_editor, color_editor=excluded.color_editor,
              solo_lideres=excluded.solo_lideres
          `).bind(id, body.fecha || "", body.hora || "", body.actividad || "", body.lugar || "", body.ultimoEditor || "", body.colorEditor || "#FF7A00", soloLideres).run();
          return json({ status: "ok", id });
        }
        if (action === "eliminarEvento") {
          if (body.id) await env.DB.prepare("DELETE FROM eventos WHERE id = ?").bind(String(body.id).trim()).run();
          return json({ status: "ok" });
        }
        if (action === "guardarAnuncioBanner") {
          const a = await actorActivo(env, body.actor || body.autor);
          if (!a) return json({ status: "error", message: "Inicia sesión para publicar." }, 403);
          const titulo = String(body.titulo || "").trim(), mensaje = String(body.mensaje || "").trim();
          const fuente = String(body.fuente || "Montserrat"), media = String(body.mediaUrl || ""), tipo = String(body.tipoMedia || "texto");
          if (body.id) {
            const id = String(body.id).trim();
            await env.DB.prepare("UPDATE banner_media SET titulo=?, mensaje=?, fuente=?, media_url=?, tipo_media=?, actualizado_en=?, editado_por=? WHERE id=?")
              .bind(titulo, mensaje, fuente, media, tipo, isoHoy(), a.usuario, id).run();
            return json({ status: "ok", id });
          }
          const id = "BAN-" + Date.now();
          await env.DB.prepare("INSERT INTO banner_media (id, titulo, mensaje, fuente, media_url, tipo_media, autor, fecha_publicacion) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
            .bind(id, titulo, mensaje, fuente, media, tipo, a.nombre || a.usuario, isoHoy()).run();
          return json({ status: "ok", id });
        }
        if (action === "eliminarAnuncioBanner") {
          if (!(await actorActivo(env, body.actor))) return json({ status: "error", message: "Inicia sesión." }, 403);
          if (body.id) await env.DB.prepare("DELETE FROM banner_media WHERE id = ?").bind(String(body.id).trim()).run();
          return json({ status: "ok" });
        }
        if (action === "resolverSolicitud") {
          const t = await actorTavo(env, body.actor);
          if (!t) return SOLO_TAVO();
          const p = await buscarLider(env, body.usuario);
          if (!p) return json({ status: "error", message: "Usuario no encontrado" }, 404);
          if (body.aprobar) {
            await env.DB.prepare("UPDATE lideres SET estado='Activo', funcion_correo=?, aprobado_por=?, fecha_aprobacion=? WHERE usuario=?")
              .bind(normalizarFuncion(body.funcionCorreo), t.usuario, isoHoy(), p.usuario).run();
          } else {
            await env.DB.prepare("UPDATE lideres SET estado='Rechazado' WHERE usuario=?").bind(p.usuario).run();
          }
          return json({ status: "ok" });
        }
        if (action === "asignarFuncionCorreo") {
          if (!(await actorTavo(env, body.actor))) return SOLO_TAVO();
          const p = await buscarLider(env, body.usuario);
          if (!p) return json({ status: "error", message: "Usuario no encontrado" }, 404);
          await env.DB.prepare("UPDATE lideres SET funcion_correo=? WHERE usuario=?").bind(normalizarFuncion(body.funcion), p.usuario).run();
          return json({ status: "ok", funcion: normalizarFuncion(body.funcion) });
        }
        if (action === "guardarFinanza") {
          const id = String(body.id || "FIN-" + Date.now()).trim();
          const prev = await env.DB.prepare("SELECT historial FROM finanzas WHERE id = ?").bind(id).first();
          const histPrev = prev ? String(prev.historial || "") : "";
          const nuevoMov = String(body.nuevoMovimiento || "").trim();
          const histFinal = nuevoMov ? (histPrev ? `${nuevoMov} | ${histPrev}` : nuevoMov) : histPrev;
          await env.DB.prepare(`
            INSERT INTO finanzas (id, tipo, nombre, meta_monto, actual_monto, fecha_registro, responsable, notas_pagos, historial)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              tipo=excluded.tipo, nombre=excluded.nombre, meta_monto=excluded.meta_monto,
              actual_monto=excluded.actual_monto, fecha_registro=excluded.fecha_registro,
              responsable=excluded.responsable, notas_pagos=excluded.notas_pagos, historial=excluded.historial
          `).bind(id, body.tipo || "Fondo", body.nombre || "", Number(body.metaMonto) || 0, Number(body.actualMonto) || 0, body.fechaRegistro || isoHoy(), body.responsable || "", body.notasPagos || "", histFinal).run();
          return json({ status: "ok", id });
        }
        if (action === "eliminarFinanza") {
          if (body.id) await env.DB.prepare("DELETE FROM finanzas WHERE id = ?").bind(String(body.id).trim()).run();
          return json({ status: "ok" });
        }
        if (action === "guardarPagoProfe") {
          const pares = [
            ["Pago_Profe_Nombre", String(body.nombre || "").trim()],
            ["Pago_Profe_Llave", String(body.llave || "").trim()],
            ["Pago_Profe_Nequi", String(body.nequi || "").trim()],
          ];
          if (body.qr !== undefined) pares.push(["Pago_Profe_QR", String(body.qr || "").trim()]);
          for (const [campo, valor] of pares) {
            await env.DB.prepare("INSERT INTO info (campo, valor) VALUES (?, ?) ON CONFLICT(campo) DO UPDATE SET valor=excluded.valor")
              .bind(campo, valor).run();
          }
          return json({ status: "ok" });
        }
        if (action === "actualizarAsistencia") {
          const tipo = String(body.tipo || "joven").trim();
          const val = Math.max(0, Number(body.asistencias) || 0);
          if (tipo === "lider") {
            const usuario = await filaLiderPorIndice(env, body.fila);
            if (!usuario) return json({ status: "error", message: "Líder no encontrado" }, 404);
            await env.DB.prepare("UPDATE lideres SET asistencias = ? WHERE usuario = ?").bind(val, usuario).run();
          } else {
            const id = await filaJovenPorIndice(env, body.fila);
            if (!id) return json({ status: "error", message: "Joven no encontrado" }, 404);
            const cat = body.categoriaAsistencia === "servicio_gape" ? "servicio_gape" : "estudio_biblico";
            if (cat === "servicio_gape") {
              await env.DB.prepare("UPDATE jovenes SET asistencias_servicio = ?, total_asistencias = asistencias_estudio + ? WHERE id = ?").bind(val, val, id).run();
            } else {
              await env.DB.prepare("UPDATE jovenes SET asistencias_estudio = ?, total_asistencias = ? + asistencias_servicio WHERE id = ?").bind(val, val, id).run();
            }
          }
          return json({ status: "ok", asistencias: val });
        }
        if (action === "actualizarRolLider") {
          const usuario = await filaLiderPorIndice(env, body.fila);
          if (!usuario) return json({ status: "error", message: "Líder no encontrado" }, 404);
          await env.DB.prepare("UPDATE lideres SET rol = ? WHERE usuario = ?").bind(normalizarRol(body.rol), usuario).run();
          return json({ status: "ok" });
        }
        if (action === "actualizarEstadoJoven") {
          const id = await filaJovenPorIndice(env, body.fila);
          if (!id) return json({ status: "error", message: "Joven no encontrado" }, 404);
          const estado = body.activo ? "Activo" : "No activo";
          const color = body.activo ? String(body.colorActivo || "#0B2A4A") : "#9AA3AF";
          await env.DB.prepare("UPDATE jovenes SET estado = ?, color_marca = ? WHERE id = ?").bind(estado, color, id).run();
          return json({ status: "ok", estado, color });
        }
        if (action === "registrarExcusaJoven") {
          const id = await filaJovenPorIndice(env, body.fila);
          if (!id) return json({ status: "error", message: "Joven no encontrado" }, 404);
          await env.DB.prepare("UPDATE jovenes SET excusa_hasta = ?, motivo_excusa = ? WHERE id = ?")
            .bind(String(body.excusaHasta || "").trim(), String(body.motivo || "").trim(), id).run();
          return json({ status: "ok" });
        }
        if (action === "asignarJoven") {
          const id = await filaJovenPorIndice(env, body.fila);
          if (!id) return json({ status: "error", message: "Joven no encontrado" }, 404);
          const lider = String(body.liderAsignado || "").trim();
          const colorMarca = String(body.colorMarca || colorPorDefecto(lider)).trim();
          await env.DB.prepare("UPDATE jovenes SET lider_asignado = ?, color_marca = ?, estado = 'Activo' WHERE id = ?")
            .bind(lider, colorMarca, id).run();
          return json({ status: "ok", colorMarca });
        }
        if (action === "registrarAsistenciaDia") {
          const fecha = String(body.fecha || isoHoy()).trim();
          const apartado = String(body.tipo || "estudio_biblico").trim();
          const presentesSet = new Set((body.presentes || []).map(n => String(n || "").trim().toLowerCase()).filter(Boolean));
          const jovs = (await env.DB.prepare("SELECT id, nombre_completo FROM jovenes").all()).results || [];
          for (const j of jovs) {
            const nom = String(j.nombre_completo || "").trim();
            if (!nom) continue;
            const presente = presentesSet.has(nom.toLowerCase()) ? 1 : 0;
            await env.DB.prepare(`
              INSERT INTO asistencia_diaria (fecha, apartado, joven_nombre, presente)
              VALUES (?, ?, ?, ?)
              ON CONFLICT(fecha, apartado, joven_nombre) DO UPDATE SET presente=excluded.presente
            `).bind(fecha, apartado, nom, presente).run();
            const totals = await env.DB.prepare(`
              SELECT
                SUM(CASE WHEN apartado='estudio_biblico' AND presente=1 THEN 1 ELSE 0 END) as est,
                SUM(CASE WHEN apartado='servicio_gape' AND presente=1 THEN 1 ELSE 0 END) as ser
              FROM asistencia_diaria WHERE LOWER(joven_nombre)=?
            `).bind(nom.toLowerCase()).first();
            const est = Number(totals?.est) || 0;
            const ser = Number(totals?.ser) || 0;
            await env.DB.prepare("UPDATE jovenes SET asistencias_estudio=?, asistencias_servicio=?, total_asistencias=? WHERE id=?")
              .bind(est, ser, est + ser, j.id).run();
          }
          return json({ status: "ok", fecha, apartado });
        }
        if (action === "enviarDifusion") {
          if (!(await actorTavo(env, body.actor))) return SOLO_TAVO();
          const cuenta = BUZONES_GAPE[body.cuenta] ? body.cuenta : "admin";
          const desde = BUZONES_GAPE[cuenta];
          const lista = [...new Set((Array.isArray(body.destinatarios) ? body.destinatarios : []).map(c => String(c).trim().toLowerCase()).filter(correoValido))];
          if (!lista.length) return json({ status: "error", message: "Selecciona al menos un destinatario." }, 400);
          const asunto = String(body.asunto || "Aviso GAPE").trim();
          const html = `<div style="font-family:sans-serif;max-width:560px;margin:auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px">
              <h2 style="color:#0B2A4A;margin-top:0">${esc(asunto)}</h2>
              <p style="line-height:1.5;color:#132238">${esc(body.mensaje).replace(/\n/g, "<br>")}</p>
              <hr style="border:0;border-top:1px solid #e2e8f0;margin:16px 0">
              <small style="color:#64748B">Enviado por GAPE · ${esc(desde)}</small>
            </div>`;
          let enviados = 0;
          for (let i = 0; i < lista.length; i += 50) {
            const lote = lista.slice(i, i + 50);
            if (await enviarCorreoSiConfigurado(env, { desde, to: [desde], bcc: lote, subject: asunto, html })) enviados += lote.length;
          }
          return json({ status: "ok", enviadoViaApi: enviados > 0, enviados, total: lista.length, message: enviados ? `Enviado a ${enviados} destinatarios desde ${desde}` : "No se envió: configura RESEND_API_KEY (ver pasos)." });
        }
        return json({ status: "error", message: "Acción POST no soportada: " + action }, 400);
      }

      return json({ status: "error", message: "Método no permitido" }, 405);
    } catch (err) {
      return json({ status: "error", message: err.message || String(err) }, 500);
    }
  }
};
