const ADMIN_RESENAS_ENDPOINTS = [
    "/api/admin/resenas",
    "/api/resenas",
    "/resenas",
    "/AdminResenaServlet"
];

const USUARIOS_REF_ENDPOINTS = [
    "/api/usuarios",
    "/usuarios"
];

const PRODUCTOS_REF_ENDPOINTS = [
    "/api/productos",
    "/productos"
];

async function tryFetchJson(endpoints) {
    let lastError = null;

    for (const url of endpoints) {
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
            if (contentType.includes("application/json")) {
                return await response.json();
            }

            const text = await response.text();
            return text ? JSON.parse(text) : null;
        } catch (err) {
            lastError = err;
        }
    }

    throw lastError || new Error("No se encontró un endpoint de reseñas disponible.");
}

async function tryFetchOptionalList(endpoints) {
    for (const url of endpoints) {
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
            const data = await response.json();
            if (Array.isArray(data)) return data;
            if (data && Array.isArray(data.content)) return data.content;
        } catch {
            // Ignora errores en endpoints de referencia opcionales
        }
    }
    return [];
}

/**
 * Obtiene y normaliza la lista de reseñas (`resenasAdmin`) para la vista administrativa.
 * @returns {Promise<Array<{
 *   usuario: string,
 *   correo: string,
 *   producto: string | null,
 *   productoId: string | number,
 *   calificacion: number,
 *   observacion: string,
 *   fecha: string
 * }>>}
 */
export async function obtenerResenasAdmin() {
    const [rawResenas, usuariosRef, productosRef] = await Promise.all([
        tryFetchJson(ADMIN_RESENAS_ENDPOINTS),
        tryFetchOptionalList(USUARIOS_REF_ENDPOINTS),
        tryFetchOptionalList(PRODUCTOS_REF_ENDPOINTS)
    ]);

    const lista = Array.isArray(rawResenas)
        ? rawResenas
        : (rawResenas && Array.isArray(rawResenas.resenasAdmin)
            ? rawResenas.resenasAdmin
            : (rawResenas && Array.isArray(rawResenas.content) ? rawResenas.content : []));

    const usuariosMap = new Map();
    usuariosRef.forEach((u) => {
        const id = Number(u.idUsuario ?? u.id_usuario ?? u.id ?? 0);
        if (id) {
            const fullName = `${u.nombre ?? ""} ${u.apellido ?? ""}`.trim() || u.correo || "";
            usuariosMap.set(id, {
                nombre: fullName,
                correo: u.correo ?? ""
            });
        }
    });

    const productosMap = new Map();
    productosRef.forEach((p) => {
        const id = Number(p.idProducto ?? p.id_producto ?? p.id ?? 0);
        if (id) {
            productosMap.set(id, p.nombreProd ?? p.nombre_prod ?? p.nombre ?? "");
        }
    });

    return lista.map((r) => {
        const usuarioObj = r.usuario && typeof r.usuario === "object" ? r.usuario : null;
        const usuarioId = Number(
            r.usuarioIdUsuario ??
            r.usuario_id_usuario ??
            (usuarioObj ? (usuarioObj.idUsuario ?? usuarioObj.id_usuario ?? usuarioObj.id) : 0)
        );
        const refUsuario = usuarioId ? usuariosMap.get(usuarioId) : null;

        const nombreUsuario =
            r.usuario && typeof r.usuario === "string"
                ? r.usuario
                : (r.nombreUsuario ??
                    (usuarioObj
                        ? `${usuarioObj.nombre ?? ""} ${usuarioObj.apellido ?? ""}`.trim() || usuarioObj.correo
                        : null) ??
                    (refUsuario ? refUsuario.nombre : "") ??
                    "");

        const correoUsuario =
            r.correo ??
            (usuarioObj ? usuarioObj.correo : null) ??
            (refUsuario ? refUsuario.correo : "") ??
            "";

        const productoObj = r.producto && typeof r.producto === "object" ? r.producto : null;
        const productoId =
            r.productoId ??
            r.productoIdProducto ??
            r.producto_id_producto ??
            (productoObj ? (productoObj.idProducto ?? productoObj.id_producto ?? productoObj.id) : "") ??
            "";

        const productoNombreRaw =
            r.producto && typeof r.producto === "string"
                ? r.producto
                : (r.nombreProducto ??
                    (productoObj ? (productoObj.nombreProd ?? productoObj.nombre_prod ?? productoObj.nombre) : null) ??
                    (Number(productoId) ? productosMap.get(Number(productoId)) : null));

        const calificacion = Number(r.calificacion ?? 0);
        const observacion = r.observacion ?? r.comentario ?? "";
        const fecha = r.fecha ?? r.fechaCreacion ?? "";

        return {
            usuario: String(nombreUsuario),
            correo: String(correoUsuario),
            producto: productoNombreRaw != null && String(productoNombreRaw).trim() !== ""
                ? String(productoNombreRaw)
                : null,
            productoId,
            calificacion: Number.isNaN(calificacion) ? 0 : calificacion,
            observacion: String(observacion),
            fecha: String(fecha)
        };
    });
}