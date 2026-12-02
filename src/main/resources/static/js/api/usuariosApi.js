const ADMIN_USUARIOS_ENDPOINTS = [
    "/api/admin/usuarios",
    "/api/usuarios",
    "/usuarios",
    "/AdminUsuariosServlet"
];

function formatDateToYyyyMmDd(rawDate) {
    if (!rawDate) return "";
    const str = String(rawDate).trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
    if (match) return `${match[1]}-${match[2]}-${match[3]}`;

    const parsed = new Date(str);
    if (Number.isNaN(parsed.getTime())) return "";
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

export function normalizeUsuarioItem(u) {
    const rolObj = u.rol && typeof u.rol === "object" ? u.rol : null;
    const rolesIdRol = Number(
        u.rolesIdRol ??
        u.roles_id_rol ??
        (rolObj ? (rolObj.idRol ?? rolObj.id_rol) : 2)
    );

    const tipoDocObj = u.tipoDocumento && typeof u.tipoDocumento === "object" ? u.tipoDocumento : null;
    const tipoDocumentoIdTipoDocumento = Number(
        u.tipoDocumentoIdTipoDocumento ??
        u.tipo_documento_id_tipo_documento ??
        (typeof u.tipoDocumento === "number" || typeof u.tipoDocumento === "string" ? u.tipoDocumento : null) ??
        (tipoDocObj ? (tipoDocObj.idTipoDocumento ?? tipoDocObj.id_tipo_documento) : 1)
    );

    const tipoUsrObj = u.tipoUsuario && typeof u.tipoUsuario === "object" ? u.tipoUsuario : null;
    const tipoUsuarioIdTipoUsuario = Number(
        u.tipoUsuarioIdTipoUsuario ??
        u.tipo_usuario_id_tipo_usuario ??
        (typeof u.tipoUsuario === "number" || typeof u.tipoUsuario === "string" ? u.tipoUsuario : null) ??
        (tipoUsrObj ? (tipoUsrObj.idTipoUsuario ?? tipoUsrObj.id_tipo_usuario) : (rolesIdRol === 1 ? 1 : 4))
    );

    const estadoRaw = u.estadoUsuario ?? u.estado_usuario ?? "Activo";
    const estadoUsuario = estadoRaw == null || String(estadoRaw).trim() === ""
        ? "Activo"
        : String(estadoRaw);

    return {
        idUsuario: Number(u.idUsuario ?? u.id_usuario ?? u.id ?? 0),
        nombre: u.nombre == null ? "" : String(u.nombre),
        apellido: u.apellido == null ? "" : String(u.apellido),
        correo: u.correo == null ? "" : String(u.correo),
        telefono: u.telefono == null || String(u.telefono).trim() === "" ? null : String(u.telefono),
        numeroIdentificacion: u.numeroIdentificacion ?? u.numero_identificacion ?? null,
        rolesIdRol,
        estadoUsuario,
        fechaNacimiento: formatDateToYyyyMmDd(u.fechaNacimiento ?? u.fecha_nacimiento),
        tipoDocumentoIdTipoDocumento,
        tipoUsuarioIdTipoUsuario,
        autorizacionDatos: u.autorizacionDatos ?? u.autorizacion_datos ?? "SI"
    };
}

/**
 * Obtiene el listado completo de usuarios registrados para el panel administrativo.
 * @returns {Promise<Array<ReturnType<typeof normalizeUsuarioItem>>>}
 */
export async function obtenerUsuariosAdmin() {
    let lastError = null;

    for (const url of ADMIN_USUARIOS_ENDPOINTS) {
        try {
            const response = await fetch(url, {
                method: "GET",
                credentials: "include",
                headers: {
                    "Accept": "application/json, text/plain, */*"
                }
            });

            if (response.status === 404 || response.status === 405) {
                continue;
            }

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(errText || `Error HTTP ${response.status}`);
            }

            const contentType = response.headers.get("content-type") || "";
            let parsed = null;

            if (contentType.includes("application/json")) {
                parsed = await response.json();
            } else {
                const text = await response.text();
                parsed = text ? JSON.parse(text) : [];
            }

            const lista = Array.isArray(parsed)
                ? parsed
                : (parsed && Array.isArray(parsed.listaUsuarios)
                    ? parsed.listaUsuarios
                    : (parsed && Array.isArray(parsed.content) ? parsed.content : []));

            return lista.map(normalizeUsuarioItem);
        } catch (err) {
            lastError = err;
        }
    }

    throw lastError || new Error("No se pudo obtener la lista de usuarios.");
}

