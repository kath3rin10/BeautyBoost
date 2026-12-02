import { recuperarPassword } from "../api/authApi.js";

function mostrarExito(mensaje) {
    const successState = document.getElementById("recoverSuccessState");
    const formState = document.getElementById("recoverFormState");
    const successAlert = document.getElementById("recoverSuccessAlert");

    if (successAlert) {
        successAlert.textContent = mensaje;
    }
    if (formState) {
        formState.style.display = "none";
    }
    if (successState) {
        successState.style.display = "block";
    }
}

function mostrarError(errorMsg) {
    const errorAlert = document.getElementById("recoverErrorAlert");
    const errorText = document.getElementById("recoverErrorText");

    if (!errorAlert || !errorText) return;

    if (errorMsg && errorMsg.trim() !== "") {
        errorText.textContent = errorMsg;
        errorAlert.style.display = "block";
    } else {
        errorText.textContent = "";
        errorAlert.style.display = "none";
    }
}

function restablecerFormulario() {
    const successState = document.getElementById("recoverSuccessState");
    const formState = document.getElementById("recoverFormState");
    const form = document.getElementById("recuperarPasswordForm");
    const inputCorreo = document.getElementById("txtCorreo");

    mostrarError("");
    if (form) form.reset();
    if (successState) successState.style.display = "none";
    if (formState) formState.style.display = "block";
    if (inputCorreo) inputCorreo.focus();
}

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("recuperarPasswordForm");
    const retryLink = document.getElementById("recoverRetryLink");
    const submitBtn = document.getElementById("btnEnviarRecuperacion");

    if (retryLink) {
        retryLink.addEventListener("click", (event) => {
            event.preventDefault();
            restablecerFormulario();
        });
    }

    if (!form) return;

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        mostrarError("");

        const inputCorreo = document.getElementById("txtCorreo");
        const correo = inputCorreo ? inputCorreo.value.trim() : "";

        if (!correo) {
            mostrarError("Por favor ingresa tu correo electrónico.");
            return;
        }

        if (submitBtn) submitBtn.disabled = true;

        try {
            const result = await recuperarPassword(correo);
            if (result.ok) {
                mostrarExito(
                    result.mensaje ||
                    "Se ha enviado una nueva contraseña temporal a tu correo electrónico."
                );
            } else {
                mostrarError(result.error);
            }
        } catch (err) {
            mostrarError(err.message || "Error al enviar las instrucciones de recuperación.");
        } finally {
            if (submitBtn) submitBtn.disabled = false;
        }
    });
});