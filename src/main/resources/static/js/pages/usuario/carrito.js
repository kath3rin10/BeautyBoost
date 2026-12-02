const FALLBACK_IMG = "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22320%22%20height%3D%22320%22%20viewBox%3D%220%200%20320%20320%22%3E%3Crect%20width%3D%22320%22%20height%3D%22320%22%20rx%3D%2224%22%20fill%3D%22%23fdf3f6%22%2F%3E%3Ccircle%20cx%3D%22160%22%20cy%3D%22135%22%20r%3D%2246%22%20fill%3D%22%23f3dce3%22%2F%3E%3Ctext%20x%3D%22160%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%20font-family%3D%22sans-serif%22%20font-size%3D%2216%22%20font-weight%3D%22600%22%20fill%3D%22%238f3045%22%3EBEAUTY%20BOOST%3C%2Ftext%3E%3C%2Fsvg%3E";

function getContextPath() {
    if (typeof window.contextPath === "string") return window.contextPath;
    return document.body?.getAttribute("data-context-path") || "";
}

function getCloudinaryBase() {
    if (typeof window.cloudinaryBase === "string") return window.cloudinaryBase;
    return document.body?.getAttribute("data-cloudinary-base") || "https://res.cloudinary.com/dxxi1h8i8/image/upload/v1756847815/";
}

function obtenerCorreoStorage() {
    const keys = ["usuarioLogueado", "usuario", "usuarioSesion", "correoUsuario"];
    for (const key of keys) {
        for (const storage of [sessionStorage, localStorage]) {
            try {
                const raw = storage.getItem(key);
                if (!raw) continue;
                const trimmed = raw.trim();
                if (!trimmed) continue;

                if (trimmed.startsWith("{")) {
                    const obj = JSON.parse(trimmed);
                    const correo = obj?.correo ?? obj?.email ?? obj?.usuario?.correo ?? "";
                    if (correo && String(correo).trim() !== "") {
                        return String(correo).trim();
                    }
                } else {
                    return trimmed;
                }
            } catch {
                // Continúa buscando en las siguientes fuentes
            }
        }
    }
    return "";
}

async function resolverCorreoSesion() {
    const correoLocal = obtenerCorreoStorage();
    if (correoLocal) return correoLocal;

    try {
        const resp = await fetch(`${ctx}/api/usuario/sesion`, {
            method: "GET",
            credentials: "include",
            headers: { "Accept": "application/json" }
        });
        if (resp.ok) {
            const data = await resp.json();
            const correoApi = data?.correo ?? data?.email ?? data?.usuario?.correo ?? "";
            if (correoApi && String(correoApi).trim() !== "") {
                return String(correoApi).trim();
            }
        }
    } catch {
        // Si no hay sesión activa en backend, queda como invitado
    }
    return "";
}

const ctx = getContextPath();
window.contextPath = ctx;
let userEmail = obtenerCorreoStorage();

function obtenerCarritoKey() {
    return "beautyBoostCart_" + (userEmail ? userEmail : "invitado");
}

function actualizarCajaDepuracion() {
    const debugEmailEl = document.getElementById("debugEmail");
    const debugKeyEl = document.getElementById("debugKey");
    const debugContentEl = document.getElementById("debugContent");

    if (debugEmailEl) debugEmailEl.innerText = userEmail ? userEmail : "(Vacío / No detectado)";
    if (debugKeyEl) debugKeyEl.innerText = obtenerCarritoKey();
    if (debugContentEl) debugContentEl.innerText = localStorage.getItem(obtenerCarritoKey()) || "(Vacío en localStorage)";
}