/**
 * Obtiene el detalle de un usuario específico (`usuarioDetalle`) para su edición administrativa.
 * @param {string|number} idUsuario
 * @returns {Promise<ReturnType<typeof normalizeUsuarioItem> | null>}
 */
export async function obtenerUsuarioDetalleAdmin(idUsuario) {
    const targetId = Number(idUsuario);
    if (!targetId) return null;

    const detailEndpoints = [
        `/api/admin/usuarios/${encodeURIComponent(targetId)}`,
        `/api/usuarios/${encodeURIComponent(targetId)}`,
        `/AdminUsuariosServlet?action=ver&idUsuario=${encodeURIComponent(targetId)}`
    ];

    for (const url of detailEndpoints) {
        try {
            const response = await fetch(url, {
                method: "GET",
                credentials: "include",
                headers: {
                    "Accept": "application/json, text/plain, */*"
                }
            });

            if (response.status === 404 || response.status === 405 || !response.ok) {
                continue;
            }

            const contentType = response.headers.get("content-type") || "";
            let parsed = null;

            if (contentType.includes("application/json")) {
                parsed = await response.json();
            } else {
                const text = await response.text();
                parsed = text ? JSON.parse(text) : null;
            }

            const rawUser = parsed && typeof parsed === "object"
                ? (parsed.usuarioDetalle || parsed.usuario || parsed)
                : null;

            if (rawUser && (rawUser.idUsuario ?? rawUser.id_usuario ?? rawUser.id)) {
                return normalizeUsuarioItem(rawUser);
            }
        } catch {
            // Intenta siguiente endpoint o fallback en listado
        }
    }

    const todos = await obtenerUsuariosAdmin();
    return todos.find((u) => Number(u.idUsuario) === targetId) || null;
}

/**
 * Ejecuta acciones administrativas sobre usuarios (`crear`, `actualizarUsuarioCompleto`, `eliminar`)
 * preservando exactamente los nombres de campos de los formularios originales.
 * @param {Record<string, string>} formData
 * @returns {Promise<{ ok: boolean, status: number, data: any, mensajeExito: string, mensajeError: string }>}
 */
export async function ejecutarAccionUsuarioAdmin(formData) {
    const params = new URLSearchParams();
    Object.entries(formData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            params.append(key, String(value));
        }
    });

    let lastError = null;

    for (const endpoint of ADMIN_USUARIOS_ENDPOINTS) {
        try {
            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
                    "Accept": "application/json, text/plain, */*"
                },
                credentials: "include",
                body: params.toString()
            });

            if (response.status === 404 || response.status === 405) {
                continue;
            }

            const contentType = response.headers.get("content-type") || "";
            let parsed = null;

            if (contentType.includes("application/json")) {
                parsed = await response.json();
            } else {
                const text = await response.text();
                try {
                    parsed = JSON.parse(text);
                } catch {
                    parsed = text;
                }
            }

            const isObj = parsed && typeof parsed === "object";
            const ok = response.ok && !(isObj && (parsed.success === false || parsed.status === "error"));

            const mensajeExito =
                (isObj && (parsed.mensajeExito || parsed.message || parsed.success)) ||
                (ok && typeof parsed === "string" ? parsed : "");

            const mensajeError =
                (isObj && (parsed.mensajeError || parsed.error || (!ok ? parsed.message : ""))) ||
                (!ok && typeof parsed === "string" ? parsed : "");

            return {
                ok,
                status: response.status,
                data: parsed,
                mensajeExito: ok ? (typeof mensajeExito === "string" ? mensajeExito : "") : "",
                mensajeError: !ok ? (mensajeError || "No se pudo completar la acción sobre el usuario.") : ""
            };
        } catch (err) {
            lastError = err;
        }
    }

    throw lastError || new Error("No se pudo conectar con el servicio de usuarios.");
}