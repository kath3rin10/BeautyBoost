const DEFAULT_LOGIN_ENDPOINTS = [
    "/api/usuario/login",
    "/api/usuarios/login",
    "/api/auth/login",
    "/LoginServlet"
];

const DEFAULT_REGISTER_ENDPOINTS = [
    "/api/usuario/registro",
    "/api/usuarios/registro",
    "/api/auth/registro",
    "/RegistroServlet"
];

function normalizarRedirectLogin(url) {
    if (!url || typeof url !== "string") return "/login.html";
    if (url === "/login" || url.startsWith("/login?")) {
        return url.replace(/^\/login/, "/login.html");
    }
    return url;
}

export async function loginUsuario(credentials) {
    const correo = credentials.correo ?? credentials.txtCorreo ?? "";
    const clave = credentials.clave ?? credentials.txtPassword ?? "";

    const jsonPayload = JSON.stringify({
        correo,
        clave,
        txtCorreo: correo,
        txtPassword: clave
    });

    const formParams = new URLSearchParams();
    formParams.append("txtCorreo", correo);
    formParams.append("txtPassword", clave);

    let lastError = null;

    for (const endpoint of DEFAULT_LOGIN_ENDPOINTS) {
        try {
            const esApiJson = endpoint.startsWith("/api/");
            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": esApiJson
                        ? "application/json;charset=UTF-8"
                        : "application/x-www-form-urlencoded;charset=UTF-8",
                    "Accept": "application/json, text/plain, */*"
                },
                credentials: "include",
                body: esApiJson ? jsonPayload : formParams.toString()
            });

            if (response.status === 404 || response.status === 405) {
                continue;
            }

            const contentType = response.headers.get("content-type") || "";
            let parsedBody = null;

            if (contentType.includes("application/json")) {
                parsedBody = await response.json();
            } else {
                const text = await response.text();
                try {
                    parsedBody = JSON.parse(text);
                } catch {
                    parsedBody = text;
                }
            }

            let redirectUrl =
                (parsedBody && typeof parsedBody === "object" && (parsedBody.redirectUrl || parsedBody.redirect || parsedBody.url)) ||
                (response.redirected ? response.url : null);

            if (redirectUrl === "/productos") {
                redirectUrl = "/Usuario/Perfil_usuario.html";
            } else if (redirectUrl === "/admin/dashboard") {
                redirectUrl = "/Administrador/Admin_dashboard.html";
            }

            const message =
                (parsedBody && typeof parsedBody === "object" && (parsedBody.message || parsedBody.error || parsedBody.success)) ||
                (typeof parsedBody === "string" ? parsedBody : "");

            const isErrorStatus =
                parsedBody && typeof parsedBody === "object" &&
                (parsedBody.status === "error" || parsedBody.success === false || parsedBody.ok === false);

            return {
                ok: response.ok && !isErrorStatus,
                status: response.status,
                data: parsedBody,
                redirectUrl,
                message
            };
        } catch (err) {
            lastError = err;
        }
    }

    throw lastError || new Error("No se pudo conectar con el servicio de inicio de sesión.");
}

export async function registrarUsuario(payload) {
    const tipoDocRaw = payload.tipoDocumentoId ?? payload.cboTipoDoc ?? 1;
    const tipoDocumentoId = Number.isNaN(Number(tipoDocRaw)) ? 1 : Number(tipoDocRaw);

    const jsonBody = JSON.stringify({
        nombre: payload.nombre ?? payload.txtNombre ?? "",
        apellido: payload.apellido ?? payload.txtApellido ?? "",
        tipoDocumentoId,
        numeroIdentificacion: payload.numeroIdentificacion ?? payload.txtIdentificacion ?? "",
        telefono: payload.telefono ?? payload.txtTelefono ?? "",
        fechaNacimiento: payload.fechaNacimiento ?? payload.txtFechaNacimiento ?? "",
        correo: payload.correo ?? payload.txtCorreo ?? "",
        clave: payload.clave ?? payload.txtClave ?? "",
        autorizacionDatos: payload.autorizacionDatos ?? payload.chkAutorizacion ?? "NO"
    });

    let lastError = null;

    for (const endpoint of DEFAULT_REGISTER_ENDPOINTS) {
        try {
            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json;charset=UTF-8",
                    "Accept": "application/json, text/plain, */*"
                },
                credentials: "include",
                body: jsonBody
            });

            if (response.status === 404 || response.status === 405) {
                continue;
            }

            const contentType = response.headers.get("content-type") || "";
            let parsedBody = null;

            if (contentType.includes("application/json")) {
                parsedBody = await response.json();
            } else {
                const text = await response.text();
                try {
                    parsedBody = JSON.parse(text);
                } catch {
                    parsedBody = text;
                }
            }

            const isErrorStatus =
                parsedBody && typeof parsedBody === "object" &&
                (parsedBody.status === "error" || parsedBody.success === false || parsedBody.ok === false);

            const ok = response.ok && !isErrorStatus;

            const rawRedirect =
                (parsedBody && typeof parsedBody === "object" && (parsedBody.redirectUrl || parsedBody.redirect || parsedBody.url)) ||
                "/login.html";

            const rawMessage =
                (parsedBody && typeof parsedBody === "object" && (parsedBody.message || parsedBody.error || parsedBody.success)) ||
                (typeof parsedBody === "string" ? parsedBody : "");

            return {
                ok,
                status: response.status,
                data: parsedBody,
                redirectUrl: normalizarRedirectLogin(rawRedirect),
                message: ok ? (rawMessage || "¡Cuenta creada con éxito! Ya puedes iniciar sesión.") : "",
                error: ok ? "" : (rawMessage || "No se pudo crear la cuenta.")
            };
        } catch (err) {
            lastError = err;
        }
    }

    throw lastError || new Error("No se pudo conectar con el servicio de registro.");
}
