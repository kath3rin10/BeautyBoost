import {
    obtenerUsuarioDetalleAdmin,
    ejecutarAccionUsuarioAdmin
} from "../../api/usuariosApi.js";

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

function poblarPerfilUsuario(u) {
    const tituloEl = document.getElementById("perfilUsuarioNombreTitulo");
    const subtituloEl = document.getElementById("perfilUsuarioSubtitulo");

    if (tituloEl) {
        tituloEl.textContent = `${u.nombre ?? ""} ${u.apellido ?? ""}`.trim();
    }
    if (subtituloEl) {
        subtituloEl.textContent = `ID #${u.idUsuario} · ${u.correo ?? ""}`;
    }

    const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val;
    };

    setVal("perfilIdUsuario", u.idUsuario ?? "");
    setVal("perfilNombre", u.nombre ?? "");
    setVal("perfilApellido", u.apellido ?? "");
    setVal("perfilCorreo", u.correo ?? "");
    setVal("perfilTelefono", u.telefono == null ? "" : String(u.telefono));
    setVal("perfilDocumento", u.numeroIdentificacion == null ? "" : String(u.numeroIdentificacion));
    setVal("perfilFechaNacimiento", u.fechaNacimiento ?? "");
    setVal("perfilTipoDocumento", String(u.tipoDocumentoIdTipoDocumento || 1));
    setVal("perfilTipoUsuario", String(u.tipoUsuarioIdTipoUsuario || 4));
    setVal("perfilRolesIdRol", String(u.rolesIdRol || 2));
    setVal("perfilEstadoUsuario", String(u.estadoUsuario).toLowerCase() === "inactivo" ? "Inactivo" : "Activo");
    setVal("perfilAutorizacionDatos", String(u.autorizacionDatos).toUpperCase() === "NO" ? "NO" : "SI");
}

function mostrarErrorPerfil(mensaje) {
    const errEl = document.getElementById("perfilMensajeError");
    if (!errEl) return;
    if (mensaje && mensaje.trim() !== "") {
        errEl.textContent = mensaje;
        errEl.style.display = "";
    } else {
        errEl.textContent = "";
        errEl.style.display = "none";
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    const admin = obtenerAdminSesion();
    if (!esAdministradorValido(admin)) {
        window.location.href = "/login.html";
        return;
    }

    hidratarTopbarAdmin(admin);

    const params = new URLSearchParams(window.location.search);
    const idUsuarioParam = params.get("idUsuario");

    if (!idUsuarioParam) {
        window.location.href = "/Administrador/Admin_usuarios.html";
        return;
    }

    try {
        const u = await obtenerUsuarioDetalleAdmin(idUsuarioParam);
        if (!u) {
            window.location.href = "/Administrador/Admin_usuarios.html";
            return;
        }
        poblarPerfilUsuario(u);
    } catch (error) {
        console.error("Error cargando perfil del usuario:", error);
        window.location.href = "/Administrador/Admin_usuarios.html";
        return;
    }

    const form = document.getElementById("perfilUsuarioForm");
    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (!form.reportValidity()) return;
            mostrarErrorPerfil("");

            const fd = Object.fromEntries(new FormData(form).entries());
            const res = await ejecutarAccionUsuarioAdmin(fd);

            if (res.ok) {
                sessionStorage.setItem("mensajeExito", res.mensajeExito || "Usuario actualizado correctamente.");
                window.location.href = "/Administrador/Admin_usuarios.html";
            } else {
                mostrarErrorPerfil(res.mensajeError || "No se pudieron guardar los cambios.");
            }
        });
    }
});