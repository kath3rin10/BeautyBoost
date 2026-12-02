import { obtenerDatosDashboardAdmin } from "../../api/pedidosApi.js";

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

function formatearVentasTotales(valor) {
    const numero = Number(valor || 0);
    const redondeado = Math.round(numero);
    const conMiles = redondeado.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    });
    return `$${conMiles.replace(/,/g, ".")}`;
}

function renderInventarioTabla(lista) {
    const tbody = document.getElementById("inventarioDashboardBody");
    if (!tbody) return;

    if (!Array.isArray(lista) || lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-admin-state">No hay productos para mostrar.</td></tr>';
        return;
    }

    tbody.innerHTML = lista.map((prod) => {
        const id = Number(prod.id ?? 0);
        const stock = Number(prod.stock ?? 0);
        const nombre = prod.nombre == null ? "" : String(prod.nombre);
        const categoria = prod.categoria == null ? "Sin categoría" : String(prod.categoria);
        const estado = prod.estado == null ? (stock > 0 ? "Activo" : "Agotado") : String(prod.estado);
        const stockClass = stock <= 0 ? "inventory-danger" : (stock < 10 ? "inventory-warning" : "inventory-ok");
        const statusClass = stock <= 0 ? "inactive" : "active";

        return `<tr><td>#${id}</td><td class="inventory-product-name">${nombre}</td><td>${categoria}</td><td><span class="inventory-stock ${stockClass}">${stock}</span></td><td><span class="status-badge ${statusClass}">${estado}</span></td></tr>`;
    }).join("");
}

function hidratarTopbarAdmin(admin) {
    const userNameEl = document.getElementById("adminUserNameText");
    if (userNameEl && admin) {
        userNameEl.textContent = admin.nombre || admin.correo || "Administrador";
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    const admin = obtenerAdminSesion();
    if (!esAdministradorValido(admin)) {
        window.location.href = "/login.html";
        return;
    }

    hidratarTopbarAdmin(admin);

    try {
        const data = await obtenerDatosDashboardAdmin();

        const kpiVentas = document.getElementById("kpiVentasTotales");
        const kpiPedidos = document.getElementById("kpiPedidosPendientes");
        const kpiProductos = document.getElementById("kpiProductosRegistrados");
        const kpiClientes = document.getElementById("kpiClientesRegistrados");

        if (kpiVentas) kpiVentas.textContent = formatearVentasTotales(data.ventasTotales);
        if (kpiPedidos) kpiPedidos.textContent = String(data.pedidosPendientes);
        if (kpiProductos) kpiProductos.textContent = String(data.productosRegistrados);
        if (kpiClientes) kpiClientes.textContent = String(data.clientesRegistrados);

        window.BB_ADMIN = {
            sales: data.ventasMensuales,
            orders: data.pedidosMensuales,
            inventory: [data.stockActivo, data.stockBajoCount, data.stockAgotado]
        };

        renderInventarioTabla(data.inventarioDashboard);

        window.dispatchEvent(new CustomEvent("bb:admin-dashboard-ready", { detail: window.BB_ADMIN }));
        if (typeof window.initAdminDashboardCharts === "function") {
            window.initAdminDashboardCharts(window.BB_ADMIN);
        }
    } catch (error) {
        console.error("Error cargando datos del dashboard administrativo:", error);
    }
});