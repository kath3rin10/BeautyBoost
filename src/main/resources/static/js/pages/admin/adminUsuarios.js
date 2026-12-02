import { obtenerUsuariosAdmin, ejecutarAccionUsuarioAdmin } from "../../api/usuariosApi.js";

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

function esc(value) {
    if (value == null) return "";
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function mostrarMensajesFlash() {
    const mensajeExito = sessionStorage.getItem("mensajeExito");
    const mensajeError = sessionStorage.getItem("mensajeError");
    sessionStorage.removeItem("mensajeExito");
    sessionStorage.removeItem("mensajeError");

    const exitoEl = document.getElementById("adminMensajeExito");
    if (exitoEl) {
        if (mensajeExito && mensajeExito.trim() !== "") {
            exitoEl.textContent = mensajeExito;
            exitoEl.style.display = "";
        } else {
            exitoEl.style.display = "none";
        }
    }

    const errorEl = document.getElementById("adminMensajeError");
    if (errorEl) {
        if (mensajeError && mensajeError.trim() !== "") {
            errorEl.textContent = mensajeError;
            errorEl.style.display = "";
        } else {
            errorEl.style.display = "none";
        }
    }
}

function poblarModalEditarUsuario(btn) {
    if (!btn) return;
    const d = btn.dataset;
    const campos = [
        ["editId", "id"],
        ["editNombre", "nombre"],
        ["editApellido", "apellido"],
        ["editCorreo", "correo"],
        ["editTelefono", "telefono"],
        ["editDocumento", "documento"],
        ["editFecha", "fecha"],
        ["editTipoDocumento", "tipoDocumento"],
        ["editTipoUsuario", "tipoUsuario"],
        ["editRol", "rol"],
        ["editEstado", "estado"],
        ["editAutorizacion", "autorizacion"]
    ];
    campos.forEach(([id, k]) => {
        const e = document.getElementById(id);
        if (e) e.value = d[k] || "";
    });
}

function renderUsuariosTabla(listaUsuarios) {
    const totalEl = document.getElementById("totalUsuariosTexto");
    if (totalEl) {
        totalEl.textContent = `${Array.isArray(listaUsuarios) ? listaUsuarios.length : 0} registros encontrados.`;
    }

    const tbody = document.getElementById("listaUsuariosBody");
    if (!tbody) return;

    if (!Array.isArray(listaUsuarios) || listaUsuarios.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-admin-state">No hay usuarios registrados en la base de datos.</td></tr>';
        return;
    }

    tbody.innerHTML = listaUsuarios.map((usr) => {
        const estado = !usr.estadoUsuario || String(usr.estadoUsuario).trim() === ""
            ? "Activo"
            : String(usr.estadoUsuario);
        const statusClass = estado.toLowerCase() === "inactivo" ? "inactive" : "active";
        const rolTexto = Number(usr.rolesIdRol) === 1 ? "Administrador" : "Cliente";
        const identificacionTexto = usr.numeroIdentificacion == null || String(usr.numeroIdentificacion).trim() === ""
            ? "Sin identificación"
            : String(usr.numeroIdentificacion);
        const telefonoTexto = usr.telefono == null || String(usr.telefono).trim() === ""
            ? "Sin teléfono"
            : String(usr.telefono);

        return `
            <tr data-searchable>
                <td><strong>#${usr.idUsuario}</strong></td>
                <td><div class="admin-user-cell"><strong>${esc(usr.nombre)} ${esc(usr.apellido)}</strong><small>${esc(identificacionTexto)}</small></div></td>
                <td><div class="admin-user-cell"><span>${esc(usr.correo)}</span><small>${esc(telefonoTexto)}</small></div></td>
                <td><span>${rolTexto}</span></td>
                <td><span class="status-badge ${statusClass}">${esc(estado)}</span></td>
                <td>
                    <div class="admin-row-actions">
                        <button type="button" class="user-action" title="Editar usuario" aria-label="Editar usuario"
                            data-modal-open="editarUsuarioModal"
                            data-id="${esc(usr.idUsuario)}"
                            data-nombre="${esc(usr.nombre)}"
                            data-apellido="${esc(usr.apellido)}"
                            data-correo="${esc(usr.correo)}"
                            data-telefono="${esc(usr.telefono ?? "")}"
                            data-documento="${esc(usr.numeroIdentificacion ?? "")}"
                            data-rol="${esc(usr.rolesIdRol)}"
                            data-estado="${esc(estado)}"
                            data-fecha="${esc(usr.fechaNacimiento ?? "")}"
                            data-tipo-documento="${esc(usr.tipoDocumentoIdTipoDocumento)}"
                            data-tipo-usuario="${esc(usr.tipoUsuarioIdTipoUsuario)}"
                            data-autorizacion="${esc(usr.autorizacionDatos ?? "SI")}">
                            <i class="fas fa-pen"></i><span>Editar</span>
                        </button>
                        <a class="user-action" title="Ver perfil" aria-label="Ver perfil" href="/Administrador/Admin_usuario_perfil.html?idUsuario=${encodeURIComponent(usr.idUsuario)}">
                            <i class="fas fa-eye"></i><span>Ver</span>
                        </a>
                        <form class="delete-user-form" data-id-usuario="${esc(usr.idUsuario)}">
                            <input type="hidden" name="action" value="eliminar">
                            <input type="hidden" name="idUsuario" value="${esc(usr.idUsuario)}">
                            <button class="user-action delete" type="submit" title="Eliminar usuario" aria-label="Eliminar usuario">
                                <i class="fas fa-trash"></i><span>Eliminar</span>
                            </button>
                        </form>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

function bindModales() {
    document.addEventListener("click", (e) => {
        const openBtn = e.target.closest("[data-modal-open]");
        if (openBtn) {
            const modalId = openBtn.getAttribute("data-modal-open");
            const modal = document.getElementById(modalId);
            if (!modal) return;

            if (modalId === "editarUsuarioModal") {
                poblarModalEditarUsuario(openBtn);
            }

            modal.hidden = false;
            document.body.classList.add("modal-open");
            return;
        }

        if (e.target.closest("[data-modal-close]")) {
            const modal = e.target.closest(".bb-modal-overlay");
            if (modal) {
                modal.hidden = true;
                document.body.classList.remove("modal-open");
            }
        } else if (e.target.classList.contains("bb-modal-overlay")) {
            e.target.hidden = true;
            document.body.classList.remove("modal-open");
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            document.querySelectorAll(".bb-modal-overlay:not([hidden])").forEach((m) => {
                m.hidden = true;
                document.body.classList.remove("modal-open");
            });
        }
    });
}

async function recargarUsuarios() {
    const lista = await obtenerUsuariosAdmin();
    renderUsuariosTabla(lista);
}

function bindFormularios() {
    const crearForm = document.getElementById("crearUsuarioForm");
    if (crearForm) {
        crearForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (!crearForm.reportValidity()) return;
            const fd = Object.fromEntries(new FormData(crearForm).entries());
            const res = await ejecutarAccionUsuarioAdmin(fd);
            if (res.ok) {
                sessionStorage.setItem("mensajeExito", res.mensajeExito || "Usuario creado correctamente.");
                document.getElementById("crearUsuarioModal").hidden = true;
                document.body.classList.remove("modal-open");
                crearForm.reset();
                mostrarMensajesFlash();
                await recargarUsuarios();
            } else {
                sessionStorage.setItem("mensajeError", res.mensajeError);
                mostrarMensajesFlash();
            }
        });
    }

    const editarForm = document.getElementById("editarUsuarioForm");
    if (editarForm) {
        editarForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (!editarForm.reportValidity()) return;
            const fd = Object.fromEntries(new FormData(editarForm).entries());
            const res = await ejecutarAccionUsuarioAdmin(fd);
            if (res.ok) {
                sessionStorage.setItem("mensajeExito", res.mensajeExito || "Usuario actualizado correctamente.");
                document.getElementById("editarUsuarioModal").hidden = true;
                document.body.classList.remove("modal-open");
                mostrarMensajesFlash();
                await recargarUsuarios();
            } else {
                sessionStorage.setItem("mensajeError", res.mensajeError);
                mostrarMensajesFlash();
            }
        });
    }

    document.addEventListener("submit", async (e) => {
        const delForm = e.target.closest(".delete-user-form");
        if (!delForm) return;
        e.preventDefault();
        if (!confirm("¿Eliminar este usuario? Esta acción no se puede deshacer.")) return;

        const fd = Object.fromEntries(new FormData(delForm).entries());
        const res = await ejecutarAccionUsuarioAdmin(fd);
        if (res.ok) {
            sessionStorage.setItem("mensajeExito", res.mensajeExito || "Usuario eliminado correctamente.");
            mostrarMensajesFlash();
            await recargarUsuarios();
        } else {
            sessionStorage.setItem("mensajeError", res.mensajeError);
            mostrarMensajesFlash();
        }
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    const admin = obtenerAdminSesion();
    if (!esAdministradorValido(admin)) {
        window.location.href = "/login.html";
        return;
    }

    hidratarTopbarAdmin(admin);
    mostrarMensajesFlash();
    bindModales();
    bindFormularios();

    try {
        await recargarUsuarios();
    } catch (error) {
        console.error("Error cargando usuarios administrativos:", error);
    }
});