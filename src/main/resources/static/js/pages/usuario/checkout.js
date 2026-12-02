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

let costoEnvioActual = 0;
let usuarioActual = null;
let userEmail = "";
let direccionesCheckout = [];

function obtenerUsuarioSesion() {
    const keys = ["usuarioLogueado", "usuario", "usuarioSesion"];
    for (const key of keys) {
        for (const storage of [sessionStorage, localStorage]) {
            try {
                const raw = storage.getItem(key);
                if (!raw) continue;
                const trimmed = raw.trim();
                if (!trimmed) continue;
                if (trimmed.startsWith("{")) {
                    const parsed = JSON.parse(trimmed);
                    if (parsed && typeof parsed === "object") {
                        return parsed.usuario && typeof parsed.usuario === "object" ? parsed.usuario : parsed;
                    }
                }
            } catch {
                // Continúa buscando en las siguientes fuentes
            }
        }
    }
    return null;
}

async function resolverSesionYDirecciones() {
    let user = obtenerUsuarioSesion();

    const endpoints = [
        `${ctx}/api/checkout`,
        `${ctx}/api/perfil`,
        `${ctx}/PerfilServlet`
    ];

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
                if (!user && (data.usuario || data.usuarioLogueado || data.correo)) {
                    user = data.usuario || data.usuarioLogueado || data;
                }
                if (Array.isArray(data.direccionesCheckout)) {
                    direccionesCheckout = data.direccionesCheckout;
                } else if (Array.isArray(data.direcciones)) {
                    direccionesCheckout = data.direcciones;
                }
                if (data.mensajeCarritoServidor) {
                    mostrarAlertaServidor(data.mensajeCarritoServidor, data.detalleCarritoServidor || "");
                }
                break;
            }
        } catch {
            // Ignora fallo de endpoint opcional si ya hay sesión local
        }
    }

    if (!user) {
        return null;
    }

    if (!Array.isArray(direccionesCheckout) || direccionesCheckout.length === 0) {
        const rawDirs = Array.isArray(user.direccionesCheckout)
            ? user.direccionesCheckout
            : (Array.isArray(user.direcciones) ? user.direcciones : []);
        direccionesCheckout = rawDirs;
    }

    direccionesCheckout = direccionesCheckout.map((d, idx) => ({
        id: d.id ?? d.idDireccion ?? d.id_direccion ?? (idx + 1),
        direccion: d.direccion ?? d.direccionCompleta ?? d.calle ?? "",
        ciudad: d.ciudad ?? d.municipio ?? "",
        cp: d.cp ?? d.codigoPostal ?? d.codigo_postal ?? ""
    }));

    return user;
}

function mostrarAlertaServidor(mensaje, detalle) {
    const box = document.getElementById("checkoutServerAlert");
    const msgEl = document.getElementById("mensajeCarritoServidor");
    const detEl = document.getElementById("detalleCarritoServidor");
    const mainEl = document.getElementById("checkoutMainContainer");

    if (box && msgEl) {
        msgEl.textContent = mensaje;
        if (detEl) detEl.textContent = detalle ? ` ${detalle}` : "";
        box.style.display = "";
    }
    if (mainEl) {
        mainEl.classList.add("checkout-empty-server");
    }
}

function obtenerCarritoKey() {
    return "beautyBoostCart_" + (userEmail ? userEmail : "invitado");
}

