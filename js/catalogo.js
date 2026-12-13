// Pinta el catálogo a partir de datos/tienda.json.
// Para añadir o cambiar productos solo hay que editar ese JSON.

const euros = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 2 });

function enlaceContacto(tienda, texto) {
  if (tienda.whatsapp) {
    return `https://wa.me/${tienda.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;
  }
  if (tienda.instagram) {
    return `https://ig.me/m/${tienda.instagram.replace(/^@/, "")}`;
  }
  return "#";
}

function escapar(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

function tarjeta(p, tienda) {
  const texto = tienda.mensaje_pedido.replace("{producto}", p.nombre).replace("{seccion}", p.categoria);
  const colores = (p.colores || []).map(c => `<span>${escapar(c)}</span>`).join("");
  return `
    <article class="tarjeta">
      <div class="foto">
        <img src="${escapar(p.foto)}" alt="${escapar(p.nombre)} de crochet" loading="lazy">
        ${p.foto_referencia ? '<span class="referencia">foto de referencia</span>' : ""}
        ${(p.sello || (p.personalizable && "Personalizable")) ? `<span class="sello">${escapar(p.sello || "Personalizable")}</span>` : ""}
      </div>
      <div class="cuerpo">
        <h3>${escapar(p.nombre)}</h3>
        <div class="precio">${p.precio == null ? "Consultar precio" : (p.desde ? "<small>desde</small> " : "") + euros.format(p.precio)}</div>
        ${p.descripcion ? `<p>${escapar(p.descripcion)}</p>` : ""}
        ${colores ? `<div class="colores">${colores}</div>` : ""}
        <a class="boton" href="${enlaceContacto(tienda, texto)}" target="_blank" rel="noopener" data-mensaje="${escapar(texto)}">Lo quiero</a>
      </div>
    </article>`;
}

function pintar(tienda, categoria) {
  const rejilla = document.querySelector(".rejilla");
  const aviso = document.querySelector(".aviso");
  const textoAviso = (tienda.avisos || {})[categoria];
  aviso.textContent = textoAviso || "";
  aviso.hidden = !textoAviso;
  const lista = tienda.productos
    .filter(p => categoria === "Todo" || p.categoria === categoria)
    .sort((a, b) => (b.destacado === true) - (a.destacado === true));
  rejilla.innerHTML = lista.map(p => tarjeta(p, tienda)).join("") ||
    "<p>Pronto habrá novedades en esta categoría.</p>";
}

// "Floristería" -> "floristeria", para los enlaces #amigurumis, #accesorios…
const slug = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "-");

function elegir(tienda, cat) {
  document.querySelectorAll(".filtros button").forEach(x =>
    x.setAttribute("aria-selected", x.textContent === cat ? "true" : "false"));
  pintar(tienda, cat);
}

function filtros(tienda) {
  const caja = document.querySelector(".filtros");
  ["Todo", ...tienda.categorias].forEach(cat => {
    const b = document.createElement("button");
    b.textContent = cat;
    b.setAttribute("role", "tab");
    b.addEventListener("click", () => elegir(tienda, cat));
    caja.appendChild(b);
  });
}

// Si la dirección termina en #amigurumis (o cualquier categoría), abre el catálogo en esa sección.
function desdeEnlace(tienda) {
  const cat = tienda.categorias.find(c => "#" + slug(c) === location.hash);
  if (!cat) return false;
  elegir(tienda, cat);
  document.querySelector("#catalogo").scrollIntoView();
  return true;
}

function textosGenerales(tienda) {
  document.title = `${tienda.marca} · Crochet hecho a mano`;
  document.querySelectorAll("[data-marca]").forEach(e => (e.textContent = tienda.marca));
  document.querySelectorAll("[data-ciudad]").forEach(e => (e.textContent = tienda.ciudad));
  document.querySelectorAll("[data-lema]").forEach(e => (e.textContent = tienda.lema));
  document.querySelectorAll('[data-contacto="patrones"]').forEach(a => {
    a.href = enlaceContacto(tienda, tienda.mensaje_patrones);
    a.dataset.mensaje = tienda.mensaje_patrones;
  });
  document.querySelectorAll('[data-contacto="encargo"]').forEach(a => {
    a.href = enlaceContacto(tienda, tienda.mensaje_encargo);
    a.dataset.mensaje = tienda.mensaje_encargo;
    a.target = "_blank"; a.rel = "noopener";
  });
  document.querySelectorAll('[data-contacto="instagram"]').forEach(a => {
    if (tienda.instagram) {
      a.href = `https://instagram.com/${tienda.instagram.replace(/^@/, "")}`;
      a.target = "_blank"; a.rel = "noopener";
    } else {
      (a.closest("[data-solo-instagram]") || a).remove();
    }
  });
}

// Instagram no deja dejar el mensaje ya escrito (WhatsApp sí). Por eso, si se escribe
// por Instagram, copiamos el mensaje al portapapeles y avisamos para que solo haya que pegarlo.
function avisar(texto) {
  let t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.textContent = texto;
  t.classList.add("visible");
  clearTimeout(avisar.temporizador);
  avisar.temporizador = setTimeout(() => t.classList.remove("visible"), 6000);
}

function copiarAlPulsar(tienda) {
  document.addEventListener("click", e => {
    const a = e.target.closest("a[data-mensaje]");
    if (!a || tienda.whatsapp) return;
    navigator.clipboard?.writeText(a.dataset.mensaje)
      .then(() => avisar("Mensaje copiado. En el chat de Instagram, mantén pulsado y pega."))
      .catch(() => {});
  });
}

fetch("datos/tienda.json")
  .then(r => r.json())
  .then(tienda => {
    textosGenerales(tienda);
    copiarAlPulsar(tienda);
    filtros(tienda);
    if (!desdeEnlace(tienda)) elegir(tienda, "Todo");
    addEventListener("hashchange", () => desdeEnlace(tienda));
  })
  .catch(() => {
    document.querySelector(".rejilla").innerHTML = "<p>No se ha podido cargar el catálogo.</p>";
  });
