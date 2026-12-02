import { loginUsuario } from "../api/authApi.js";

function togglePasswordVisibility() {
    const inputPassword = document.getElementById("txtPassword");
    const iconBtn = document.getElementById("togglePasswordBtn");
    const icon = document.getElementById("passwordEyeIcon");
    if (!inputPassword || !iconBtn || !icon) return;

    const visible = inputPassword.type === "password";

    inputPassword.type = visible ? "text" : "password";
    iconBtn.title = visible ? "Ocultar contraseña" : "Mostrar contraseña";
    iconBtn.setAttribute("aria-label", visible ? "Ocultar contraseña" : "Mostrar contraseña");
    icon.innerHTML = visible
        ? '<path d="M2.2 12s3.5-6 9.8-6 9.8 6 9.8 6-3.5 6-9.8 6-9.8-6-9.8-6Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.7" fill="currentColor"/>'
        : '<path d="M3 3l18 18" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.2 12s3.5-6 9.8-6c2 0 3.7.6 5.1 1.5M21.8 12s-1.5 2.6-4.5 4.2c-1.5.8-3.2 1.2-5.3 1.2-6.3 0-9.8-6-9.8-6s1.4-2.4 4.2-4" fill="none" stroke="currentColor" stroke-width="1.8"/>';
}

function renderFeedbackMessages({ successMsg, errorMsg } = {}) {
    const successBox = document.getElementById("serverFeedbackSuccess");
    const successText = document.getElementById("serverFeedbackSuccessText");
    const errorBox = document.getElementById("serverFeedbackError");
    const errorText = document.getElementById("serverFeedbackErrorText");

    if (successBox) successBox.style.display = "none";
    if (errorBox) errorBox.style.display = "none";

    const hasSuccess = typeof successMsg === "string" && successMsg.trim() !== "";
    const errorHasExito = typeof errorMsg === "string" && errorMsg.toLowerCase().includes("éxito");

    if (hasSuccess || errorHasExito) {
        const mensajeVerde = hasSuccess ? successMsg : errorMsg;
        if (successText && successBox) {
            successText.textContent = mensajeVerde;
            successBox.style.display = "block";
        }
    } else if (typeof errorMsg === "string" && errorMsg.trim() !== "") {
        if (errorText && errorBox) {
            errorText.textContent = errorMsg;
            errorBox.style.display = "block";
        }
    }
}

function consumeInitialFeedback() {
    let successMsg = sessionStorage.getItem("success") || null;
    if (!successMsg) {
        successMsg = sessionStorage.getItem("registroExitoso");
        if (successMsg !== null) {
            sessionStorage.removeItem("registroExitoso");
        }
    } else {
        sessionStorage.removeItem("success");
    }

    const errorMsg = sessionStorage.getItem("error");
    if (errorMsg !== null) {
        sessionStorage.removeItem("error");
    }

    const urlParams = new URLSearchParams(window.location.search);
    const querySuccess = urlParams.get("success");
    const queryError = urlParams.get("error");

    renderFeedbackMessages({
        successMsg: querySuccess || successMsg,
        errorMsg: queryError || errorMsg
    });
}

function resolvePostLoginRedirect(result) {
    if (result.redirectUrl) {
        window.location.href = result.redirectUrl;
        return;
    }

    const payload = result.data && typeof result.data === "object" ? result.data : {};
    const rol = String(payload.rol || payload.role || payload.nombreRol || "").toLowerCase();
    const idRol = payload.rolesIdRol ?? payload.idRol ?? payload.roleId;

    if (rol.includes("admin") || Number(idRol) === 1) {
        window.location.href = "/Administrador/Admin_dashboard.html";
        return;
    }

    window.location.href = "/Usuario/Perfil_usuario.html";
}

document.addEventListener("DOMContentLoaded", () => {
    consumeInitialFeedback();

    const toggleBtn = document.getElementById("togglePasswordBtn");
    if (toggleBtn) {
        toggleBtn.addEventListener("click", togglePasswordVisibility);
    }

    const loginForm = document.getElementById("loginForm");
    if (!loginForm) return;

    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        let isValid = true;

        const inputCorreo = document.getElementById("txtCorreo");
        const errorCorreo = document.getElementById("errorCorreo");

        const inputPassword = document.getElementById("txtPassword");
        const errorPassword = document.getElementById("errorPassword");

        // Limpiar estados previos
        errorCorreo.style.display = "none";
        errorCorreo.textContent = "";
        inputCorreo.classList.remove("error-input");

        errorPassword.style.display = "none";
        errorPassword.textContent = "";
        inputPassword.classList.remove("error-input");

        // Validación de correo
        const valorCorreo = inputCorreo.value.trim();
        if (valorCorreo === "") {
            errorCorreo.textContent = "⚠ Completa este campo";
            errorCorreo.style.display = "block";
            inputCorreo.classList.add("error-input");
            isValid = false;
        } else if (!valorCorreo.includes("@")) {
            errorCorreo.textContent = '⚠ Incluye un signo "@" en la dirección de correo electrónico';
            errorCorreo.style.display = "block";
            inputCorreo.classList.add("error-input");
            isValid = false;
        }

        // Validación de contraseña
        if (inputPassword.value.trim() === "") {
            errorPassword.textContent = "⚠ Completa este campo";
            errorPassword.style.display = "block";
            inputPassword.classList.add("error-input");
            isValid = false;
        }

        if (!isValid) {
            return;
        }

        try {
            const result = await loginUsuario({
                txtCorreo: valorCorreo,
                txtPassword: inputPassword.value
            });

            if (result.ok) {
                if (result.data && typeof result.data === "object") {
                    sessionStorage.setItem("usuarioSesion", JSON.stringify(result.data));
                }
                resolvePostLoginRedirect(result);
            } else {
                renderFeedbackMessages({
                    errorMsg: result.message || "Credenciales inválidas"
                });
            }
        } catch (err) {
            renderFeedbackMessages({
                errorMsg: err.message || "Error al intentar iniciar sesión"
            });
        }
    });
});