function resolveProductImage(value) {
    const raw = (value || "").trim();
    if (!raw) return (window.contextPath || "") + "/Vista/img/default.jpg";
    if (/^https?:\/\//i.test(raw)) return raw;
    const clean = raw.replace(/^\/+/, "").replace(/^(?:Vista\/img\/|img\/)/i, "");
    return getCloudinaryBase() + encodeURI(clean);
}

function renderDireccionUsuario(user) {
    const container = document.getElementById("checkoutDireccionContainer");
    const badge = document.getElementById("checkoutBadgeRegistrada");
    const btnContinuar = document.getElementById("btnContinuarPaso2");
    const confirmDir = document.getElementById("confirmacionDireccionTexto");

    const nombreCompleto = `${user?.nombre ?? ""} ${user?.apellido ?? ""}`.trim();
    const telefonoUsuario = user?.telefono != null ? String(user.telefono).trim() : "";
    const tieneDireccion = Array.isArray(direccionesCheckout) && direccionesCheckout.length > 0;
    const direccionSeleccionada = tieneDireccion ? direccionesCheckout[0] : null;

    if (badge) {
        badge.style.display = tieneDireccion ? "" : "none";
    }
    if (btnContinuar) {
        btnContinuar.disabled = !tieneDireccion;
    }

    if (!container) return;

    if (!tieneDireccion) {
        container.innerHTML = `
            <div class="checkout-no-address">
                <strong>No tienes ninguna dirección de envío registrada.</strong>
                <span>Agrega una dirección desde tu perfil antes de continuar con la compra.</span>
                <a href="${ctx}/Usuario/Perfil.html" class="btn-primary-brown checkout-add-address-btn">+ Agregar dirección</a>
            </div>
        `;
        if (confirmDir) {
            confirmDir.innerHTML = `<strong>${nombreCompleto}</strong><br>Sin dirección registrada.`;
        }
        return;
    }

    const telefonoHtml = telefonoUsuario
        ? `<span class="checkout-phone-text">📞 +57 ${telefonoUsuario}</span>`
        : "";

    let selectorHtml = "";
    if (direccionesCheckout.length === 1) {
        selectorHtml = `
            <input type="hidden" id="direccionId" value="${direccionSeleccionada.id}">
            <p class="checkout-address-text">${direccionSeleccionada.direccion} • ${direccionSeleccionada.ciudad}<br>Código postal: ${direccionSeleccionada.cp}</p>
        `;
    } else {
        const optionsHtml = direccionesCheckout
            .map((dir) => `<option value="${dir.id}">${dir.direccion} • ${dir.ciudad}</option>`)
            .join("");
        selectorHtml = `
            <label class="checkout-label" for="direccionId">Selecciona una de tus direcciones</label>
            <select id="direccionId" class="checkout-input checkout-address-select">
                ${optionsHtml}
            </select>
            <p class="checkout-address-text" id="direccionDetalleSeleccionada">${direccionSeleccionada.direccion} • ${direccionSeleccionada.ciudad}<br>Código postal: ${direccionSeleccionada.cp}</p>
        `;
    }

    container.innerHTML = `
        <div class="checkout-address-inner">
            <div class="checkout-flex-between">
                <strong class="checkout-card-title">${nombreCompleto}</strong>
                ${telefonoHtml}
            </div>
            ${selectorHtml}
        </div>
        <div class="checkout-card-footer">
            <a href="${ctx}/Usuario/Perfil.html" class="checkout-link-brown">⚙ Cambiar o agregar dirección</a>
            <span class="checkout-verified-text">✓ Registrada</span>
        </div>
    `;

    if (confirmDir) {
        confirmDir.innerHTML = `
            <strong>${nombreCompleto}</strong><br>
            ${direccionSeleccionada.direccion}<br>${direccionSeleccionada.ciudad}, Colombia
        `;
    }

    const selectDireccion = document.getElementById("direccionId");
    if (selectDireccion && selectDireccion.tagName === "SELECT") {
        selectDireccion.addEventListener("change", actualizarDetalleDireccion);
    }
}

function cargarResumenCheckout() {
    const container = document.getElementById("checkoutItemsList");
    const lblArticulos = document.getElementById("lblNumArticulos");
    const carrito = JSON.parse(localStorage.getItem(obtenerCarritoKey())) || [];

    if (lblArticulos) lblArticulos.innerText = carrito.length + " Artículos";
    if (!container) return;

    if (carrito.length === 0) {
        container.innerHTML = `
            <div class="checkout-inline-empty">
                <div class="checkout-inline-empty-icon">🛍</div>
                <div><strong>Tu carrito está vacío</strong><span>Agrega productos antes de continuar con la compra.</span></div>
                <a href="${window.contextPath}/Usuario/Producto.html">Explorar productos</a>
            </div>`;
        document.getElementById("checkoutSubtotal").innerText = "$0";
        document.getElementById("checkoutTotal").innerText = "$0";
        return;
    }

    let subtotal = 0;
    container.innerHTML = carrito.map((item) => {
        const totalItem = Number(item.precio) * Number(item.cantidad);
        subtotal += totalItem;

        return `
            <div class="checkout-cart-item-row">
                <div class="checkout-flex-center gap-10">
                    <img src="${resolveProductImage(item.imagen)}" alt="${item.nombre}" class="checkout-cart-img">
                    <div>
                        <span class="checkout-cart-name">${item.nombre}</span>
                        <span class="checkout-cart-details">Cant: ${item.cantidad} • $${Number(item.precio).toLocaleString("es-CO")}</span>
                    </div>
                </div>
                <span class="checkout-cart-item-total">$${Number(totalItem).toLocaleString("es-CO")}</span>
            </div>
        `;
    }).join("");

    const total = subtotal + costoEnvioActual;
    document.getElementById("checkoutSubtotal").innerText = "$" + Number(subtotal).toLocaleString("es-CO");
    document.getElementById("checkoutTotal").innerText = "$" + Number(total).toLocaleString("es-CO");
}

function seleccionarEnvio(tipo, costo) {
    costoEnvioActual = costo;
    document.getElementById("optEstandar")?.classList.remove("selected");
    document.getElementById("optExpress")?.classList.remove("selected");

    const radioEstandar = document.getElementById("radioEstandar");
    const radioExpress = document.getElementById("radioExpress");
    if (radioEstandar) radioEstandar.checked = tipo === "estandar";
    if (radioExpress) radioExpress.checked = tipo === "express";

    const costEnvioEl = document.getElementById("checkoutCostEnvio");
    const lblEnvio = document.getElementById("lblTipoEnvioSeleccionado");

    if (tipo === "estandar") {
        document.getElementById("optEstandar")?.classList.add("selected");
        if (costEnvioEl) {
            costEnvioEl.innerText = "GRATIS";
            costEnvioEl.style.color = "#2e7d32";
        }
        if (lblEnvio) lblEnvio.innerText = "Envío Estándar";
    } else {
        document.getElementById("optExpress")?.classList.add("selected");
        if (costEnvioEl) {
            costEnvioEl.innerText = "$12.000";
            costEnvioEl.style.color = "#2b2b2b";
        }
        if (lblEnvio) lblEnvio.innerText = "Envío Express Mismo Día";
    }
    cargarResumenCheckout();
}

function irAlPaso2() {
    const carrito = JSON.parse(localStorage.getItem(obtenerCarritoKey())) || [];
    const direccion = document.getElementById("direccionId");
    if (!direccion || !direccion.value) {
        mostrarMensajeDireccion("Debes agregar y seleccionar una dirección de envío antes de continuar.");
        return;
    }
    if (carrito.length === 0) {
        window.location.href = `${window.contextPath}/Usuario/Checkout.html?carritoVacio=true`;
        return;
    }
    document.getElementById("viewStep1").style.display = "none";
    document.getElementById("viewStep2").style.display = "block";

    document.getElementById("pillStep1").classList.remove("active");
    document.getElementById("pillStep1").classList.add("completed");
    document.getElementById("numStep1").innerText = "✓";

    document.getElementById("pillStep2").classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function volverAlPaso1() {
    document.getElementById("viewStep2").style.display = "none";
    document.getElementById("viewStep1").style.display = "block";

    document.getElementById("pillStep1").classList.remove("completed");
    document.getElementById("pillStep1").classList.add("active");
    document.getElementById("numStep1").innerText = "1";

    document.getElementById("pillStep2").classList.remove("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function cambiarTabPago(tab) {
    const esWompi = tab === "wompi";
    document.getElementById("tabWompi")?.classList.toggle("selected", esWompi);
    document.getElementById("tabContraentrega")?.classList.toggle("selected", !esWompi);
    document.getElementById("formWompi").style.display = esWompi ? "flex" : "none";
    document.getElementById("formContraentrega").style.display = esWompi ? "none" : "flex";

    if (!esWompi && usuarioActual) {
        const nombreCompleto = `${usuarioActual.nombre ?? ""} ${usuarioActual.apellido ?? ""}`.trim();
        const telefonoUsuario = usuarioActual.telefono ?? "";
        const documentoUsuario = usuarioActual.numeroIdentificacion ?? usuarioActual.numero_identificacion ?? "";

        const nombre = document.getElementById("contraNombrePedido");
        const telefono = document.getElementById("contraTelefono");
        const documento = document.getElementById("contraDocumento");
        if (nombre && !nombre.value) nombre.value = nombreCompleto;
        if (telefono && !telefono.value) telefono.value = telefonoUsuario;
        if (documento && !documento.value) documento.value = documentoUsuario;
    }

    const btn = document.getElementById("btnConfirmarPago");
    if (btn) {
        btn.disabled = false;
        btn.classList.remove("is-disabled");
        btn.textContent = esWompi ? "Pagar con Wompi →" : "Confirmar pedido →";
    }
}

async function pagarConWompi(carrito) {
    mostrarMensajePago("Conectando con Wompi…");
    try {
        const params = new URLSearchParams({
            action: "prepararWompi",
            carritoJson: JSON.stringify(carrito),
            direccionId: document.getElementById("direccionId").value,
            tipoEnvio: costoEnvioActual > 0 ? "express" : "estandar"
        });
        const respuesta = await fetch(window.contextPath + "/ProductoServlet", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
            body: params
        });
        const w = await respuesta.json().catch(() => ({ status: "error", message: "Respuesta inválida del servidor." }));
        if (!respuesta.ok || w.status !== "success") throw new Error(w.message || "No fue posible iniciar el pago.");
        if (!w.publicKey || w.publicKey.includes("REEMPLAZAR")) throw new Error("Wompi no está configurado (beautyboost-wompi.properties).");

        const url = new URL(w.checkoutUrl);
        url.searchParams.set("public-key", w.publicKey);
        url.searchParams.set("currency", "COP");
        url.searchParams.set("amount-in-cents", w.amountInCents);
        url.searchParams.set("reference", w.reference);
        url.searchParams.set("signature:integrity", w.integrity);
        if (w.redirectUrl) url.searchParams.set("redirect-url", w.redirectUrl);
        window.location.href = url.toString();
    } catch (error) {
        mostrarMensajePago(error.message);
    }
}

async function procesarPagoFinal() {
    const carrito = JSON.parse(localStorage.getItem(obtenerCarritoKey())) || [];
    if (!carrito.length) {
        window.location.href = `${window.contextPath}/Usuario/Checkout.html?carritoVacio=true`;
        return;
    }
    if (document.getElementById("tabWompi")?.classList.contains("selected")) {
        pagarConWompi(carrito);
        return;
    }
    if (!document.getElementById("tabContraentrega")?.classList.contains("selected")) {
        mostrarMensajePago("Selecciona un método de pago para continuar.");
        return;
    }
    const required = ["contraNombrePedido", "contraDocumento", "contraTelefono", "contraNotas"];
    const invalid = required.find((id) => !document.getElementById(id)?.value.trim());
    if (invalid) {
        mostrarMensajePago("Completa los datos obligatorios de quien recibe el pedido.");
        document.getElementById(invalid)?.focus();
        return;
    }
    const notas = document.getElementById("contraNotas")?.value.trim() || "";
    if (notas.length > 500) {
        mostrarMensajePago("Las notas de entrega no pueden superar 500 caracteres.");
        return;
    }

    let subtotal = 0;
    const confirmedContainer = document.getElementById("confirmedItemsList");
    confirmedContainer.innerHTML = carrito.map((item) => {
        const totalItem = Number(item.precio) * Number(item.cantidad);
        subtotal += totalItem;
        return `<div class="checkout-confirmed-row"><div class="checkout-flex-center gap-8"><img src="${resolveProductImage(item.imagen)}" alt="${item.nombre}" class="checkout-confirmed-img"><div><strong class="checkout-confirmed-name">${item.nombre}</strong><span class="checkout-confirmed-qty">Cant: ${item.cantidad}</span></div></div><span class="checkout-confirmed-price">$${Number(totalItem).toLocaleString("es-CO")}</span></div>`;
    }).join("");

    const totalLocal = subtotal + costoEnvioActual;
    document.getElementById("finalSubtotal").innerText = "$" + subtotal.toLocaleString("es-CO");
    document.getElementById("finalIva").innerText = "$" + Math.round(subtotal * 0.19).toLocaleString("es-CO");
    document.getElementById("finalTotal").innerText = "$" + totalLocal.toLocaleString("es-CO");
    mostrarMensajePago("Registrando tu pedido…");

    try {
        const params = new URLSearchParams({
            action: "procesarCompra",
            metodoPago: "contraentrega",
            carritoJson: JSON.stringify(carrito),
            numeroPedido: String(Math.floor(Math.random() * 90000) + 10000),
            total: String(totalLocal),
            costoEnvio: String(costoEnvioActual || 0),
            direccionId: document.getElementById("direccionId").value,
            contraNombrePedido: document.getElementById("contraNombrePedido").value.trim(),
            contraDocumento: document.getElementById("contraDocumento").value.trim(),
            contraTelefono: document.getElementById("contraTelefono").value.trim(),
            contraNotas: notas
        });
        const respuesta = await fetch(window.contextPath + "/ProductoServlet", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "X-Requested-With": "XMLHttpRequest" },
            body: params
        });
        const resultado = await respuesta.json().catch(() => ({ status: "error", message: "Respuesta inválida del servidor." }));
        if (!respuesta.ok || resultado.status !== "success") throw new Error(resultado.message || "No fue posible guardar el pedido.");

        document.getElementById("lblOrdenConfirmadaNum").innerText = "ORDEN CONFIRMADA #BB-" + resultado.numeroPedido;
        document.getElementById("finalTotal").innerText = "$" + Number(resultado.totalServidor || totalLocal).toLocaleString("es-CO");

        const estadoTexto = resultado.estado || "Pendiente";
        const estadoIcono = estadoTexto.toLowerCase().includes("camino") ? "🚚" : (estadoTexto.toLowerCase().includes("entregado") ? "✓" : "📦");
        document.getElementById("checkoutCurrentStatus").textContent = estadoIcono + " " + estadoTexto;

        localStorage.removeItem(obtenerCarritoKey());
        document.getElementById("checkoutMainLayout").style.display = "none";
        document.getElementById("viewStep3").hidden = false;
        document.getElementById("viewStep3").style.display = "block";
        document.getElementById("pillStep2").classList.remove("active");
        document.getElementById("pillStep2").classList.add("completed");
        document.getElementById("numStep2").innerText = "✓";
        document.getElementById("pillStep3").classList.add("active");
        document.getElementById("numStep3").innerText = "3";
        document.getElementById("paymentSelectionMessage").classList.remove("show");
        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
        mostrarMensajePago(error.message || "No fue posible guardar el pedido.");
    }
}

