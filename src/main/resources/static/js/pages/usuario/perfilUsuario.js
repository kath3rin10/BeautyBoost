function getContextPath() {
    if (typeof window.contextPath === "string") return window.contextPath;
    return document.body?.getAttribute("data-context-path") || "";
}

function getCloudinaryBase() {
    if (typeof window.cloudinaryBase === "string") return window.cloudinaryBase;
    return document.body?.getAttribute("data-cloudinary-base") || "https://res.cloudinary.com/dxxi1h8i8/image/upload/v1756847815/";
}

const ctx = getContextPath();
window.contextPath = ctx;

let usuarioActual = null;
let estadoPerfil = {
    tipoDocNombre: "",
    tipoUsuarioNombre: "CLIENTE",
    fechaNacimiento: "",
    autorizacionDatos: false,
    listaTiposDoc: [],
    listaCiudades: [],
    listaDirecciones: [],
    listaPedidos: [],
    listaResenas: [],
    listaFavoritos: []
};

function esc(value) {
    return String(value ?? "").replace(/[&<>"]/g, (c) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;"
    }[c]));
}

function escJsString(value) {
    return String(value ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function resolveImageUrl(rawValue, fallbackPath = "/Vista/img/product-placeholder.svg") {
    const raw = String(rawValue || "").trim();
    if (!raw) return `${ctx}${fallbackPath}`;
    if (/^https?:\/\//i.test(raw)) return raw;
    const clean = raw.replace(/^\/+/, "").replace(/^(?:Vista\/img\/|img\/)/i, "");
    return `${getCloudinaryBase()}${encodeURI(clean)}`;
}

function obtenerUsuarioLocal() {
    const keys = ["usuarioLogueado", "usuario", "usuarioSesion"];
    for (const key of keys) {
        for (const storage of [sessionStorage, localStorage]) {
            try {
                const raw = storage.getItem(key);
                if (!raw) continue;
                const trimmed = raw.trim();
                if (!trimmed || !trimmed.startsWith("{")) continue;
                const parsed = JSON.parse(trimmed);
                if (parsed && typeof parsed === "object") {
                    return parsed.usuario && typeof parsed.usuario === "object" ? parsed.usuario : parsed;
                }
            } catch {
                // Continúa buscando
            }
        }
    }
    return null;
}

async function cargarDatosPerfilDesdeServidor() {
    const endpoints = [`${ctx}/api/usuario/perfil`, `${ctx}/api/perfil`, `${ctx}/PerfilServlet`];
    for (const url of endpoints) {
        try {
            const resp = await fetch(url, {
                method: "GET",
                credentials: "include",
                headers: { "Accept": "application/json, text/plain, */*" }
            });
            if (!resp.ok || resp.status === 404 || resp.status === 405) continue;
            const ct = resp.headers.get("content-type") || "";
            if (!ct.includes("application/json")) continue;

            const data = await resp.json();
            if (data && typeof data === "object") {
                const user = data.usuario || data.usuarioLogueado || usuarioActual || null;
                if (user) {
                    usuarioActual = { ...(usuarioActual || {}), ...user };
                }
                estadoPerfil = {
                    tipoDocNombre: data.tipoDocNombre ?? estadoPerfil.tipoDocNombre,
                    tipoUsuarioNombre: data.tipoUsuarioNombre ?? estadoPerfil.tipoUsuarioNombre,
                    fechaNacimiento: data.fechaNacimiento ?? user?.fechaNacimiento ?? estadoPerfil.fechaNacimiento ?? "",
                    autorizacionDatos: Boolean(
                        data.autorizacionDatos === true ||
                        String(data.autorizacionDatos).toUpperCase() === "SI" ||
                        String(data.autorizacionDatos) === "1" ||
                        String(data.autorizacionDatos).toLowerCase() === "true"
                    ),
                    listaTiposDoc: Array.isArray(data.listaTiposDoc) && data.listaTiposDoc.length > 0
                        ? data.listaTiposDoc
                        : estadoPerfil.listaTiposDoc,
                    listaCiudades: Array.isArray(data.listaCiudades) ? data.listaCiudades : [],
                    listaDirecciones: Array.isArray(data.listaDirecciones) ? data.listaDirecciones : [],
                    listaPedidos: Array.isArray(data.listaPedidos) ? data.listaPedidos : [],
                    listaResenas: Array.isArray(data.listaResenas) ? data.listaResenas : [],
                    listaFavoritos: Array.isArray(data.listaFavoritos) ? data.listaFavoritos : []
                };
                return usuarioActual;
            }
        } catch {
            // Usa datos locales si el endpoint no devuelve JSON
        }
    }

    const userId = usuarioActual?.id ?? usuarioActual?.idUsuario;
    if (userId) {
        try {
            const r = await fetch(`${ctx}/api/usuario/${encodeURIComponent(userId)}`, {
                method: "GET",
                credentials: "include",
                headers: { "Accept": "application/json" }
            });
            if (r.ok) {
                const u = await r.json();
                if (u && typeof u === "object") {
                    usuarioActual = { ...(usuarioActual || {}), ...u };
                    if (!estadoPerfil.fechaNacimiento && u.fechaNacimiento) {
                        estadoPerfil.fechaNacimiento = String(u.fechaNacimiento).slice(0, 10);
                    }
                    if (!estadoPerfil.autorizacionDatos && u.autorizacionDatos) {
                        estadoPerfil.autorizacionDatos = String(u.autorizacionDatos).toUpperCase() === "SI";
                    }
                }
            }
        } catch {
            // Continúa con lo disponible
        }
    }

    return usuarioActual;
}

function mostrarAlertas(mensajeExito, mensajeError) {
    const exitoEl = document.getElementById("perfilMensajeExito");
    const errorEl = document.getElementById("perfilMensajeError");

    if (exitoEl) {
        if (mensajeExito && String(mensajeExito).trim() !== "") {
            exitoEl.textContent = mensajeExito;
            exitoEl.style.display = "";
        } else {
            exitoEl.style.display = "none";
        }
    }

    if (errorEl) {
        if (mensajeError && String(mensajeError).trim() !== "") {
            errorEl.textContent = mensajeError;
            errorEl.style.display = "";
        } else {
            errorEl.style.display = "none";
        }
    }
}

export function switchTab(tabId, titleText) {
    for (let i = 1; i <= 6; i++) {
        const btn = document.getElementById("btnTab" + i);
        const tab = document.getElementById("tab" + i);
        if (btn) btn.classList.remove("active");
        if (tab) tab.classList.remove("active");
    }
    const activeIndex = String(tabId).replace("tab", "");
    const currentBtn = document.getElementById("btnTab" + activeIndex);
    const currentTab = document.getElementById(tabId);
    if (currentBtn) currentBtn.classList.add("active");
    if (currentTab) currentTab.classList.add("active");
    const breadcrumb = document.getElementById("lblBreadcrumbCurrent");
    if (breadcrumb && titleText) breadcrumb.innerText = titleText;
}

export function abrirModalSensible() {
    const modal = document.getElementById("customModalSensible");
    if (modal) modal.style.display = "flex";
}

export function cerrarModalSensible() {
    const modal = document.getElementById("customModalSensible");
    if (modal) modal.style.display = "none";
}

export function abrirModalResena(pedidoId, productoId, nombreProducto) {
    const modal = document.getElementById("reviewModal");
    if (!modal) return;
    document.getElementById("reviewPedidoId").value = pedidoId;
    document.getElementById("reviewProductoId").value = productoId;
    document.getElementById("reviewProductName").textContent = nombreProducto || "Producto";
    document.getElementById("reviewComment").value = "";
    document.getElementById("reviewChars").textContent = "0";
    document.querySelectorAll('#reviewForm input[name="calificacion"]').forEach((r) => {
        r.checked = false;
    });
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
}

export function cerrarModalResena() {
    const modal = document.getElementById("reviewModal");
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
}

function renderDirecciones() {
    const container = document.getElementById("listaDireccionesContainer");
    const selectCiudad = document.getElementById("selectCiudadDireccion");
    const user = usuarioActual || {};
    const dirs = estadoPerfil.listaDirecciones || [];

    if (selectCiudad && Array.isArray(estadoPerfil.listaCiudades) && estadoPerfil.listaCiudades.length > 0) {
        const opts = estadoPerfil.listaCiudades
            .map((c) => `<option value="${esc(c.id)}">${esc(c.ciudad)} (CP: ${esc(c.cp)})</option>`)
            .join("");
        selectCiudad.innerHTML = `<option value="" disabled selected>-- Selecciona una ciudad --</option>${opts}`;
    }

    if (!container) return;
    if (dirs.length === 0) {
        container.innerHTML = '<p class="text-muted-msg">No tienes direcciones registradas.</p>';
        return;
    }

    container.innerHTML = dirs.map((dir) => `
        <div class="card-direccion">
            <div class="address-card-head"><h4>${esc(user.nombre ?? "")} ${esc(user.apellido ?? "")}</h4><span class="address-badge">Envío</span></div>
            <p>
                ${esc(dir.direccion)}<br>
                ${esc(dir.ciudad)} • CP: ${esc(dir.cp)}<br>
                📞 +57 ${esc(user.telefono ?? "")}
            </p>
            <form action="${ctx}/PerfilServlet" method="POST" class="address-delete-form" data-delete-address="true">
                <input type="hidden" name="action" value="eliminarDireccion">
                <input type="hidden" name="idDireccion" value="${esc(dir.id)}">
                <button type="submit" class="btn-address-delete">🗑 Eliminar dirección</button>
            </form>
        </div>
    `).join("");
}

function renderPedidos() {
    const container = document.getElementById("listaPedidosContainer");
    if (!container) return;

    const pedidos = estadoPerfil.listaPedidos || [];
    if (pedidos.length === 0) {
        container.innerHTML = `
            <div class="profile-empty-state">
                <div class="profile-empty-icon">🛍</div>
                <h4>Aún no tienes pedidos</h4>
                <p>Cuando realices una compra, aparecerá aquí tu historial.</p>
                <a href="${ctx}/Usuario/Producto.html">Explorar la tienda →</a>
            </div>
        `;
        return;
    }

    container.innerHTML = pedidos.map((ped) => {
        const numPedido = String(ped.numPedido ?? "");
        const fecha = String(ped.fecha ?? "");
        const estado = String(ped.estado ?? "Pendiente");
        const estadoLower = estado.toLowerCase();
        const estadoIcono = estadoLower.includes("entregado") ? "✓" : (estadoLower.includes("camino") ? "🚚" : "📦");
        const totalVal = ped.total != null ? Number(ped.total) : 0;
        const totalFormateado = totalVal.toLocaleString("es-CO");
        const entregado = estadoLower === "entregado" || String(ped.idEstado) === "3";
        const productosPedido = Array.isArray(ped.productos) ? ped.productos : [];

        const productosHtml = productosPedido.length > 0
            ? productosPedido.map((prod) => {
                const productoId = prod.idProducto != null ? Number(prod.idProducto) : 0;
                const nombreProducto = prod.nombre != null ? String(prod.nombre) : "Producto";
                const imagenSrc = resolveImageUrl(prod.imagen, "/Vista/img/product-placeholder.svg");
                const subtotalProd = prod.subtotal != null ? Number(prod.subtotal) : 0;
                const puedeResenar = productoId > 0;
                const cant = prod.cantidad != null ? Number(prod.cantidad) : 1;

                return `
                    <div class="order-product-row">
                        <div class="order-product-main">
                            <div class="order-product-image"><img src="${esc(imagenSrc)}" alt="${esc(nombreProducto)}"></div>
                            <div>
                                <strong>${esc(nombreProducto)}</strong>
                                <span>Cantidad: ${esc(cant)}</span>
                            </div>
                        </div>
                        <div class="order-product-side">
                            <strong>$ ${subtotalProd.toLocaleString("es-CO")}</strong>
                            ${puedeResenar
                    ? `<button type="button" class="review-open-btn" data-open-review="true" data-pedido-id="${esc(ped.idPedido)}" data-producto-id="${esc(productoId)}" data-producto-nombre="${esc(nombreProducto)}">★ Dejar Reseña</button>`
                    : (!entregado ? '<span class="review-pending-note">Reseña disponible desde este pedido.</span>' : "")}
                            <button type="button" class="order-add-cart-btn" data-add-order-item="true" data-producto-id="${esc(productoId)}" data-cantidad="${esc(cant)}" data-nombre="${esc(nombreProducto)}">🛒 Agregar al carrito</button>
                        </div>
                    </div>
                `;
            }).join("")
            : '<div class="order-no-products">No hay detalle de productos disponible para este pedido.</div>';

        return `
            <article class="order-history-card" data-pedido-id="${esc(ped.idPedido)}">
                <div class="order-history-head">
                    <div class="order-history-id">
                        <span class="order-history-kicker">BEAUTY BOOST · PEDIDO</span>
                        <h4>#${esc(numPedido)}</h4>
                        <span>${esc(fecha)}</span>
                    </div>
                    <div class="order-history-status ${entregado ? "delivered" : ""}">
                        <span class="status-dot"></span>${estadoIcono} ${esc(estado)}
                    </div>
                </div>
                <div class="order-history-products">${productosHtml}</div>
                <div class="order-history-foot">
                    <span>Total del pedido</span>
                    <strong>$ ${totalFormateado}</strong>
                </div>
            </article>
        `;
    }).join("");
}

function renderResenas() {
    const container = document.getElementById("listaResenasContainer");
    if (!container) return;

    const resenas = estadoPerfil.listaResenas || [];
    if (resenas.length === 0) {
        container.innerHTML = `
            <div class="profile-empty-state">
                <div class="profile-empty-icon">✍</div>
                <h4>Todavía no has publicado reseñas</h4>
                <p>Cuando un pedido sea entregado podrás valorar cada producto desde tu historial.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = resenas.map((res) => {
        const rating = res.calificacion != null ? Number(res.calificacion) : 0;
        const reviewImage = resolveImageUrl(res.productoImagen, "/Vista/img/product-placeholder.svg");
        const starsHtml = [1, 2, 3, 4, 5]
            .map((s) => `<span class="${s <= rating ? "filled" : ""}">★</span>`)
            .join("");

        return `
            <article class="my-review-card">
                <div class="my-review-image"><img src="${esc(reviewImage)}" alt="Producto reseñado"></div>
                <div class="my-review-content">
                    <div class="my-review-top">
                        <div>
                            <span class="review-kicker">TU OPINIÓN</span>
                            <h4>${esc(res.productoNombre || "Producto")}</h4>
                        </div>
                        <time>${esc(res.fecha ?? "")}</time>
                    </div>
                    <div class="review-stars-display" aria-label="${rating} de 5 estrellas">${starsHtml}</div>
                    <p>${esc(res.observacion ?? "")}</p>
                </div>
            </article>
        `;
    }).join("");
}

function renderFavoritos() {
    const box = document.getElementById("favoritesProfileGrid");
    if (!box) return;

    const favs = estadoPerfil.listaFavoritos || [];
    window.products = favs.map((fp) => ({
        id: fp.idProducto,
        nombre: fp.nombreProd ?? "",
        categoria: fp.categoriaIdCategoria === 1
            ? "cuidado-facial"
            : (fp.categoriaIdCategoria === 2
                ? "maquillaje"
                : (fp.categoriaIdCategoria === 11
                    ? "brochas"
                    : (fp.categoriaIdCategoria === 13 ? "novedades" : "otros"))),
        precio: fp.precio ?? 0,
        stock: fp.stock ?? 0,
        imagen: fp.imagen ?? "",
        descripcion: fp.descripcionProd ?? "",
        badge: "Favorito"
    }));

    if (favs.length === 0) {
        box.innerHTML = `<div class="favorites-empty"><div>♡</div><h4>Aún no tienes favoritos</h4><p>Marca el corazón de un producto y aparecerá aquí.</p><a href="${ctx}/Usuario/Producto.html" class="btn-action-primary">Explorar productos</a></div>`;
        return;
    }

    box.innerHTML = favs.map((fav) => {
        const img = fav.imagenUrl && String(fav.imagenUrl).trim() !== ""
            ? String(fav.imagenUrl)
            : "img/default.jpg";
        const src = /^https?:\/\//i.test(img)
            ? img
            : `${ctx}/Vista/${img.replace(/ /g, "%20")}`;
        const precioNum = Number(fav.precio ?? 0);

        return `
            <article class="favorite-profile-card" data-favorite-profile-id="${esc(fav.idProducto)}">
                <button type="button" class="favorite-remove-btn" data-remove-favorite="${esc(fav.idProducto)}" title="Quitar de favoritos">♥</button>
                <div class="favorite-profile-image"><img src="${esc(src)}" alt="${esc(fav.nombreProd ?? "")}" data-fav-fallback="true"></div>
                <div class="favorite-profile-info">
                    <span>BEAUTY BOOST</span>
                    <h4>${esc(fav.nombreProd ?? "")}</h4>
                    <strong>$ ${precioNum.toLocaleString("es-CO")}</strong>
                    <button type="button" class="btn-action-primary" data-open-fav-modal="${esc(fav.idProducto)}">Ver producto</button>
                </div>
            </article>
        `;
    }).join("");

    box.querySelectorAll('img[data-fav-fallback="true"]').forEach((img) => {
        img.addEventListener("error", function onErr() {
            this.removeEventListener("error", onErr);
            this.src = `${ctx}/Vista/img/default.jpg`;
        });
    });
}

function hidratarPerfilUI() {
    const user = usuarioActual || {};
    const totalPedidos = (estadoPerfil.listaPedidos || []).length;
    const totalResenas = (estadoPerfil.listaResenas || []).length;
    const totalDirecciones = (estadoPerfil.listaDirecciones || []).length;
    const totalFavoritos = (estadoPerfil.listaFavoritos || []).length;

    const navbarNombre = document.getElementById("navbarUserNombre");
    if (navbarNombre) navbarNombre.textContent = user.nombre || "Mi Perfil";

    const heroNombre = document.getElementById("heroNombreCompleto");
    if (heroNombre) heroNombre.textContent = `${user.nombre ?? ""} ${user.apellido ?? ""}`.trim();

    const badgeTipo = document.getElementById("heroBadgeTipoUsuario");
    if (badgeTipo) badgeTipo.textContent = estadoPerfil.tipoUsuarioNombre || "CLIENTE";

    const heroCorreo = document.getElementById("heroCorreo");
    if (heroCorreo) heroCorreo.textContent = `✉ ${user.correo ?? ""}`;

    const heroTelefono = document.getElementById("heroTelefono");
    if (heroTelefono) heroTelefono.textContent = `📱 +57 ${user.telefono ?? ""}`;

    const heroDoc = document.getElementById("heroDocumento");
    if (heroDoc) heroDoc.textContent = `🆔 Doc: ${user.numeroIdentificacion ?? ""}`;

    document.getElementById("statTotalPedidos").textContent = String(totalPedidos);
    document.getElementById("statTotalResenas").textContent = String(totalResenas);
    document.getElementById("statTotalDirecciones").textContent = String(totalDirecciones);

    document.getElementById("badgeTotalDirecciones").textContent = String(totalDirecciones);
    document.getElementById("badgeTotalPedidos").textContent = String(totalPedidos);
    document.getElementById("badgeTotalResenas").textContent = String(totalResenas);
    document.getElementById("favoritesCountBadge").textContent = String(totalFavoritos);

    document.getElementById("inputNumeroIdentificacion").value = user.numeroIdentificacion ?? "";
    document.getElementById("inputNombre").value = user.nombre ?? "";
    document.getElementById("inputApellido").value = user.apellido ?? "";
    document.getElementById("inputTelefono").value = user.telefono ?? "";
    document.getElementById("inputCorreo").value = user.correo ?? "";
        const rawFecha = estadoPerfil.fechaNacimiento || user.fechaNacimiento || "";
    const fechaInputVal = String(rawFecha).length >= 10 ? String(rawFecha).slice(0, 10) : "";
    document.getElementById("inputFechaNacimiento").value = fechaInputVal;

    const selectTipoDoc = document.getElementById("selectTipoDocumento");
    const hiddenTipoDoc = document.getElementById("hiddenTipoDocumento");
    if (selectTipoDoc) {
        const tipos = (Array.isArray(estadoPerfil.listaTiposDoc) && estadoPerfil.listaTiposDoc.length > 0)
            ? estadoPerfil.listaTiposDoc
            : [
                { id: 1, descripcion: "Cédula de Ciudadanía" },
                { id: 2, descripcion: "Cédula de Extranjería" },
                { id: 3, descripcion: "Pasaporte" }
            ];
        const targetTipoId = user.tipoDocumentoId ?? user.tipo_documento_id_tipo_documento ?? "";
        let selectedId = "";
        selectTipoDoc.innerHTML = tipos.map((td) => {
            const matchById = targetTipoId !== "" && String(td.id) === String(targetTipoId);
            const matchByName = estadoPerfil.tipoDocNombre && String(td.descripcion) === String(estadoPerfil.tipoDocNombre);
            const isSelected = matchById || matchByName;
            if (isSelected) selectedId = String(td.id);
            return `<option value="${esc(td.id)}" ${isSelected ? "selected" : ""}>${esc(td.descripcion)}</option>`;
        }).join("");
        if (!selectedId && selectTipoDoc.value) selectedId = selectTipoDoc.value;
        if (hiddenTipoDoc) hiddenTipoDoc.value = selectedId;
    }

    const checkAuto = document.getElementById("checkAutorizacionDatos");
    if (checkAuto) checkAuto.checked = Boolean(estadoPerfil.autorizacionDatos);

    renderDirecciones();
    renderPedidos();
    renderResenas();
    renderFavoritos();
}

export async function quitarFavoritoPerfil(id) {
    try {
        const r = await fetch(`${ctx}/PerfilServlet?action=toggleFavorito&productoId=${encodeURIComponent(id)}`, {
            method: "POST",
            credentials: "same-origin",
            headers: { "X-Requested-With": "XMLHttpRequest" }
        });
        const d = await r.json();
        if (!r.ok || !d.ok) throw new Error(d.message || "No fue posible quitar el favorito.");

        const card = document.querySelector(`.favorite-profile-card[data-favorite-profile-id="${id}"]`);
        if (card) card.remove();

        const badge = document.getElementById("favoritesCountBadge");
        if (badge) badge.textContent = String(d.total || 0);

        if (!(d.total > 0)) {
            const box = document.getElementById("favoritesProfileGrid");
            if (box) {
                box.innerHTML = `<div class="favorites-empty"><div>♡</div><h4>Aún no tienes favoritos</h4><p>Marca el corazón de un producto y aparecerá aquí.</p><a href="${ctx}/Usuario/Producto.html" class="btn-action-primary">Explorar productos</a></div>`;
            }
        }
    } catch (e) {
        alert(e.message || "No fue posible actualizar favoritos.");
    }
}

export async function sincronizarEstadosPedidos() {
    try {
        const r = await fetch(`${ctx}/PedidoEstadoServlet`, {
            credentials: "same-origin",
            cache: "no-store"
        });
        if (!r.ok) return;
        const data = await r.json();
        if (!data || data.status !== "success" || !Array.isArray(data.pedidos)) return;

        data.pedidos.forEach((pedido) => {
            const card = document.querySelector(`.order-history-card[data-pedido-id="${pedido.idPedido}"]`);
            if (!card) return;
            const badge = card.querySelector(".order-history-status");
            if (!badge) return;
            const entregado = Number(pedido.estadoId) === 3 || String(pedido.estado || "").toLowerCase() === "entregado";
            const icono = entregado ? "✓" : (Number(pedido.estadoId) === 2 ? "🚚" : "📦");
            badge.classList.toggle("delivered", entregado);
            badge.innerHTML = `<span class="status-dot"></span> ${icono} ${esc(pedido.estado)}`;
        });
    } catch {
        // La vista conserva el último estado conocido
    }
}

export async function agregarProductoPedido(id, cantidad, nombre, precio, imagen) {
    try {
        const q = Math.max(1, Number(cantidad) || 1);
        const correo = (usuarioActual?.correo || "").trim();
        const key = "beautyBoostCart_" + (correo || "invitado");

        const response = await fetch(`${ctx}/ProductoServlet?action=productoInfo&id=${encodeURIComponent(id)}`, {
            credentials: "same-origin"
        });
        const product = await response.json();
        if (!response.ok || product.status !== "success") {
            throw new Error("No fue posible cargar la información del producto.");
        }

        const stockResponse = await fetch(`${ctx}/ProductoServlet?action=validarStock&id=${encodeURIComponent(id)}&cantidad=${encodeURIComponent(q)}`, {
            credentials: "same-origin"
        });
        const stock = await stockResponse.json();
        if (stock.status !== "success") {
            alert(stock.message || "No hay stock disponible.");
            return;
        }

        let cart = [];
        try {
            cart = JSON.parse(localStorage.getItem(key) || "[]");
        } catch {
            cart = [];
        }

        const idx = cart.findIndex((x) => Number(x.id) === Number(id));
        const imageValue = product.imagen || imagen || "";
        if (idx >= 0) {
            cart[idx].cantidad = (Number(cart[idx].cantidad) || 0) + q;
            cart[idx].imagen = imageValue;
            cart[idx].nombre = product.nombre || nombre || cart[idx].nombre;
            cart[idx].precio = Number(product.precio) || Number(precio) || cart[idx].precio;
        } else {
            cart.push({
                id: Number(id),
                nombre: product.nombre || nombre || "Producto",
                precio: Number(product.precio) || Number(precio) || 0,
                imagen: imageValue,
                cantidad: q
            });
        }

        localStorage.setItem(key, JSON.stringify(cart));
        if (typeof window.actualizarContadorCarrito === "function") {
            window.actualizarContadorCarrito();
        }

        const toast = document.createElement("div");
        toast.className = "bb-toast show";
        toast.textContent = "✓ Producto agregado al carrito";
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2200);
    } catch (e) {
        alert(e.message || "No fue posible agregar el producto al carrito.");
    }
}

window.switchTab = switchTab;
window.abrirModalSensible = abrirModalSensible;
window.cerrarModalSensible = cerrarModalSensible;
window.abrirModalResena = abrirModalResena;
window.cerrarModalResena = cerrarModalResena;
window.quitarFavoritoPerfil = quitarFavoritoPerfil;
window.agregarProductoPedido = agregarProductoPedido;

document.addEventListener("DOMContentLoaded", async () => {
    usuarioActual = obtenerUsuarioLocal();
    await cargarDatosPerfilDesdeServidor();

    if (!usuarioActual) {
        window.location.href = `${ctx}/login.html`;
        return;
    }

    document.body.setAttribute("data-user-email", usuarioActual.correo || "");
    document.body.setAttribute("data-logged-in", "true");

    const msjExito = sessionStorage.getItem("mensajeExito");
    const msjError = sessionStorage.getItem("mensajeError");
    sessionStorage.removeItem("mensajeExito");
    sessionStorage.removeItem("mensajeError");
    mostrarAlertas(msjExito, msjError);

    hidratarPerfilUI();
    sincronizarEstadosPedidos();
    window.setInterval(sincronizarEstadosPedidos, 8000);

    document.querySelectorAll(".menu-btn[data-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
            switchTab(btn.getAttribute("data-tab"), btn.getAttribute("data-title"));
        });
    });

    document.getElementById("btnAbrirModalSensible")?.addEventListener("click", abrirModalSensible);
    document.getElementById("btnCerrarModalSensible")?.addEventListener("click", cerrarModalSensible);
    document.getElementById("btnCerrarModalResena")?.addEventListener("click", cerrarModalResena);

    const comment = document.getElementById("reviewComment");
    if (comment) {
        comment.addEventListener("input", function () {
            document.getElementById("reviewChars").textContent = this.value.length;
        });
    }

    const reviewModal = document.getElementById("reviewModal");
    if (reviewModal) {
        reviewModal.addEventListener("click", function (e) {
            if (e.target === reviewModal) cerrarModalResena();
        });
    }

    document.addEventListener("submit", (e) => {
        if (e.target.closest('form[data-delete-address="true"]')) {
            if (!confirm("¿Eliminar esta dirección de envío?")) {
                e.preventDefault();
            }
        }
    });

    document.getElementById("listaPedidosContainer")?.addEventListener("click", async (e) => {
        const revBtn = e.target.closest("[data-open-review]");
        if (revBtn) {
            abrirModalResena(
                revBtn.getAttribute("data-pedido-id"),
                revBtn.getAttribute("data-producto-id"),
                revBtn.getAttribute("data-producto-nombre")
            );
            return;
        }

        const addBtn = e.target.closest("[data-add-order-item]");
        if (addBtn) {
            await agregarProductoPedido(
                addBtn.getAttribute("data-producto-id"),
                addBtn.getAttribute("data-cantidad"),
                addBtn.getAttribute("data-nombre")
            );
        }
    });

    document.getElementById("favoritesProfileGrid")?.addEventListener("click", async (e) => {
        const remBtn = e.target.closest("[data-remove-favorite]");
        if (remBtn) {
            await quitarFavoritoPerfil(remBtn.getAttribute("data-remove-favorite"));
            return;
        }

        const openBtn = e.target.closest("[data-open-fav-modal]");
        if (openBtn && typeof window.abrirModalDetalle === "function") {
            window.abrirModalDetalle(Number(openBtn.getAttribute("data-open-fav-modal")));
        }
    });
});
