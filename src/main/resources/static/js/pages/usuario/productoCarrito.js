function getContextPath() {
    if (typeof window.contextPath === "string") return window.contextPath;
    return document.body?.getAttribute("data-context-path") || "";
}

function getCloudinaryBase() {
    if (typeof window.cloudinaryBase === "string") return window.cloudinaryBase;
    return document.body?.getAttribute("data-cloudinary-base") || "https://res.cloudinary.com/dxxi1h8i8/image/upload/v1756847815/";
}

function obtenerCorreoSesion() {
    const keys = ["usuarioLogueado", "usuario", "user", "usuarioSesion", "correoUsuario"];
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

const ctx = getContextPath();
window.contextPath = ctx;
const userEmail = obtenerCorreoSesion();

function obtenerCarritoKey() {
    return "beautyBoostCart_" + (userEmail ? userEmail : "invitado");
}

function escapeAttr(value) {
    return String(value ?? "").replace(/[&<>"]/g, (c) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;"
    }[c]));
}

export function resolveCartImage(value) {
    const raw = String(value || "").trim().replace(/\\/g, "/");
    if (!raw || /^null$|^undefined$/i.test(raw)) return window.contextPath + "/Vista/img/default.jpg";
    if (/^https?:\/\//i.test(raw)) return raw;
    let clean = raw.replace(/^\/+/, "");
    clean = clean.replace(/^.*?Vista\/img\//i, "");
    clean = clean.replace(/^.*?web\/img\//i, "");
    clean = clean.replace(/^img\//i, "");
    if (!clean || /^default\.jpg$/i.test(clean)) return window.contextPath + "/Vista/img/default.jpg";
    return getCloudinaryBase() + encodeURI(clean);
}

async function completarImagenesCarrito(carrito) {
    const pendientes = carrito.filter(
        (item) => !item.imagen || /^img\/default\.jpg$|^Vista\/img\/default\.jpg$/i.test(String(item.imagen))
    );
    if (!pendientes.length) return carrito;

    await Promise.all(
        pendientes.map(async (item) => {
            try {
                const r = await fetch(
                    window.contextPath + "/ProductoServlet?action=productoInfo&id=" + encodeURIComponent(item.id),
                    { credentials: "same-origin" }
                );
                const d = await r.json();
                if (r.ok && d.status === "success" && d.imagen) item.imagen = d.imagen;
            } catch {
                // Se conserva el fallback
            }
        })
    );

    localStorage.setItem(obtenerCarritoKey(), JSON.stringify(carrito));
    return carrito;
}

async function validarStockCarrito(id, cantidad) {
    try {
        const r = await fetch(
            window.contextPath +
                "/ProductoServlet?action=validarStock&id=" +
                encodeURIComponent(id) +
                "&cantidad=" +
                encodeURIComponent(cantidad),
            { credentials: "same-origin" }
        );
        return await r.json();
    } catch {
        return { status: "error", message: "No fue posible validar el stock en este momento." };
    }
}

async function sincronizarStockCarrito(carrito) {
    const resultado = [];
    let huboCambios = false;

    for (const item of carrito) {
        try {
            const r = await fetch(
                window.contextPath + "/ProductoServlet?action=productoInfo&id=" + encodeURIComponent(item.id),
                { credentials: "same-origin" }
            );
            const d = await r.json();
            if (!r.ok || d.status !== "success") {
                huboCambios = true;
                continue;
            }
            const stock = Math.max(0, Number(d.stock) || 0);
            const cantidadAnterior = Math.max(0, Number(item.cantidad) || 0);
            if (stock <= 0) {
                huboCambios = true;
                continue;
            }
            const cantidad = Math.min(cantidadAnterior || 1, stock);
            if (cantidad !== cantidadAnterior) huboCambios = true;
            item.cantidad = cantidad;
            if (d.precio != null) item.precio = Number(d.precio);
            if (d.nombre) item.nombre = d.nombre;
            if (d.imagen) item.imagen = d.imagen;
            item.stock = stock;
            resultado.push(item);
        } catch {
            resultado.push(item);
        }
    }

    if (huboCambios) {
        localStorage.setItem(obtenerCarritoKey(), JSON.stringify(resultado));
        const originales = carrito.reduce((sum, x) => sum + (Number(x.cantidad) || 0), 0);
        const actuales = resultado.reduce((sum, x) => sum + (Number(x.cantidad) || 0), 0);
        if (actuales < originales) {
            mostrarAvisoStockCarrito("Ajustamos una cantidad porque el stock disponible cambió.");
        }
    }

    return resultado;
}

function mostrarAvisoStockCarrito(mensaje) {
    let aviso = document.getElementById("bbCartStockNotice");
    if (!aviso) {
        aviso = document.createElement("div");
        aviso.id = "bbCartStockNotice";
        aviso.className = "cart-stock-notice";
        const panel = document.querySelector(".cart-products-panel");
        if (panel) panel.insertBefore(aviso, panel.querySelector("#cartItemsContainer"));
    }
    aviso.textContent = "⚠ " + mensaje;
    aviso.classList.add("show");
    clearTimeout(window.__bbCartStockNoticeTimer);
    window.__bbCartStockNoticeTimer = setTimeout(() => aviso.classList.remove("show"), 5000);
}

export async function cargarCarrito() {
    const container = document.getElementById("cartItemsContainer");
    if (!container) return;

    let carrito = JSON.parse(localStorage.getItem(obtenerCarritoKey())) || [];
    carrito = await sincronizarStockCarrito(carrito);
    carrito = await completarImagenesCarrito(carrito);

    if (carrito.length === 0) {
        container.innerHTML = `
            <div class="cart-empty-container">
                <div class="cart-empty-icon">🛍</div>
                <span class="cart-empty-label">AÚN NO HAS AGREGADO PRODUCTOS</span>
                <h3 class="cart-empty-title">Tu carrito está vacío</h3>
                <p class="cart-empty-desc">Descubre tus favoritos y agrégalos aquí para continuar con tu compra.</p>
                <a href="${window.contextPath}/Usuario/Producto.html" class="cart-empty-btn">EXPLORAR PRODUCTOS <span>→</span></a>
            </div>
        `;
        document.getElementById("resumenSubtotal").innerText = "$0";
        document.getElementById("resumenTotal").innerText = "$0";
        const countLabel = document.getElementById("cartItemCountLabel");
        if (countLabel) countLabel.innerText = "0 productos";
        return;
    }

    let subtotalGeneral = 0;

    container.innerHTML = carrito.map((item, index) => {
        const precioNum = Number(item.precio) || 0;
        const cantidadNum = Number(item.cantidad) || 0;
        const totalItem = precioNum * cantidadNum;
        subtotalGeneral += totalItem;
        const maxStockReached = cantidadNum >= Number(item.stock || 0);

        return `
            <article class="cart-item-row">
                <div class="cart-item-left">
                    <div class="cart-item-img-box">
                        <img src="${resolveCartImage(item.imagen)}" alt="${escapeAttr(item.nombre)}" class="cart-item-img" data-fallback-img="true">
                    </div>
                    <div class="cart-item-info">
                        <span class="cart-item-tag">BEAUTY BOOST</span>
                        <h4 class="cart-item-name">${escapeAttr(item.nombre)}</h4>
                        <p class="cart-item-price">$${precioNum.toLocaleString("es-CO")} <span>c/u</span></p>
                    </div>
                </div>

                <div class="cart-item-right">
                    <div class="cart-qty-block">
                        <span class="cart-qty-label">Cantidad</span>
                        <div class="cart-qty-controls">
                            <button type="button" data-cart-qty-index="${index}" data-cart-qty-change="-1" class="cart-qty-btn">−</button>
                            <span class="cart-qty-val">${cantidadNum}</span>
                            <button type="button" data-cart-qty-index="${index}" data-cart-qty-change="1" class="cart-qty-btn" ${maxStockReached ? 'disabled title="Stock máximo disponible"' : ""}>+</button>
                        </div>
                    </div>
                    <div class="cart-item-total-wrap">
                        <span class="cart-item-total-label">Total</span>
                        <strong class="cart-item-total-price">$${totalItem.toLocaleString("es-CO")}</strong>
                    </div>
                    <button type="button" data-cart-delete-index="${index}" class="cart-delete-btn" title="Eliminar producto">×</button>
                </div>
            </article>
        `;
    }).join("");

    container.querySelectorAll('img[data-fallback-img="true"]').forEach((img) => {
        img.addEventListener("error", function handleImgError() {
            this.removeEventListener("error", handleImgError);
            this.src = window.contextPath + "/Vista/img/default.jpg";
        });
    });

    const countLabel = document.getElementById("cartItemCountLabel");
    if (countLabel) {
        countLabel.innerText = carrito.reduce((sum, item) => sum + (Number(item.cantidad) || 0), 0) + " unidades";
    }
    document.getElementById("resumenSubtotal").innerText = "$" + Number(subtotalGeneral).toLocaleString("es-CO");
    document.getElementById("resumenTotal").innerText = "$" + Number(subtotalGeneral).toLocaleString("es-CO");
}

export async function cambiarCantidad(index, cambio) {
    let carrito = JSON.parse(localStorage.getItem(obtenerCarritoKey())) || [];
    if (!carrito[index]) return;

    const nueva = (Number(carrito[index].cantidad) || 0) + Number(cambio || 0);
    if (nueva <= 0) {
        carrito.splice(index, 1);
        localStorage.setItem(obtenerCarritoKey(), JSON.stringify(carrito));
        await cargarCarrito();
        return;
    }

    const check = await validarStockCarrito(carrito[index].id, nueva);
    if (check.status !== "success") {
        mostrarAvisoStockCarrito(check.message || "No puedes superar el stock disponible.");
        await cargarCarrito();
        return;
    }

    carrito[index].cantidad = nueva;
    carrito[index].stock = Number(check.stock);
    localStorage.setItem(obtenerCarritoKey(), JSON.stringify(carrito));
    await cargarCarrito();
}

export function eliminarItem(index) {
    let carrito = JSON.parse(localStorage.getItem(obtenerCarritoKey())) || [];
    carrito.splice(index, 1);
    localStorage.setItem(obtenerCarritoKey(), JSON.stringify(carrito));
    cargarCarrito();
}

export function procesarPago() {
    const carrito = JSON.parse(localStorage.getItem(obtenerCarritoKey())) || [];
    if (carrito.length === 0) {
        window.location.href = window.contextPath + "/Usuario/Checkout.html?carritoVacio=true";
        return;
    }
    window.location.href = window.contextPath + "/Usuario/Checkout.html";
}

window.cambiarCantidad = cambiarCantidad;
window.eliminarItem = eliminarItem;
window.procesarPago = procesarPago;

document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("cartItemsContainer");
    if (container) {
        container.addEventListener("click", async (e) => {
            const qtyBtn = e.target.closest("[data-cart-qty-index]");
            if (qtyBtn) {
                const idx = Number(qtyBtn.getAttribute("data-cart-qty-index"));
                const chg = Number(qtyBtn.getAttribute("data-cart-qty-change"));
                await cambiarCantidad(idx, chg);
                return;
            }

            const delBtn = e.target.closest("[data-cart-delete-index]");
            if (delBtn) {
                const idx = Number(delBtn.getAttribute("data-cart-delete-index"));
                eliminarItem(idx);
            }
        });
    }

    document.getElementById("btnContinuarPago")?.addEventListener("click", procesarPago);

    cargarCarrito();
});