function mostrarMensajeDireccion(texto) {
    const aviso = document.getElementById("mensajeStep1");
    if (aviso) {
        aviso.textContent = texto;
        aviso.classList.add("show");
    }
}

function actualizarDetalleDireccion() {
    const select = document.getElementById("direccionId");
    const detalle = document.getElementById("direccionDetalleSeleccionada");
    if (!select || !detalle || select.tagName !== "SELECT") return;
    const option = select.options[select.selectedIndex];
    if (!option) return;
    const textoDireccion = option.textContent.trim();
    detalle.textContent = textoDireccion;

    const confirmacion = document.getElementById("confirmacionDireccionTexto");
    if (confirmacion) {
        const nombre = confirmacion.querySelector("strong") ? confirmacion.querySelector("strong").textContent : "";
        confirmacion.textContent = "";
        const strong = document.createElement("strong");
        strong.textContent = nombre;
        confirmacion.appendChild(strong);
        confirmacion.appendChild(document.createElement("br"));
        confirmacion.appendChild(document.createTextNode(textoDireccion));
    }
}

function mostrarMensajePago(texto) {
    const aviso = document.getElementById("paymentSelectionMessage");
    if (aviso) {
        aviso.textContent = texto;
        aviso.classList.add("show");
    }
}

function hidratarDatosConfirmacion(user) {
    const graciasEl = document.getElementById("lblGraciasCompra");
    if (graciasEl && user?.nombre) {
        graciasEl.textContent = `¡Gracias por tu compra, ${user.nombre}! ✨`;
    }

    const fechaEl = document.getElementById("lblFechaConfirmacion");
    if (fechaEl) {
        const fechaFormateada = new Intl.DateTimeFormat("es-ES", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        }).format(new Date());
        fechaEl.textContent = `📅 ${fechaFormateada} • 🚚 Pedido preparado para despacho`;
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    const user = await resolverSesionYDirecciones();
    if (!user) {
        window.location.href = `${ctx}/login.html`;
        return;
    }

    usuarioActual = user;
    userEmail = (user.correo || "").trim();

    const params = new URLSearchParams(window.location.search);
    if (params.get("carritoVacio") === "true") {
        mostrarAlertaServidor(
            "Tu carrito está vacío.",
            "Agrega productos antes de continuar con el pago."
        );
    }

    hidratarDatosConfirmacion(user);
    renderDireccionUsuario(user);
    cargarResumenCheckout();

    const step3 = document.getElementById("viewStep3");
    if (step3) {
        step3.hidden = true;
        step3.style.display = "none";
    }
    const btn = document.getElementById("btnConfirmarPago");
    if (btn) {
        btn.disabled = true;
        btn.classList.add("is-disabled");
    }
    const contra = document.getElementById("formContraentrega");
    if (contra) contra.style.display = "none";

    ["tabWompi", "tabContraentrega"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.remove("selected");
    });

    document.getElementById("optEstandar")?.addEventListener("click", () => seleccionarEnvio("estandar", 0));
    document.getElementById("optExpress")?.addEventListener("click", () => seleccionarEnvio("express", 12000));
    document.getElementById("btnContinuarPaso2")?.addEventListener("click", irAlPaso2);
    document.getElementById("btnVolverPaso1")?.addEventListener("click", volverAlPaso1);
    document.getElementById("tabWompi")?.addEventListener("click", () => cambiarTabPago("wompi"));
    document.getElementById("tabContraentrega")?.addEventListener("click", () => cambiarTabPago("contraentrega"));
    document.getElementById("btnConfirmarPago")?.addEventListener("click", procesarPagoFinal);
});