function resolveProductImage(value) {
    const raw = (value || "").trim();
    if (!raw) return FALLBACK_IMG;
    if (/^https?:\/\//i.test(raw)) return raw;
    const clean = raw.replace(/^\/+/, "").replace(/^(?:Vista\/img\/|img\/)/i, "");
    return getCloudinaryBase() + encodeURI(clean);
}

function cargarCarrito() {
    actualizarCajaDepuracion();

    const carrito = JSON.parse(localStorage.getItem(obtenerCarritoKey())) || [];
    const container = document.getElementById("cartItemsContainer");

    const lblSubtotal = document.getElementById("lblSubtotal");
    const lblEnvio = document.getElementById("lblEnvio");
    const lblImpuestos = document.getElementById("lblImpuestos");
    const lblTotal = document.getElementById("lblTotal");
    const btnPagar = document.getElementById("btnPagar");

    if (!container) return;

    if (carrito.length === 0) {
        container.innerHTML = `
            <div class="cart-empty-container">
                <div class="cart-empty-icon">🛒</div>
                <h3 class="cart-empty-title">Tu carrito está vacío</h3>
                <p class="cart-empty-desc">Agrega productos para verlos aquí</p>
                <a href="${ctx}/Usuario/Producto.html" class="cart-empty-btn">
                    EXPLORAR PRODUCTOS
                </a>
            </div>
        `;
        if (lblSubtotal) lblSubtotal.innerText = "$0";
        if (lblEnvio) lblEnvio.innerText = "$0";
        if (lblImpuestos) lblImpuestos.innerText = "$0";
        if (lblTotal) lblTotal.innerText = "$0";
        if (btnPagar) {
            btnPagar.disabled = true;
            btnPagar.classList.add("disabled");
        }
        return;
    }

    let subtotal = 0;
    let htmlProductos = '<div class="cart-items-list">';

    carrito.forEach((item, index) => {
        const precio = Number(item.precio ?? 0);
        const cantidad = Number(item.cantidad ?? 1);
        subtotal += precio * cantidad;
        htmlProductos += `
            <div class="cart-item-row">
                <div class="cart-item-left">
                    <img src="${resolveProductImage(item.imagen)}" alt="${item.nombre ?? ""}" class="cart-item-img">
                    <div>
                        <h4 class="cart-item-name">${item.nombre ?? ""}</h4>
                        <p class="cart-item-qty">Cantidad: ${cantidad}</p>
                    </div>
                </div>
                <div class="cart-item-right">
                    <p class="cart-item-price">$${(precio * cantidad).toLocaleString("es-CO")}</p>
                    <button type="button" onclick="eliminarDelCarrito(${index})" class="cart-item-delete-btn">Eliminar</button>
                </div>
            </div>
        `;
    });
    htmlProductos += "</div>";
    container.innerHTML = htmlProductos;

    const envio = subtotal > 0 ? 10000 : 0;
    const impuestos = Math.round(subtotal * 0.05);
    const total = subtotal + envio + impuestos;

    if (lblSubtotal) lblSubtotal.innerText = "$" + subtotal.toLocaleString("es-CO");
    if (lblEnvio) lblEnvio.innerText = "$" + envio.toLocaleString("es-CO");
    if (lblImpuestos) lblImpuestos.innerText = "$" + impuestos.toLocaleString("es-CO");
    if (lblTotal) lblTotal.innerText = "$" + total.toLocaleString("es-CO");

    if (btnPagar) {
        btnPagar.disabled = false;
        btnPagar.classList.remove("disabled");
    }
}

function eliminarDelCarrito(index) {
    let carrito = JSON.parse(localStorage.getItem(obtenerCarritoKey())) || [];
    carrito.splice(index, 1);
    localStorage.setItem(obtenerCarritoKey(), JSON.stringify(carrito));
    cargarCarrito();
}

window.eliminarDelCarrito = eliminarDelCarrito;

document.addEventListener("DOMContentLoaded", async () => {
    const backLink = document.getElementById("cartBackLink");
    if (backLink) {
        backLink.setAttribute("href", `${ctx}/Usuario/Producto.html`);
    }

    const btnPagar = document.getElementById("btnPagar");
    if (btnPagar) {
        btnPagar.addEventListener("click", () => {
            window.location.href = `${ctx}/Usuario/Checkout.html`;
        });
    }

    userEmail = await resolverCorreoSesion();
    cargarCarrito();
});