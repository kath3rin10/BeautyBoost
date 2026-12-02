import {
    obtenerCatalogoProductos,
    obtenerFavoritosUsuario,
    crearResenaProducto
} from "../../api/productosApi.js";

function getUsuarioSesion() {
    try {
        const raw = sessionStorage.getItem("usuarioSesion");
        if (!raw) return null;
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

async function hidratarEstadoSesionEnDOM() {
    const body = document.body;
    const usuario = getUsuarioSesion();

    const cloudinaryBase = body.getAttribute("data-cloudinary-base") || "https://res.cloudinary.com/dxxi1h8i8/image/upload/v1756847815/";
    const logoImg = document.getElementById("headerLogoImg");
    if (logoImg && !logoImg.getAttribute("src")) {
        logoImg.src = `${cloudinaryBase}logo.png`;
    }

    const navbarUserSlot = document.getElementById("navbarUserSlot");
    const adminBackLink = document.getElementById("adminDashboardBackLink");
    const loggedInReviewBox = document.getElementById("reviewFormLoggedInContainer");
    const loggedOutReviewBox = document.getElementById("reviewFormLoggedOutContainer");

    if (!usuario) {
        body.setAttribute("data-user-email", "");
        body.setAttribute("data-logged-in", "false");
        body.setAttribute("data-favorite-ids", "[]");

        if (adminBackLink) adminBackLink.style.display = "none";
        if (loggedInReviewBox) loggedInReviewBox.style.display = "none";
        if (loggedOutReviewBox) loggedOutReviewBox.style.display = "block";
        if (navbarUserSlot) {
            navbarUserSlot.innerHTML = '<a href="/login.html" class="header-user navbar-user-name login-header-btn">Iniciar Sesión</a>';
        }
        return;
    }

    const correoLogin = usuario.correo || usuario.email || "";
    const nombreLogin = usuario.nombre || correoLogin;
    const idRol = Number(usuario.rolesIdRol ?? usuario.roles_id_rol ?? usuario.rol?.idRol ?? 2);
    const esAdmin = idRol === 1 || String(usuario.rol || "").toLowerCase().includes("admin");
    const usuarioId = usuario.idUsuario ?? usuario.id_usuario ?? usuario.id;

    body.setAttribute("data-user-email", correoLogin);
    body.setAttribute("data-logged-in", "true");

    if (adminBackLink) {
        adminBackLink.style.display = esAdmin ? "" : "none";
    }

    if (navbarUserSlot) {
        navbarUserSlot.innerHTML = `<a href="/Usuario/Perfil_usuario.html" class="header-user navbar-user-name" title="Mi Perfil"><span class="header-user-icon">👤</span><strong>${nombreLogin}</strong></a>`;
    }

    if (loggedInReviewBox) loggedInReviewBox.style.display = "block";
    if (loggedOutReviewBox) loggedOutReviewBox.style.display = "none";

    let favoritosIds = Array.isArray(usuario.favoritos) ? usuario.favoritos : [];
    if (favoritosIds.length === 0 && usuarioId) {
        try {
            favoritosIds = await obtenerFavoritosUsuario(usuarioId);
        } catch {
            favoritosIds = [];
        }
    }
    body.setAttribute("data-favorite-ids", JSON.stringify(favoritosIds));
}

async function cargarProductosCatalogo() {
    try {
        const productos = await obtenerCatalogoProductos();
        window.products = productos;

        if (typeof window.establecerProductosCatalogo === "function") {
            window.establecerProductosCatalogo(productos);
        } else if (typeof window.filtrarProductos === "function") {
            window.filtrarProductos();
        } else if (typeof window.renderProducts === "function") {
            window.renderProducts(productos);
        }
        window.dispatchEvent(new CustomEvent("bb:products-loaded", { detail: productos }));
    } catch (error) {
        console.error("Error cargando productos del catálogo:", error);
    }
}

window.publicarResenaDesdeProducto = async function (event) {
    if (event) event.preventDefault();
    const usuario = getUsuarioSesion();
    const messageEl = document.getElementById("productReviewMessage");

    if (!usuario) {
        if (messageEl) messageEl.textContent = "Debes iniciar sesión para publicar una reseña.";
        return false;
    }

    const productoId = Number(document.getElementById("productReviewProductId")?.value || 0);
    const calificacionInput = document.querySelector('#productReviewForm input[name="calificacion"]:checked');
    const observacion = document.getElementById("productReviewComment")?.value.trim() || "";

    if (!calificacionInput) {
        if (messageEl) messageEl.textContent = "Selecciona una calificación de 1 a 5 estrellas.";
        return false;
    }
    if (observacion.length < 3) {
        if (messageEl) messageEl.textContent = "Escribe un comentario de al menos 3 caracteres.";
        return false;
    }

    try {
        await crearResenaProducto({
            observacion,
            calificacion: Number(calificacionInput.value),
            fecha: new Date().toISOString().slice(0, 10),
            estado: "ACTIVO",
            usuarioId: Number(usuario.idUsuario ?? usuario.id_usuario ?? usuario.id),
            productoId
        });

        if (messageEl) messageEl.textContent = "Reseña publicada correctamente.";
        document.getElementById("productReviewForm")?.reset();
        const hiddenId = document.getElementById("productReviewProductId");
        if (hiddenId) hiddenId.value = String(productoId);
        if (typeof window.cargarResenasProducto === "function") {
            await window.cargarResenasProducto(productoId);
        }
    } catch (err) {
        if (messageEl) messageEl.textContent = err.message || "No se pudo publicar la reseña.";
    }
    return false;
};

document.addEventListener("DOMContentLoaded", async () => {
    await hidratarEstadoSesionEnDOM();
    await cargarProductosCatalogo();
});