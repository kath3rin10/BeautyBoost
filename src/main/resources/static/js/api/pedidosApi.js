const DASHBOARD_ENDPOINTS = [
    "/api/admin/dashboard",
    "/api/dashboard",
    "/AdminDashboardServlet"
];

const PEDIDOS_ENDPOINTS = [
    "/api/pedidos",
    "/pedidos"
];

const PRODUCTOS_ENDPOINTS = [
    "/api/productos",
    "/productos"
];

const CATEGORIAS_ENDPOINTS = [
    "/api/categorias",
    "/categorias"
];

const USUARIOS_ENDPOINTS = [
    "/api/usuarios",
    "/usuarios"
];

async function tryFetchJson(endpoints) {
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
                continue;
            }

            const contentType = response.headers.get("content-type") || "";
            if (contentType.includes("application/json")) {
                return await response.json();
            }

            const text = await response.text();
            if (!text) continue;
            try {
                return JSON.parse(text);
            } catch {
                continue;
            }
        } catch {
            // Continúa con el siguiente endpoint candidato
        }
    }
    return null;
}

function normalizeTwelveSeries(rawSeries, isFloat = false) {
    const result = Array(12).fill(0);
    if (!Array.isArray(rawSeries)) return result;

    for (let i = 0; i < 12; i++) {
        const val = rawSeries[i];
        if (val !== undefined && val !== null && !Number.isNaN(Number(val))) {
            result[i] = isFloat ? Number(val) : Math.trunc(Number(val));
        }
    }
    return result;
}

