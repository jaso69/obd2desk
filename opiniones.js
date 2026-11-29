/* OBD2Desk · opiniones de los usuarios (portada): lista publicada y formulario.
   Habla con /api/opiniones (función de Vercel + Neon). Textos según <html lang>. */
(function () {
  "use strict";
  var raiz = document.getElementById("opiniones");
  if (!raiz) return;
  var en = document.documentElement.lang === "en";
  var T = en ? {
    cargando: "Loading reviews…", vacio: "No reviews yet. Be the first!", errorLista: "Reviews couldn't be loaded right now.",
    opiniones: function (n) { return n === 1 ? "1 review" : n + " reviews"; },
    de5: function (n) { return n + " out of 5 stars"; },
    tipos: { opinion: "Review", idea: "Idea", problema: "Problem" },
    respuesta: "Reply from OBD2Desk", mas: "Show more reviews",
    enviando: "Sending…", ok: "Thanks! Your review will appear here once we've checked it.",
    errores: { nombre: "Write your name (at least 2 characters).", tipo: "Choose the type of message.",
      estrellas: "Choose a rating from 1 to 5 stars.", mensaje: "Write a message of at least 10 characters.",
      correo: "The email address doesn't look right.", acepto: "Please accept the privacy note.",
      enlaces: "Please remove the links from your message (we don't publish links).",
      limite: "You've already sent several messages. Please try again later.",
      otro: "It couldn't be sent. Please try again in a moment or email contact@obd2desk.com." },
    fecha: "en-GB"
  } : {
    cargando: "Cargando opiniones…", vacio: "Todavía no hay opiniones. ¡Sé el primero!", errorLista: "Ahora mismo no se pueden cargar las opiniones.",
    opiniones: function (n) { return n === 1 ? "1 opinión" : n + " opiniones"; },
    de5: function (n) { return n + " de 5 estrellas"; },
    tipos: { opinion: "Opinión", idea: "Idea", problema: "Problema" },
    respuesta: "Respuesta de OBD2Desk", mas: "Ver más opiniones",
    enviando: "Enviando…", ok: "¡Gracias! Tu opinión aparecerá aquí cuando la hayamos revisado.",
    errores: { nombre: "Escribe tu nombre (al menos 2 caracteres).", tipo: "Elige el tipo de mensaje.",
      estrellas: "Elige una puntuación de 1 a 5 estrellas.", mensaje: "Escribe un mensaje de al menos 10 caracteres.",
      correo: "El correo no parece correcto.", acepto: "Acepta la nota de privacidad.",
      enlaces: "Quita los enlaces del mensaje (no publicamos enlaces).",
      limite: "Ya has enviado varios mensajes. Vuelve a intentarlo más tarde.",
      otro: "No se ha podido enviar. Prueba de nuevo dentro de un rato o escríbenos a contact@obd2desk.com." },
    fecha: "es-ES"
  };
  var POR_PAGINA = 10;

  var lista = document.getElementById("op-lista");
  var resumen = document.getElementById("op-resumen");
  var mas = document.getElementById("op-mas");
  var todas = [], mostradas = 0;

  function el(etiqueta, clase, texto) {
    var e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function estrellas(n) {
    var s = el("span", "op-estrellas");
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", T.de5(n));
    s.textContent = "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
    return s;
  }
  function tarjeta(o) {
    var art = el("article", "op-tarjeta");
    var cab = el("div", "op-cabecera");
    cab.appendChild(estrellas(o.estrellas));
    cab.appendChild(el("strong", "op-nombre", o.nombre));
    cab.appendChild(el("span", "op-tipo op-tipo-" + o.tipo, T.tipos[o.tipo] || o.tipo));
    var f = new Date(o.creada), t = el("time", "op-fecha", f.toLocaleDateString(T.fecha, { day: "numeric", month: "long", year: "numeric" }));
    t.setAttribute("datetime", f.toISOString().slice(0, 10));
    cab.appendChild(t);
    art.appendChild(cab);
    var p = el("p", "op-mensaje", o.mensaje);
    if (o.idioma && o.idioma !== document.documentElement.lang) p.lang = o.idioma;
    art.appendChild(p);
    if (o.respuesta) {
      var r = el("div", "op-respuesta");
      r.appendChild(el("strong", "", T.respuesta));
      r.appendChild(el("p", "", o.respuesta));
      art.appendChild(r);
    }
    return art;
  }
  function mostrarMas() {
    var hasta = Math.min(todas.length, mostradas + POR_PAGINA);
    for (; mostradas < hasta; mostradas++) lista.appendChild(tarjeta(todas[mostradas]));
    mas.hidden = mostradas >= todas.length;
  }
  function cargar() {
    lista.textContent = "";
    lista.appendChild(el("p", "op-vacio", T.cargando));
    fetch("/api/opiniones/", { headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        todas = d.opiniones || []; mostradas = 0;
        lista.textContent = "";
        if (!todas.length) { lista.appendChild(el("p", "op-vacio", T.vacio)); resumen.hidden = true; return; }
        resumen.textContent = "";
        var nota = el("span", "op-media", String(d.media).replace(".", en ? "." : ","));
        resumen.appendChild(nota);
        resumen.appendChild(estrellas(Math.round(d.media)));
        resumen.appendChild(el("span", "op-total", T.opiniones(d.total)));
        resumen.hidden = false;
        mostrarMas();
      })
      .catch(function () { lista.textContent = ""; lista.appendChild(el("p", "op-vacio", T.errorLista)); });
  }
  mas.textContent = T.mas;
  mas.addEventListener("click", mostrarMas);
  cargar();

  // ---- formulario ----
  var form = document.getElementById("op-form");
  var estado = document.getElementById("op-estado");
  var boton = form.querySelector("button[type=submit]");
  function aviso(texto, clase) { estado.textContent = texto; estado.className = "op-estado " + (clase || ""); }
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = form.elements, marcada = form.querySelector("input[name=estrellas]:checked");
    var datos = {
      nombre: f.nombre.value.trim(), tipo: f.tipo.value, estrellas: marcada ? parseInt(marcada.value, 10) : 0,
      mensaje: f.mensaje.value.trim(), correo: f.correo.value.trim(), acepto: f.acepto.checked,
      web: f.web.value, idioma: en ? "en" : "es"
    };
    var fallo = datos.nombre.length < 2 ? "nombre" : !datos.estrellas ? "estrellas" : !datos.tipo ? "tipo" :
      datos.mensaje.length < 10 ? "mensaje" : (datos.correo && !/^\S+@\S+\.\S+$/.test(datos.correo)) ? "correo" :
      !datos.acepto ? "acepto" : null;
    if (fallo) { aviso(T.errores[fallo], "op-error"); return; }
    boton.disabled = true; aviso(T.enviando);
    fetch("/api/opiniones/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (x.ok) { form.reset(); aviso(T.ok, "op-ok"); }
        else aviso(T.errores[x.d.error] || T.errores.otro, "op-error");
      })
      .catch(function () { aviso(T.errores.otro, "op-error"); })
      .then(function () { boton.disabled = false; });
  });
})();
