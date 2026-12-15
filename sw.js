<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#FFFFFF" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800;900&family=Playfair+Display:wght@700;800&family=Pacifico&display=swap" rel="stylesheet" />
  <title>GAPE · Calendario y Gestión</title>
  <style>
    :root {
      --navy: #0B2A4A;
      --navy-2: #123B66;
      --o1: #FF7A00;
      --o2: #FFA733;
      --bg: #F5F6F8;
      --card: #FFFFFF;
      --ink: #132238;
      --muted: #64748B;
      --line: #E2E8F0;
      --inactive: #9AA3AF;
      --r: 14px;
    }
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Montserrat", system-ui, sans-serif;
      background: var(--bg);
      color: var(--ink);
    }
    .top {
      position: sticky; top: 0; z-index: 20;
      background: #fff; border-bottom: 1px solid var(--line);
      padding: 10px 16px; display: flex; justify-content: space-between; align-items: center;
    }
    .brand { font-weight: 900; font-size: 1.35rem; color: var(--navy); cursor: pointer; }
    .brand span { color: var(--o1); }
    .wrap { max-width: 680px; margin: 0 auto; padding: 14px 14px 96px; }
    .view { display: none; }
    .view.on { display: block; }
    .card {
      background: var(--card); border: 1px solid var(--line);
      border-radius: var(--r); padding: 16px; margin-bottom: 14px;
    }
    .card.dark { background: linear-gradient(145deg, var(--navy), var(--navy-2)); color: #fff; }
    .card.dark .muted { color: rgba(255,255,255,.8); }
    .k { font-size: .7rem; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; color: var(--o1); }
    .card.dark .k { color: var(--o2); }
    .muted { color: var(--muted); font-size: .84rem; margin-top: 4px; }
    .row { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .btn {
      border: 0; border-radius: 10px; padding: 8px 12px; font-weight: 700; font-size: .8rem;
      cursor: pointer; background: linear-gradient(135deg, var(--o1), var(--o2)); color: #fff;
      display: inline-flex; align-items: center; gap: 6px; text-decoration: none;
    }
    .btn.navy { background: var(--navy); color: #fff; }
    .btn.gray { background: var(--inactive); color: #fff; }
    .btn.s { background: #E2E8F0; color: var(--ink); }
    .btn.w { width: 100%; justify-content: center; margin-top: 10px; }
    input, select, textarea {
      width: 100%; padding: 9px 11px; border-radius: 10px;
      border: 1px solid #CBD5E1; font-family: inherit; font-size: .88rem; margin-top: 6px;
    }
    details.plegable {
      border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px;
      background: #F8FAFC; margin-top: 10px;
    }
    details.plegable > summary {
      font-weight: 800; color: var(--navy); cursor: pointer; list-style: none;
      display: flex; justify-content: space-between; align-items: center;
    }
    .av {
      width: 36px; height: 36px; border-radius: 50%; color: #fff;
      font-weight: 800; font-size: .8rem; display: grid; place-items: center; flex-shrink: 0;
    }
    .item-row {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      padding: 10px 0; border-bottom: 1px solid var(--line); flex-wrap: wrap;
    }
    .item-row:last-child { border-bottom: 0; }
    .dir-box {
      margin-top: 6px; padding: 8px 10px; border-radius: 8px;
      background: #EEF2F6; font-size: .78rem; color: var(--ink); display: none;
    }
    .dir-box.on { display: block; }
    .banner-anuncio {
      border: 1px solid #FED7AA; background: #FFF7ED; border-radius: 12px;
      padding: 12px; margin-bottom: 12px;
    }
    .map-frame { width: 100%; height: 185px; border: 0; border-radius: 10px; margin-top: 10px; }
    .nav {
      position: fixed; left: 0; right: 0; bottom: 0; background: #fff;
      border-top: 1px solid var(--line); display: flex; justify-content: space-around; padding: 8px 6px;
    }
    .nav button {
      border: 0; background: transparent; font-weight: 700; font-size: .72rem;
      color: var(--muted); cursor: pointer; padding: 6px 8px; border-radius: 8px;
    }
    .nav button.on { color: var(--navy); background: #F1F5F9; }
    .toast {
      position: fixed; left: 50%; bottom: 76px; transform: translateX(-50%);
      background: var(--navy); color: #fff; padding: 10px 16px; border-radius: 999px;
      font-size: .82rem; font-weight: 700; opacity: 0; transition: .2s; pointer-events: none; z-index: 50;
    }
    .toast.on { opacity: 1; }
  </style>
</head>
<body>
  <header class="top">
    <div class="brand" id="go-cal">G<span>A</span>PE</div>
    <div style="display:flex;gap:8px;align-items:center">
      <button class="btn s" id="btn-recargar">↻ Actualizar</button>
      <button class="btn navy" id="btn-cuenta">Acceso</button>
    </div>
  </header>

  <main class="wrap">
    <!-- CALENDARIO + ANUNCIOS DEL BANNER -->
    <section class="view on" id="v-cal">
      <div class="card">
        <div class="row">
          <div>
            <div class="k">Tablero de anuncios y calendario</div>
            <h2 style="margin:4px 0 0">Calendario GAPE</h2>
          </div>
          <button class="btn" id="btn-abrir-anuncio" style="display:none">+ Anuncio / Media</button>
        </div>
        <div id="cal-anuncios" style="margin-top:12px"></div>
      </div>

      <div class="card" id="form-anuncio-box" style="display:none">
        <div class="k">Nuevo anuncio multimedia (Límite config: 250 MB)</div>
        <label>Título llamativo (con emojis)</label>
        <input type="text" id="an-titulo" placeholder="Ej. 🔥 ¡Noche de Avivamiento GAPE!" />
        <label>Mensaje</label>
        <textarea id="an-mensaje" rows="2" placeholder="Escribe el anuncio para todos..."></textarea>
        <label>Tipo de letra</label>
        <select id="an-fuente">
          <option value="Montserrat">Montserrat (Moderna)</option>
          <option value="Playfair Display">Playfair Display (Elegante)</option>
          <option value="Pacifico">Pacifico (Expresiva)</option>
        </select>
        <label>Imagen o video (hasta 250 MB)</label>
        <input type="file" id="an-archivo" accept="image/*,video/*" />
        <button class="btn w" id="btn-guardar-anuncio">Publicar en Calendario</button>
      </div>
    </section>

    <!-- LÍDERES -->
    <section class="view" id="v-lid">
      <div class="card">
        <div class="k">Liderazgo unificado</div>
        <h2 style="margin:4px 0 0">Líderes y Roles</h2>
        <div id="lideres-unificados" style="margin-top:10px"></div>
      </div>

      <details class="plegable" id="plegable-cumples" open>
        <summary>
          <span>🎂 Cumpleaños (solo jóvenes Activos)</span>
          <span>▾</span>
        </summary>
        <div id="lista-cumples-activos" style="margin-top:8px"></div>
      </details>

      <details class="plegable" id="plegable-jovenes" open>
        <summary>
          <span>👥 Listado de Jóvenes (Activo/No activo · Dirección · Excusa)</span>
          <span>▾</span>
        </summary>
        <div id="lista-jovenes-gestion" style="margin-top:8px"></div>
      </details>

      <!-- REPORTE SEMANAL EXCLUSIVO PARA @tavo -->
      <div class="card" id="card-reporte-tavo" style="display:none">
        <div class="k">Exclusivo @tavo · Control de 3 y 4 inasistencias</div>
        <div class="row" style="margin-top:4px">
          <h2 style="margin:0">Reporte Semanal de Seguimiento</h2>
          <button class="btn navy" id="btn-descargar-reporte-tavo">⬇ Descargar reporte (.csv)</button>
        </div>
        <p class="muted">Incluye nombre del líder, nombre del joven, faltas seguidas por día y si fue contactado (Sí / No).</p>
        <div id="tabla-reporte-tavo" style="margin-top:10px"></div>
      </div>
    </section>

    <!-- INFO CON BANNER PERMANENTE FIJO -->
    <section class="view" id="v-info">
      <div class="card dark" id="banner-fijo-gape">
        <div class="k">Información oficial · Fijo</div>
        <h2 style="margin:4px 0 8px">Ministerio GAPE</h2>
        <p class="muted" style="margin:0 0 8px"><b>Teléfono GAPE:</b> <span id="info-tel">+57 300 000 0000</span></p>
        <p class="muted" style="margin:0 0 10px"><b>Ubicación:</b> <span id="info-dir">Iglesia · Cartagena, Bolívar</span></p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn" id="info-ig" href="https://www.instagram.com/gape.tda" target="_blank" rel="noopener">Instagram ↗</a>
          <a class="btn s" id="info-map-link" href="https://maps.app.goo.gl/vdU1UZB4EVB2MXDdA" target="_blank" rel="noopener">Ver en Google Maps ↗</a>
        </div>
        <iframe class="map-frame" loading="lazy"
          src="https://maps.google.com/maps?q=Ministerio+Internacional+Tabernaculo+de+Adoracion+San+Pedro+Cartagena&t=&z=16&ie=UTF8&iwloc=&output=embed"
          title="Mapa de ubicación de la iglesia"></iframe>
      </div>
    </section>

    <!-- ACCESO -->
    <section class="view" id="v-acc">
      <div class="card">
        <div class="k">Sesión de líder</div>
        <h2 style="margin:4px 0 0">Ingresar</h2>
        <label>Usuario corto (ej. @tavo)</label>
        <input type="text" id="inp-usuario" placeholder="@usuario" />
        <button class="btn w" id="btn-entrar">Entrar</button>
        <button class="btn s w" id="btn-salir" style="display:none">Cerrar sesión</button>
      </div>
    </section>
  </main>

  <nav class="nav" id="nav">
    <button class="on" data-v="cal">Calendario</button>
    <button id="tab-lid" data-v="lid" style="display:none">Líderes</button>
    <button data-v="info">Info</button>
    <button data-v="acc">Acceso</button>
  </nav>

  <div class="toast" id="toast"></div>

  <script>
    const API_URL = "https://script.google.com/macros/s/AKfycbxwiVxpPfgD0ATe5p94EM0saXtbp9Wnc3n6mpZPoCZtVGm_7BXFezSXS7GPpJ3paszS/exec";
    const LIMITE_ARCHIVO_MB = 250; // Configurado por encima de 100 MB

    let currentUser = null;
    let state = {
      lideres: [],
      jovenes: [],
      alertasFaltas: [],
      bannerMedia: [],
      info: []
    };

    const $ = id => document.getElementById(id);
    const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
    const toast = m => { const t = $("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("on"), 2800); };

    async function api(body, qs) {
      const url = body ? API_URL : `${API_URL}?${qs}`;
      const opts = body
        ? { method: "POST", redirect: "follow", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) }
        : { method: "GET", redirect: "follow" };
      const r = await fetch(url, opts);
      return r.json();
    }

    function show(v) {
      document.querySelectorAll(".view").forEach(el => el.classList.toggle("on", el.id === "v-" + v));
      document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
    }

    $("nav").addEventListener("click", e => {
      const b = e.target.closest("button");
      if (b) show(b.dataset.v);
    });
    $("go-cal").onclick = () => show("cal");
    $("btn-cuenta").onclick = () => show("acc");

    function esUsuarioTavo() {
      return currentUser && String(currentUser[0] || "").trim().toLowerCase() === "@tavo";
    }

    function renderBannerFijo() {
      (state.info || []).slice(1).forEach(([k, v]) => {
        const key = String(k || "").trim().toLowerCase();
        const val = String(v || "").trim();
        if (!val) return;
        if (key === "telefono" || key === "numero_gape") $("info-tel").textContent = val;
        if (key === "ubicacion") $("info-dir").textContent = val;
        if (key === "link_instagram" && val.startsWith("http")) $("info-ig").href = val;
        if (key === "link_ubicacion" && val.startsWith("http")) $("info-map-link").href = val;
      });
    }

    function renderAnunciosCalendario() {
      $("btn-abrir-anuncio").style.display = currentUser ? "" : "none";
      const rows = (state.bannerMedia || []).slice(1).filter(r => r && (r[1] || r[2] || r[4]));
      if (!rows.length) {
        $("cal-anuncios").innerHTML = `<p class="muted">No hay anuncios publicados todavía.</p>`;
        return;
      }
      $("cal-anuncios").innerHTML = rows.slice().reverse().map(r => {
        const fuente = esc(r[3] || "Montserrat");
        const mediaUrl = String(r[4] || "").trim();
        const tipoMedia = String(r[5] || "").toLowerCase();
        let mediaHtml = "";
        if (mediaUrl) {
          mediaHtml = tipoMedia.startsWith("video") || /\.(mp4|webm|mov)$/i.test(mediaUrl)
            ? `<video src="${esc(mediaUrl)}" controls style="width:100%;max-height:280px;border-radius:10px;margin-top:8px"></video>`
            : `<img src="${esc(mediaUrl)}" alt="" style="width:100%;max-height:280px;object-fit:cover;border-radius:10px;margin-top:8px" />`;
        }
        return `<div class="banner-anuncio" style="font-family:'${fuente}',sans-serif">
          <div style="font-weight:800;font-size:1rem">${esc(r[1] || "Anuncio")}</div>
          <div style="margin-top:4px;font-size:.9rem">${esc(r[2] || "")}</div>
          ${mediaHtml}
          <div class="muted" style="font-size:.72rem">Publicado por ${esc(r[6] || "Líder")}</div>
        </div>`;
      }).join("");
    }

    $("btn-abrir-anuncio").onclick = () => {
      const box = $("form-anuncio-box");
      box.style.display = box.style.display === "none" ? "" : "none";
    };

    $("btn-guardar-anuncio").onclick = async () => {
      if (!currentUser) return toast("Inicia sesión como líder");
      const file = $("an-archivo").files[0];
      let mediaUrl = "";
      let tipoMedia = "texto";
      if (file) {
        const mb = file.size / (1024 * 1024);
        if (mb > LIMITE_ARCHIVO_MB) return toast(`Supera el límite de ${LIMITE_ARCHIVO_MB} MB`);
        tipoMedia = file.type.startsWith("video/") ? "video" : "imagen";
        // Si el archivo es pequeño (<2 MB) puede ir en dataURL; si es grande (>2 MB) sube a tu storage externo y pega la URL
        if (mb <= 2) {
          mediaUrl = await new Promise((res, rej) => {
            const fr = new FileReader();
            fr.onload = () => res(fr.result);
            fr.onerror = rej;
            fr.readAsDataURL(file);
          });
        } else {
          mediaUrl = prompt(`Archivo de ${mb.toFixed(1)} MB detectado. Pega la URL pública del archivo subido a tu almacenamiento (>100 MB):`) || "";
        }
      }
      const res = await api({
        action: "guardarAnuncioBanner",
        titulo: $("an-titulo").value.trim(),
        mensaje: $("an-mensaje").value.trim(),
        fuente: $("an-fuente").value,
        mediaUrl,
        tipoMedia,
        autor: currentUser[0]
      });
      if (res.status === "ok") {
        $("an-titulo").value = "";
        $("an-mensaje").value = "";
        $("an-archivo").value = "";
        $("form-anuncio-box").style.display = "none";
        toast("Anuncio publicado ✓");
        await cargar();
      } else toast(res.message || "Error");
    };

    function renderLideres() {
      if (!currentUser) return;

      // Líderes unificados + rol editable
      const lideres = (state.lideres || []).slice(1).map((r, i) => ({ r, fila: i + 2 })).filter(x => x.r[0]);
      $("lideres-unificados").innerHTML = lideres.map(({ r, fila }) => {
        const u = esc(r[0]);
        const nom = esc(r[1] || r[0]);
        const rolActual = String(r[3] || "Líder Joven");
        const color = esc(r[4] || "#0B2A4A");
        return `<div class="item-row">
          <div style="display:flex;align-items:center;gap:10px">
            <div class="av" style="background:${color}">${u.replace("@","").slice(0,2).toUpperCase()}</div>
            <div>
              <b>${nom}</b> <span class="muted">(${u})</span>
              <div class="muted">Rol: <b>${esc(rolActual)}</b></div>
            </div>
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            <select data-rol-fila="${fila}" style="width:auto;margin-top:0;padding:6px 8px;font-size:.78rem">
              <option value="Pastor"${rolActual==="Pastor"?" selected":""}>Pastor</option>
              <option value="Líder de Apoyo"${rolActual==="Líder de Apoyo"?" selected":""}>Líder de Apoyo</option>
              <option value="Líder Joven"${rolActual==="Líder Joven"?" selected":""}>Líder Joven</option>
            </select>
            <button class="btn s" data-guardar-rol="${fila}">Guardar rol</button>
          </div>
        </div>`;
      }).join("");

      const jovenes = (state.jovenes || []).slice(1).map((r, i) => ({ r, fila: i + 2 })).filter(x => x.r[2]);
      const hoy = new Date();
      const dHoy = hoy.getDate(), mHoy = hoy.getMonth() + 1;

      // Cumpleaños SOLO de jóvenes Activos (NUNCA de No activo)
      const cumplesActivos = jovenes.filter(({ r }) => {
        const est = String(r[14] || "Activo").trim().toLowerCase();
        if (est === "no activo") return false;
        const fStr = String(r[3] || "").trim();
        const m = fStr.match(/^(\d{1,2})\/(\d{1,2})\/\d{4}$/);
        if (!m) return false;
        return Number(m[1]) === dHoy && Number(m[2]) === mHoy;
      });

      $("lista-cumples-activos").innerHTML = cumplesActivos.length
        ? cumplesActivos.map(({ r }) => `<div class="item-row"><b>🎂 ${esc(r[2])}</b><span class="muted">Líder: ${esc(r[6] || "Sin líder")}</span></div>`).join("")
        : `<p class="muted">Hoy no hay cumpleaños entre jóvenes Activos.</p>`;

      // Listado de jóvenes: botón Activo / No activo (gris vs azul), pin de dirección y excusa
      $("lista-jovenes-gestion").innerHTML = jovenes.map(({ r, fila }) => {
        const nombre = String(r[2] || "");
        const lider = String(r[6] || "").trim();
        const estadoActual = String(r[14] || (lider ? "Activo" : "No activo")).trim();
        const esActivo = estadoActual.toLowerCase() === "activo";
        const colorEstado = esActivo ? (String(r[7] || "#0B2A4A")) : "#9AA3AF";
        const direccion = String(r[12] || "Sin dirección registrada").trim();
        const excusaHasta = String(r[15] || "").trim();

        return `<div class="item-row">
          <div style="flex:1;min-width:220px">
            <div style="display:flex;align-items:center;gap:8px">
              <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${esc(colorEstado)}"></span>
              <b style="color:${esActivo ? "var(--navy)" : "var(--muted)"}">${esc(nombre)}</b>
              <span class="muted">(${esc(estadoActual)}${!lider ? " · Sin líder" : ""})</span>
            </div>
            <div class="muted">Líder: <b>${esc(lider || "Ninguno")}</b>${excusaHasta ? ` · Excusa hasta: <b>${esc(excusaHasta)}</b>` : ""}</div>
            <div class="dir-box" id="dir-${fila}">📍 Dirección: ${esc(direccion)}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn ${esActivo ? "navy" : "gray"}" data-toggle-activo="${fila}" data-activo="${esActivo ? "1" : "0"}">
              ${esActivo ? "Activo" : "No activo"}
            </button>
            <button class="btn s" data-pin-dir="${fila}" title="Ver dirección">📌 Dirección</button>
            <button class="btn s" data-excusa="${fila}" title="Registrar excusa">Excusa</button>
          </div>
        </div>`;
      }).join("");

      // Reporte semanal exclusivo para @tavo
      if (esUsuarioTavo()) {
        $("card-reporte-tavo").style.display = "";
        const alertas = (state.alertasFaltas || []).slice(1).filter(r => r && r[4]);
        $("tabla-reporte-tavo").innerHTML = alertas.length
          ? alertas.map(r => `<div class="item-row">
              <div>
                <b>${esc(r[4])}</b> <span class="muted">(Líder: <b>${esc(r[3] || r[2])}</b>)</span>
                <div class="muted">Faltas seguidas: <b>${esc(r[6])}</b> · Semana: ${esc(r[1])}</div>
              </div>
              <span>Contactado: <b>${esc(r[7] || "No")}</b></span>
            </div>`).join("")
          : `<p class="muted">No hay alertas de 3 o 4 inasistencias registradas aún.</p>`;
      } else {
        $("card-reporte-tavo").style.display = "none";
      }
    }

    $("v-lid").addEventListener("click", async e => {
      if (!currentUser) return;

      const btnRol = e.target.closest("[data-guardar-rol]");
      if (btnRol) {
        const fila = Number(btnRol.dataset.guardarRol);
        const sel = document.querySelector(`[data-rol-fila="${fila}"]`);
        const res = await api({ action: "actualizarRolLider", fila, rol: sel.value });
        if (res.status === "ok") { toast("Rol actualizado ✓"); await cargar(); }
        return;
      }

      const btnAct = e.target.closest("[data-toggle-activo]");
      if (btnAct) {
        const fila = Number(btnAct.dataset.toggleActivo);
        const eraActivo = btnAct.dataset.activo === "1";
        const res = await api({ action: "actualizarEstadoJoven", fila, activo: !eraActivo });
        if (res.status === "ok") { toast(`Estado cambiado a ${res.estado} ✓`); await cargar(); }
        return;
      }

      const btnPin = e.target.closest("[data-pin-dir]");
      if (btnPin) {
        const fila = btnPin.dataset.pinDir;
        const box = $("dir-" + fila);
        if (box) box.classList.toggle("on");
        return;
      }

      const btnExc = e.target.closest("[data-excusa]");
      if (btnExc) {
        const fila = Number(btnExc.dataset.excusa);
        const hasta = prompt("Fecha límite de excusa (AAAA-MM-DD, ej. 2026-12-28) o vacío para quitar:");
        if (hasta === null) return;
        const motivo = hasta.trim() ? (prompt("Motivo (vacaciones, emergencia, etc.):") || "Excusa válida") : "";
        const res = await api({ action: "registrarExcusaJoven", fila, excusaHasta: hasta.trim(), motivo });
        if (res.status === "ok") { toast("Excusa actualizada ✓"); await cargar(); }
      }
    });

    $("btn-descargar-reporte-tavo").onclick = () => {
      if (!esUsuarioTavo()) return;
      const filas = (state.alertasFaltas || []).slice(1).filter(r => r && r[4]);
      const csvLineas = [
        ["Lider", "Joven", "Faltas_Seguidas", "Contactado", "Semana", "Fecha_Alerta"].join(","),
        ...filas.map(r => [
          `"${String(r[3] || r[2] || "").replace(/"/g, '""')}"`,
          `"${String(r[4] || "").replace(/"/g, '""')}"`,
          `"${String(r[6] || "").replace(/"/g, '""')}"`,
          `"${String(r[7] || "No").replace(/"/g, '""')}"`,
          `"${String(r[1] || "").replace(/"/g, '""')}"`,
          `"${String(r[8] || "").replace(/"/g, '""')}"`
        ].join(","))
      ].join("\n");
      const blob = new Blob(["\uFEFF" + csvLineas], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "reporte-semanal-gape-tavo.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast("Reporte semanal descargado ✓");
    };

    function aplicarSesion() {
      const logged = !!currentUser;
      $("tab-lid").style.display = logged ? "" : "none";
      $("btn-salir").style.display = logged ? "" : "none";
      $("btn-cuenta").textContent = logged ? String(currentUser[0]) : "Acceso";
      renderBannerFijo();
      renderAnunciosCalendario();
      renderLideres();
    }

    $("btn-entrar").onclick = async () => {
      const u = $("inp-usuario").value.trim();
      if (!u) return toast("Escribe tu usuario");
      const d = await api(null, `action=login&user=${encodeURIComponent(u)}`);
      if (d.status === "ok") {
        currentUser = d.perfil;
        localStorage.setItem("gape_user", d.perfil[0]);
        state = { ...state, ...d };
        aplicarSesion();
        toast(`Bienvenido, ${d.perfil[1]}`);
        show("cal");
      } else toast(d.message || "Error al entrar");
    };

    $("btn-salir").onclick = () => {
      localStorage.removeItem("gape_user");
      currentUser = null;
      state.alertasFaltas = [];
      aplicarSesion();
      show("cal");
    };

    async function cargar() {
      const saved = currentUser ? currentUser[0] : localStorage.getItem("gape_user");
      if (saved) {
        const d = await api(null, `action=login&user=${encodeURIComponent(saved)}`);
        if (d.status === "ok") {
          currentUser = d.perfil;
          state = { ...state, ...d };
          aplicarSesion();
          return;
        }
      }
      const pub = await api(null, "action=getPublicData");
      if (pub.status === "ok") {
        state.info = pub.info || [];
        state.bannerMedia = pub.bannerMedia || [];
        aplicarSesion();
      }
    }

    $("btn-recargar").onclick = () => cargar().then(() => toast("Actualizado ✓"));

    renderBannerFijo();
    cargar();
  </script>
</body>
</html>
