import { obtenerResenasAdmin } from "../../api/resenasApi.js";

function obtenerAdminSesion() {
    try {
        const raw = sessionStorage.getItem("usuarioSesion");
        if (!raw) return null;
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function esAdministradorValido(admin) {
    if (!admin || typeof admin !== "object") return false;
    const rolId = Number(admin.rolesIdRol ?? admin.roles_id_rol ?? admin.rol?.idRol ?? 0);
    const rolNombre = String(admin.rol || admin.nombreRol || "").toLowerCase();
    return rolId === 1 || rolNombre.includes("admin");
}

function hidratarTopbarAdmin(admin) {
    const userNameEl = document.getElementById("adminUserNameText");
    if (userNameEl && admin) {
        userNameEl.textContent = admin.nombre || admin.correo || "Administrador";
    }
}

function renderEstrellasHtml(calificacion) {
    const rr = Math.trunc(Number(calificacion || 0));
    let stars = "";
    for (let st = 1; st <= 5; st++) {
        stars += `<span class="${st <= rr ? "filled" : ""}">★</span>`;
    }
    return stars;
}

function renderResenasTabla(resenas) {
    const tbody = document.getElementById("resenasAdminBody");
    if (!tbody) return;

    if (!Array.isArray(resenas) || resenas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-admin-state">No hay reseñas registradas.</td></tr>';
        return;
    }

    tbody.innerHTML = resenas.map((r) => {
        const productoTexto = r.producto != null && String(r.producto).trim() !== ""
            ? r.producto
            : "Producto no disponible";
        const estrellasHtml = renderEstrellasHtml(r.calificacion);

        return `<tr><td><strong>${r.usuario ?? ""}</strong><br><small>${r.correo ?? ""}</small></td><td><strong>${productoTexto}</strong><br><small>#${r.productoId ?? ""}</small></td><td><span class="review-admin-stars">${estrellasHtml}</span> ${r.calificacion ?? 0}/5</td><td>${r.observacion ?? ""}</td><td>${r.fecha ?? ""}</td></tr>`;
    }).join("");
}

document.addEventListener("DOMContentLoaded", async () => {
    const admin = obtenerAdminSesion();
    if (!esAdministradorValido(admin)) {
        window.location.href = "/login.html";
        return;
    }

    hidratarTopbarAdmin(admin);

    try {
        const resenas = await obtenerResenasAdmin();
        renderResenasTabla(resenas);
    } catch (error) {
        console.error("Error cargando reseñas administrativas:", error);
    }
});