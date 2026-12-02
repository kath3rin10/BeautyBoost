function getContextPath() {
    if (typeof window.contextPath === "string") return window.contextPath;
    return document.body?.getAttribute("data-context-path") || "";
}

const ctx = getContextPath();
window.contextPath = ctx;

function obtenerCorreoSesion() {
    const attrEmail = (document.body?.getAttribute("data-user-email") || "").trim();
    if (attrEmail) return attrEmail;

    const keys = ["usuarioLogueado", "usuario", "user", "usuarioSesion", "correoUsuario"];
    for (const key of keys) {
        for (const storage of [sessionStorage, localStorage]) {
            try {
                const raw = storage.getItem(key);
                if (!raw) continue;
                const trimmed = raw.trim();
                if (!trimmed) continue;

                if (trimmed.startsWith("{")) {
                    const obj = JSON.parse(trimmed);
                    const correo = obj?.correo ?? obj?.email ?? obj?.usuario?.correo ?? "";
                    if (correo && String(correo).trim() !== "") {
                        return String(correo).trim();
                    }
                } else {
                    return trimmed;
                }
            } catch {
                // Continúa buscando en las siguientes fuentes
            }
        }
    }
    return "";
}

async function obtenerResultadoWompi() {
    const params = new URLSearchParams(window.location.search);
    let estado = params.get("estado") || "";
    let mensaje = params.get("mensaje") || "";

    if (!estado || !mensaje) {
        for (const storage of [sessionStorage, localStorage]) {
            try {
                const raw = storage.getItem("wompiResultado");
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (!estado && parsed?.estado) estado = String(parsed.estado);
                    if (!mensaje && parsed?.mensaje) mensaje = String(parsed.mensaje);
                }
            } catch {
                // Ignora errores de parseo
            }
        }
    }

    if (!estado || !mensaje) {
        try {
            const resp = await fetch(`${ctx}/api/wompi/resultado`, {
                method: "GET",
                credentials: "include",
                headers: { "Accept": "application/json" }
            });
            if (resp.ok) {
                const ct = resp.headers.get("content-type") || "";
                if (ct.includes("application/json")) {
                    const data = await resp.json();
                    if (!estado && data?.estado) estado = String(data.estado);
                    if (!mensaje && data?.mensaje) mensaje = String(data.mensaje);
                }
            }
        } catch {
            // Mantiene los valores disponibles
        }
    }

    if (!estado) {
        const txStatus = (params.get("status") || params.get("state") || "").toUpperCase();
        if (txStatus === "APPROVED" || txStatus === "PAGADO") {
            estado = "Pagado";
        } else if (txStatus === "DECLINED" || txStatus === "VOIDED" || txStatus === "ERROR" || txStatus === "RECHAZADO") {
            estado = "Rechazado";
        }
    }

    if (!mensaje) {
        if (estado === "Pagado") {
            mensaje = "Tu pago fue aprobado correctamente.";
        } else if (estado === "Rechazado") {
            mensaje = "El pago no pudo completarse o fue rechazado.";
        } else {
            mensaje = "Estamos verificando el estado de tu transacción.";
        }
    }

    return { estado, mensaje };
}

export function limpiarCarritoPagado(correo) {
    const cleanEmail = String(correo || "").trim();
    if (cleanEmail) {
        localStorage.removeItem(`beautyBoostCart_${cleanEmail}`);
    }
    localStorage.removeItem("beautyBoostCart_invitado");
    sessionStorage.removeItem("wompiResultado");
    localStorage.removeItem("wompiResultado");
}

document.addEventListener("DOMContentLoaded", async () => {
    const { estado, mensaje } = await obtenerResultadoWompi();
    const pagado = estado === "Pagado";
    const icono = pagado ? "✓" : ("Rechazado".equals ? ("Rechazado" === estado ? "✕" : "…") : ("Rechazado" === estado ? "✕" : "…"));

    const iconEl = document.getElementById("wompiStatusIcon");
    const titleEl = document.getElementById("wompiStatusTitle");
    const descEl = document.getElementById("wompiStatusDesc");

    if (iconEl) iconEl.textContent = icono;
    if (titleEl) titleEl.textContent = pagado ? "¡Gracias por tu compra!" : "Estado de tu pago";
    if (descEl) descEl.textContent = mensaje;

    if (pagado) {
        const correo = obtenerCorreoSesion();
        document.body.setAttribute("data-user-email", correo);
        limpiarCarritoPagado(correo);
    }
});