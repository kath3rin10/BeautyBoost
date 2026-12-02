const PRODUCTOS_ENDPOINTS = [
    "/api/producto",
    "/api/productos",
    "/productos"
];

const SUBCATEGORIAS_ENDPOINTS = [
    "/api/subcategoria",
    "/api/subcategorias",
    "/subcategorias"
];

const FAVORITOS_ENDPOINTS = [
    "/api/favorito",
    "/api/favoritos",
    "/favoritos"
];

const RESENAS_ENDPOINTS = [
    "/api/resena-usuario",
    "/api/resenas",
    "/resenas"
];

async function fetchJsonFirstAvailable(endpoints, options = {}) {
    let lastError = null;

    for (const url of endpoints) {
        try {
            const response = await fetch(url, {
                credentials: "include",
                headers: {
                    "Accept": "application/json, text/plain, */*",
                    ...(options.headers || {})
                },
                ...options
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

    throw lastError || new Error("No se encontró un endpoint disponible.");
}

export function mapProductoToCatalogItem(p, subcategoriasMap = new Map()) {
    const idProducto = Number(p.idProducto ?? p.id_producto ?? p.id ?? 0);
    const nombre = p.nombreProd ?? p.nombre_prod ?? p.nombre ?? "";
    const desc = p.descripcionProd ?? p.descripcion_prod ?? p.descripcion ?? "";
    const img = p.imagenUrl ?? p.imagen_url ?? p.imagen ?? "";

    const categoriaObj = p.categoria && typeof p.categoria === "object" ? p.categoria : null;
    const categoriaId = Number(
        p.categoriaId ??
        p.categoriaIdCategoria ??
        p.categoria_id_categoria ??
        (categoriaObj ? (categoriaObj.idCategoria ?? categoriaObj.id_categoria ?? categoriaObj.id) : 0)
    );

    const subcatObj = p.subcategoria && typeof p.subcategoria === "object" ? p.subcategoria : null;
    const subcatId = Number(
        p.subcategoriaId ??
        p.subcategoriaIdSubcategoria ??
        p.subcategoria_id_subcategoria ??
        (subcatObj ? (subcatObj.idSubcategoria ?? subcatObj.id_subcategoria ?? subcatObj.id) : 0)
    );

    const subcatNombre =
        p.subcategoriaNombre ??
        (subcatObj ? (subcatObj.nombreSubcategoria ?? subcatObj.nombre_subcategoria ?? subcatObj.nombre) : null) ??
        subcategoriasMap.get(subcatId) ??
        "";

    const categoriaSlug =
        categoriaId === 1 ? "cuidado-facial" :
            categoriaId === 2 ? "maquillaje" :
                categoriaId === 11 ? "brochas" :
                    categoriaId === 13 ? "novedades" :
                        "otros";

    return {
        id: idProducto,
        nombre: String(nombre),
        categoria: categoriaSlug,
        categoriaIdCategoria: categoriaId,
        precio: Number(p.precio ?? 0),
        stock: Number(p.stock ?? 0),
        imagen: String(img),
        descripcion: String(desc),
        badge: p.badge || (categoriaId === 13 ? "Novedad" : "Producto"),
        subcategoriaId: subcatId,
        subcategoriaNombre: String(subcatNombre)
    };
}

export async function obtenerCatalogoProductos() {
    let subcategoriasMap = new Map();

    try {
        const subcategorias = await fetchJsonFirstAvailable(SUBCATEGORIAS_ENDPOINTS);
        if (Array.isArray(subcategorias)) {
            subcategorias.forEach((s) => {
                const id = Number(s.idSubcategoria ?? s.id_subcategoria ?? s.id);
                const nombre = s.nombreSubcategoria ?? s.nombre_subcategoria ?? s.nombre ?? "";
                if (id) subcategoriasMap.set(id, nombre);
            });
        }
    } catch {
        // Continúa si subcategorías no está disponible
    }

    const rawProductos = await fetchJsonFirstAvailable(PRODUCTOS_ENDPOINTS);
    const lista = Array.isArray(rawProductos)
        ? rawProductos
        : (rawProductos && Array.isArray(rawProductos.content) ? rawProductos.content : []);

    return lista
        .filter((p) => {
            const estado = (p.estadoProducto ?? p.estado_producto ?? "Activo").toString().toLowerCase();
            return estado === "activo" || estado === "";
        })
        .map((p) => mapProductoToCatalogItem(p, subcategoriasMap));
}

export async function obtenerFavoritosUsuario(usuarioId) {
    if (!usuarioId) return [];
    const data = await fetchJsonFirstAvailable(FAVORITOS_ENDPOINTS);
    if (!Array.isArray(data)) return [];
    return data
        .filter((f) => {
            const uid = f.usuarioIdUsuario ?? f.usuario_id_usuario ?? f.usuarioId ?? f.usuario?.idUsuario ?? f.usuario?.id;
            return Number(uid) === Number(usuarioId);
        })
        .map((f) => Number(f.productoIdProducto ?? f.producto_id_producto ?? f.productoId ?? f.producto?.idProducto ?? f.producto?.id))
        .filter(Boolean);
}

export async function listarResenasApi() {
    const data = await fetchJsonFirstAvailable(RESENAS_ENDPOINTS);
    return Array.isArray(data) ? data : [];
}

export async function crearResenaProducto(payload) {
    return fetchJsonFirstAvailable(RESENAS_ENDPOINTS, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });
}