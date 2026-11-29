/* OBD2Desk · moderación de opiniones (habla con /api/admin; la contraseña es ADMIN_CLAVE de Vercel). */
(function () {
  "use strict";
  var clave = sessionStorage.getItem("obd2desk-admin") || "";
  var $ = function (id) { return document.getElementById(id); };
  var TIPOS = { opinion: "Opinión", idea: "Idea", problema: "Problema" };

  function api(metodo, datos) {
    return fetch("/api/admin/", {
      method: metodo,
      headers: { Authorization: "Bearer " + clave, "Content-Type": "application/json" },
      body: datos ? JSON.stringify(datos) : undefined
    }).then(function (r) {
      if (r.status === 401) { salir("Contraseña incorrecta. Es la variable ADMIN_CLAVE de Vercel (mínimo 12 caracteres; tras cambiarla, Redeploy)."); throw new Error("401"); }
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  function el(etiqueta, clase, texto) {
    var e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function boton(texto, clase, accion) {
    var b = el("button", "boton boton-peque " + clase, texto);
    b.type = "button";
    b.addEventListener("click", accion);
    return b;
  }
  function hacer(datos, confirmar) {
    if (confirmar && !window.confirm(confirmar)) return;
    api("POST", datos).then(cargar).catch(function (e) { if (e.message !== "401") alert("Error: " + e.message); });
  }
  function tarjeta(o) {
    var art = el("article", "op-tarjeta" + (o.estado === "pendiente" ? " ad-pendiente" : ""));
    var cab = el("div", "op-cabecera");
    cab.appendChild(el("span", "op-estrellas", "★★★★★".slice(0, o.estrellas) + "☆☆☆☆☆".slice(0, 5 - o.estrellas)));
    cab.appendChild(el("strong", "op-nombre", o.nombre));
    cab.appendChild(el("span", "op-tipo op-tipo-" + o.tipo, TIPOS[o.tipo] || o.tipo));
    cab.appendChild(el("span", "op-tipo", o.estado === "pendiente" ? "PENDIENTE" : "Publicada"));
    cab.appendChild(el("span", "op-tipo", o.idioma.toUpperCase()));
    cab.appendChild(el("span", "op-fecha", new Date(o.creada).toLocaleString("es-ES")));
    art.appendChild(cab);
    art.appendChild(el("p", "op-mensaje", o.mensaje));
    if (o.correo) {
      var c = el("p", "op-privacidad"), a = el("a", "", o.correo);
      a.href = "mailto:" + o.correo; c.appendChild(document.createTextNode("Correo (privado): ")); c.appendChild(a);
      art.appendChild(c);
    }
    var resp = el("textarea", "ad-respuesta");
    resp.rows = 2; resp.maxLength = 1500; resp.placeholder = "Respuesta pública de OBD2Desk (opcional)";
    resp.value = o.respuesta || "";
    art.appendChild(resp);
    var acciones = el("div", "ad-acciones");
    if (o.estado === "pendiente") acciones.appendChild(boton("Aprobar y publicar", "boton-principal", function () { hacer({ accion: "aprobar", id: o.id }); }));
    else acciones.appendChild(boton("Ocultar", "boton-secundario", function () { hacer({ accion: "ocultar", id: o.id }); }));
    acciones.appendChild(boton("Guardar respuesta", "boton-secundario", function () { hacer({ accion: "responder", id: o.id, respuesta: resp.value }); }));
    acciones.appendChild(boton("Borrar", "ad-borrar", function () { hacer({ accion: "borrar", id: o.id }, "¿Borrar esta opinión para siempre?"); }));
    art.appendChild(acciones);
    return art;
  }
  function cargar() {
    return api("GET").then(function (d) {
      var l = $("ad-lista"), ops = d.opiniones || [];
      var pend = ops.filter(function (o) { return o.estado === "pendiente"; }).length;
      $("ad-cuenta").textContent = pend + " pendientes · " + (ops.length - pend) + " publicadas";
      l.textContent = "";
      if (!ops.length) l.appendChild(el("p", "op-vacio", "No hay opiniones."));
      ops.forEach(function (o) { l.appendChild(tarjeta(o)); });
      $("ad-entrar").hidden = true; $("ad-panel").hidden = false;
    });
  }
  function salir(motivo) {
    clave = ""; sessionStorage.removeItem("obd2desk-admin");
    $("ad-panel").hidden = true; $("ad-entrar").hidden = false; $("ad-error").textContent = motivo || "";
  }
  $("ad-entrar").addEventListener("submit", function (ev) {
    ev.preventDefault();
    clave = $("ad-clave").value; $("ad-error").textContent = "";
    cargar().then(function () { sessionStorage.setItem("obd2desk-admin", clave); $("ad-clave").value = ""; })
      .catch(function (e) { if (e.message !== "401") $("ad-error").textContent = "Error: " + e.message; });
  });
  $("ad-recargar").addEventListener("click", cargar);
  $("ad-salir").addEventListener("click", function () { salir(); });
  if (clave) cargar().catch(function () {});
})();
