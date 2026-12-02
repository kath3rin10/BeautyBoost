import { obtenerPedidosAdmin, actualizarEstadoPedidoAdmin } from "../../api/pedidosApi.js";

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

function formatearTotalCOP(totalVal) {
    const num = Number(totalVal || 0);
    const conComas = num.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    });
    return conComas.replace(/,/g, ".");
}

function hidratarTopbarAdmin(admin) {
    const userNameEl = document.getElementById("adminUserNameText");
    if (userNameEl && admin) {
        userNameEl.textContent = admin.nombre || admin.correo || "Administrador";
    }
}

function mostrarMensajeExitoSiExiste() {
    const mensajeExito = sessionStorage.getItem("mensajeExito");
    if (mensajeExito !== null) {
        sessionStorage.removeItem("mensajeExito");
    }
    const alertEl = document.getElementById("mensajeExitoAlert");
    if (alertEl && mensajeExito && mensajeExito.trim() !== "") {
        alertEl.textContent = mensajeExito;
        alertEl.style.display = "block";
    }
}

async function actualizarEstadoPedido(select) {
    const form = select.closest("form");
    if (!form) return;

    const previo = select.dataset.previous || select.value;
    select.dataset.previous = select.value;
    select.disabled = true;

    const saving = form.querySelector(".order-status-saving");
    if (saving) saving.textContent = "Guardando…";

    const formData = new FormData(form);
    const payload = {
        action: formData.get("action") || "actualizarEstado",
        idPedido: formData.get("idPedido") || form.dataset.pedidoId,
        nuevoEstadoId: formData.get("nuevoEstadoId") || select.value,
        ajax: "true"
    };

    try {
        const d = await actualizarEstadoPedidoAdmin(payload);
        if (!d.ok || d.status !== "success") {
            throw new Error(d.message || "No fue posible actualizar el estado.");
        }

        const badge = document.querySelector(`.order-status-badge[data-pedido-id="${form.dataset.pedidoId}"]`);
        if (badge) badge.textContent = d.estado;

        if (saving) {
            saving.textContent = "✓ Actualizado";
            setTimeout(() => {
                saving.textContent = "";
            }, 1800);
        }
    } catch (e) {
        select.value = previo;
        if (saving) {
            saving.textContent = "No se pudo guardar";
            setTimeout(() => {
                saving.textContent = "";
            }, 2200);
        }
        alert(e.message || "No fue posible actualizar el estado.");
    } finally {
        select.disabled = false;
    }
}

window.actualizarEstadoPedido = actualizarEstadoPedido;

function renderPedidosTabla(listaPedidos) {
    const tbody = document.getElementById("listaPedidosBody");
    if (!tbody) return;

    if (!Array.isArray(listaPedidos) || listaPedidos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="bb-inline-6c9cd9926d">No hay pedidos registrados en el sistema.</td></tr>';
        return;
    }

    tbody.innerHTML = listaPedidos.map((ped) => {
        const idPedido = ped.idPedido;
        const totalFormateado = formatearTotalCOP(ped.total);
        const estadoId = ped.idEstado != null ? Number(ped.idEstado) : 1;
        const empresaEnvio = ped.empresaEnvio != null && String(ped.empresaEnvio).trim() !== ""
            ? ped.empresaEnvio
            : "Sin asignar";
        const codigoSeguimiento = ped.codigoSeguimiento != null && String(ped.codigoSeguimiento).trim() !== ""
            ? ped.codigoSeguimiento
            : "N/A";

        return `
            <tr>
                <td><strong>#${idPedido}</strong></td>
                <td>${ped.fecha ?? ""}</td>
                <td>${ped.cliente ?? ""}</td>
                <td>$ ${totalFormateado}</td>
                <td>${empresaEnvio}</td>
                <td>${codigoSeguimiento}</td>
                <td><span class="bb-inline-90038280ae order-status-badge" data-pedido-id="${idPedido}">${ped.estado ?? ""}</span></td>
                <td>
                    <form action="/AdminPedidoServlet" method="POST" class="bb-inline-3a8ee43064 order-status-form" data-pedido-id="${idPedido}">
                        <input type="hidden" name="action" value="actualizarEstado">
                        <input type="hidden" name="idPedido" value="${idPedido}">
                        <select name="nuevoEstadoId" class="form-control order-status-select" onchange="actualizarEstadoPedido(this)" required>
                            <option value="1" ${estadoId === 1 ? "selected" : ""}>Pendiente</option>
                            <option value="2" ${estadoId === 2 ? "selected" : ""}>En camino</option>
                            <option value="3" ${estadoId === 3 ? "selected" : ""}>Entregado</option>
                        </select>
                        <span class="order-status-saving" aria-live="polite"></span>
                    </form>
                </td>
            </tr>
        `;
    }).join("");

    tbody.querySelectorAll("select.order-status-select").forEach((sel) => {
        sel.dataset.previous = sel.value;
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    const admin = obtenerAdminSesion();
    if (!esAdministradorValido(admin)) {
        window.location.href = "/login.html";
        return;
    }

    hidratarTopbarAdmin(admin);
    mostrarMensajeExitoSiExiste();

    try {
        const pedidos = await obtenerPedidosAdmin();
        renderPedidosTabla(pedidos);
    } catch (error) {
        console.error("Error cargando pedidos administrativos:", error);
    }
});