function parseOrderDate(fechaStr) {
    if (!fechaStr) return null;
    const str = String(fechaStr).trim();
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
    if (dateOnlyMatch) {
        const year = Number(dateOnlyMatch[1]);
        const month = Number(dateOnlyMatch[2]) - 1;
        const day = Number(dateOnlyMatch[3]);
        return new Date(year, month, day);
    }
    const parsed = new Date(str);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Obtiene y normaliza los indicadores, series mensuales, estado de inventario
 * y listado de productos para el dashboard administrativo.
 * @returns {Promise<{
 *   ventasTotales: number,
 *   pedidosPendientes: number,
 *   stockBajo: number,
 *   clientesRegistrados: number,
 *   productosRegistrados: number,
 *   ventasMensuales: number[],
 *   pedidosMensuales: number[],
 *   stockActivo: number,
 *   stockBajoCount: number,
 *   stockAgotado: number,
 *   inventarioDashboard: Array<{ id: number, nombre: string, categoria: string, stock: number, estado: string }>
 * }>}
 */
export async function obtenerDatosDashboardAdmin() {
    const dashData = await tryFetchJson(DASHBOARD_ENDPOINTS);

    const [pedidosRaw, productosRaw, categoriasRaw, usuariosRaw] = await Promise.all([
        tryFetchJson(PEDIDOS_ENDPOINTS),
        tryFetchJson(PRODUCTOS_ENDPOINTS),
        tryFetchJson(CATEGORIAS_ENDPOINTS),
        tryFetchJson(USUARIOS_ENDPOINTS)
    ]);

    const pedidos = Array.isArray(pedidosRaw)
        ? pedidosRaw
        : (pedidosRaw && Array.isArray(pedidosRaw.content) ? pedidosRaw.content : []);

    const productos = Array.isArray(productosRaw)
        ? productosRaw
        : (productosRaw && Array.isArray(productosRaw.content) ? productosRaw.content : []);

    const categorias = Array.isArray(categoriasRaw) ? categoriasRaw : [];
    const usuarios = Array.isArray(usuariosRaw)
        ? usuariosRaw
        : (usuariosRaw && Array.isArray(usuariosRaw.content) ? usuariosRaw.content : []);

    const categoriaMap = new Map();
    categorias.forEach((c) => {
        const cid = Number(c.idCategoria ?? c.id_categoria ?? c.id);
        const cname = c.nombreCategoria ?? c.nombre_categoria ?? c.nombre ?? "";
        if (cid) categoriaMap.set(cid, cname);
    });

    // Cálculo de conteos de inventario
    let calcStockActivo = 0;
    let calcStockBajo = 0;
    let calcStockAgotado = 0;

    const inventarioDashboard = productos.map((p) => {
        const id = Number(p.idProducto ?? p.id_producto ?? p.id ?? 0);
        const nombre = String(p.nombreProd ?? p.nombre_prod ?? p.nombre ?? "");
        const stock = Number(p.stock ?? 0);

        const catObj = p.categoria && typeof p.categoria === "object" ? p.categoria : null;
        const catId = Number(
            p.categoriaIdCategoria ??
            p.categoria_id_categoria ??
            (catObj ? (catObj.idCategoria ?? catObj.id_categoria) : 0)
        );
        const categoria =
            p.categoriaNombre ??
            (catObj ? (catObj.nombreCategoria ?? catObj.nombre_categoria) : null) ??
            categoriaMap.get(catId) ??
            "Sin categoría";

        const estado =
            p.estadoProducto ??
            p.estado_producto ??
            (stock > 0 ? "Activo" : "Agotado");

        if (stock <= 0) {
            calcStockAgotado++;
        } else if (stock < 10) {
            calcStockBajo++;
            calcStockActivo++;
        } else {
            calcStockActivo++;
        }

        return {
            id,
            nombre,
            categoria: String(categoria || "Sin categoría"),
            stock,
            estado: String(estado)
        };
    });

    // Cálculo de ventas, pedidos pendientes y series mensuales si el endpoint dedicado no las proveyó
    const ventasMensualesCalc = Array(12).fill(0);
    const pedidosMensualesCalc = Array(12).fill(0);
    let ventasTotalesCalc = 0;
    let pedidosPendientesCalc = 0;

    pedidos.forEach((ped) => {
        const total = Number(ped.total ?? 0);
        ventasTotalesCalc += total;

        const estadoTexto = String(ped.estadoPedido ?? ped.estado_pedido ?? "").toLowerCase();
        const estadoId = Number(ped.estadoPedidoIdEstadoPedido ?? ped.estado_pedido_id_estado_pedido ?? 0);
        if (estadoTexto === "pendiente" || estadoId === 1) {
            pedidosPendientesCalc++;
        }

        const fechaStr = ped.fechaPedido ?? ped.fecha_pedido;
        const parsedDate = parseOrderDate(fechaStr);
        if (parsedDate) {
            const monthIdx = parsedDate.getMonth();
            ventasMensualesCalc[monthIdx] += total;
            pedidosMensualesCalc[monthIdx] += 1;
        }
    });

    const d = dashData && typeof dashData === "object" ? dashData : {};

    const ventasTotales = Number(d.ventasTotales ?? ventasTotalesCalc ?? 0);
    const pedidosPendientes = Number(d.pedidosPendientes ?? pedidosPendientesCalc ?? 0);
    const stockBajo = Number(d.stockBajo ?? calcStockBajo ?? 0);
    const clientesRegistrados = Number(d.clientesRegistrados ?? usuarios.length ?? 0);
    const productosRegistrados = Number(d.productosRegistrados ?? productos.length ?? 0);

    const stockActivo = Number(d.stockActivo ?? calcStockActivo ?? 0);
    const stockBajoCount = Number(d.stockBajoCount ?? calcStockBajo ?? 0);
    const stockAgotado = Number(d.stockAgotado ?? calcStockAgotado ?? 0);

    const ventasMensuales = normalizeTwelveSeries(d.ventasMensuales ?? ventasMensualesCalc, true);
    const pedidosMensuales = normalizeTwelveSeries(d.pedidosMensuales ?? pedidosMensualesCalc, false);

    const inventarioFinal = Array.isArray(d.inventarioDashboard)
        ? d.inventarioDashboard.map((prod) => ({
            id: Number(prod.id ?? 0),
            nombre: prod.nombre == null ? "" : String(prod.nombre),
            categoria: prod.categoria == null ? "Sin categoría" : String(prod.categoria),
            stock: Number(prod.stock ?? 0),
            estado: prod.estado == null
                ? (Number(prod.stock ?? 0) > 0 ? "Activo" : "Agotado")
                : String(prod.estado)
        }))
        : inventarioDashboard;

    return {
        ventasTotales,
        pedidosPendientes,
        stockBajo,
        clientesRegistrados,
        productosRegistrados,
        ventasMensuales,
        pedidosMensuales,
        stockActivo,
        stockBajoCount,
        stockAgotado,
        inventarioDashboard: inventarioFinal
    };
}