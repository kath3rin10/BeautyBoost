import { registrarUsuario } from "../api/authApi.js";

function getTodayDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function togglePasswordVisibility() {
    const inputClave = document.getElementById("txtClave");
    const iconBtn = document.getElementById("togglePasswordBtn");
    const icon = document.getElementById("passwordEyeIcon");
    if (!inputClave || !iconBtn || !icon) return;

    const visible = inputClave.type === "password";

    inputClave.type = visible ? "text" : "password";
    iconBtn.title = visible ? "Ocultar contraseña" : "Mostrar contraseña";
    iconBtn.setAttribute("aria-label", visible ? "Ocultar contraseña" : "Mostrar contraseña");
    // Cuando la contraseña está visible se muestra un ojo normal;
    // no usamos el emoji del muñeco que se tapa los ojos.
    icon.innerHTML = visible
        ? '<path d="M2.2 12s3.5-6 9.8-6 9.8 6 9.8 6-3.5 6-9.8 6-9.8-6-9.8-6Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.7" fill="currentColor"/>'
        : '<path d="M3 3l18 18" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.2 12s3.5-6 9.8-6c2 0 3.7.6 5.1 1.5M21.8 12s-1.5 2.6-4.5 4.2c-1.5.8-3.2 1.2-5.3 1.2-6.3 0-9.8-6-9.8-6s1.4-2.4 4.2-4" fill="none" stroke="currentColor" stroke-width="1.8"/>';
}

function openPrivacyModal(event) {
    if (event) event.preventDefault(); // Evita que el checkbox cambie de estado al hacer clic en el texto
    const modal = document.getElementById("privacyModal");
    if (modal) modal.style.display = "flex";
}

function closePrivacyModal() {
    const modal = document.getElementById("privacyModal");
    if (modal) modal.style.display = "none";
}

function mostrarErrorGeneral(msg) {
    const errorAlert = document.getElementById("registroErrorAlert");
    const errorText = document.getElementById("registroErrorText");
    if (!errorAlert || !errorText) return;

    if (msg && msg.trim() !== "") {
        errorText.textContent = msg;
        errorAlert.style.display = "block";
    } else {
        errorText.textContent = "";
        errorAlert.style.display = "none";
    }
}

function validateField(inputId, errorId, isEmail = false) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (!input || !error) return true;

    error.style.display = "none";
    error.textContent = "";
    input.classList.remove("error-input");

    const val = input.value.trim();
    if (val === "") {
        error.textContent = "⚠ Completa este campo";
        error.style.display = "block";
        input.classList.add("error-input");
        return false;
    } else if (isEmail && !val.includes("@")) {
        error.textContent = '⚠ Incluye un signo "@" en la dirección de correo electrónico';
        error.style.display = "block";
        input.classList.add("error-input");
        return false;
    }
    return true;
}

function bindInputSanitizers() {
    const txtNombre = document.getElementById("txtNombre");
    if (txtNombre) {
        txtNombre.addEventListener("input", () => {
            txtNombre.value = txtNombre.value.replace(/[^A-Za-zÁÉÍÓÚáéíóúñÑ\s]/g, "");
        });
    }

    const txtApellido = document.getElementById("txtApellido");
    if (txtApellido) {
        txtApellido.addEventListener("input", () => {
            txtApellido.value = txtApellido.value.replace(/[^A-Za-zÁÉÍÓÚáéíóúñÑ\s]/g, "");
        });
    }

    const txtIdentificacion = document.getElementById("txtIdentificacion");
    if (txtIdentificacion) {
        txtIdentificacion.addEventListener("input", () => {
            txtIdentificacion.value = txtIdentificacion.value.replace(/[^0-9]/g, "").slice(0, 10);
        });
    }

    const txtTelefono = document.getElementById("txtTelefono");
    if (txtTelefono) {
        txtTelefono.addEventListener("input", () => {
            txtTelefono.value = txtTelefono.value.replace(/[^0-9]/g, "").slice(0, 10);
        });
    }

    const txtFechaNacimiento = document.getElementById("txtFechaNacimiento");
    if (txtFechaNacimiento && !txtFechaNacimiento.getAttribute("max")) {
        txtFechaNacimiento.setAttribute("max", getTodayDateString());
    }
}

document.addEventListener("DOMContentLoaded", () => {
    bindInputSanitizers();

    const toggleBtn = document.getElementById("togglePasswordBtn");
    if (toggleBtn) toggleBtn.addEventListener("click", togglePasswordVisibility);

    const openPrivacyLink = document.getElementById("openPrivacyModalLink");
    if (openPrivacyLink) openPrivacyLink.addEventListener("click", openPrivacyModal);

    const closePrivacyBtn = document.getElementById("closePrivacyModalBtn");
    if (closePrivacyBtn) closePrivacyBtn.addEventListener("click", closePrivacyModal);

    const form = document.getElementById("registroForm");
    if (!form) return;

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        mostrarErrorGeneral("");

        let isValid = true;

        if (!validateField("txtNombre", "errorNombre")) isValid = false;
        if (!validateField("txtApellido", "errorApellido")) isValid = false;
        if (!validateField("cboTipoDoc", "errorTipoDoc")) isValid = false;

        if (!validateField("txtIdentificacion", "errorIdentificacion")) isValid = false;
        const documento = document.getElementById("txtIdentificacion");
        const errorDocumento = document.getElementById("errorIdentificacion");

        if (documento && documento.value.trim().length > 0) {
            if (documento.value.trim().length !== 10) {
                errorDocumento.textContent = "⚠ Le falta un dígito al número de documento (debe tener exactamente 10 dígitos)";
                errorDocumento.style.display = "block";
                documento.classList.add("error-input");
                isValid = false;
            }
        }

        if (!validateField("txtTelefono", "errorTelefono")) isValid = false;
        const telefono = document.getElementById("txtTelefono");
        const errorTelefono = document.getElementById("errorTelefono");

        if (telefono && telefono.value.trim().length > 0) {
            if (telefono.value.trim().length !== 10) {
                errorTelefono.textContent = "⚠ Le falta un dígito al número de celular (debe tener exactamente 10 dígitos)";
                errorTelefono.style.display = "block";
                telefono.classList.add("error-input");
                isValid = false;
            }
        }

        // Validación estricta de Fecha de Nacimiento (Mayor de 18 años / No fecha actual o futura)
        const inputFecha = document.getElementById("txtFechaNacimiento");
        const errorFecha = document.getElementById("errorFechaNacimiento");
        errorFecha.style.display = "none";
        errorFecha.textContent = "";
        inputFecha.classList.remove("error-input");

        if (inputFecha.value.trim() === "") {
            errorFecha.textContent = "⚠ Completa este campo";
            errorFecha.style.display = "block";
            inputFecha.classList.add("error-input");
            isValid = false;
        } else {
            const fechaNac = new Date(inputFecha.value);
            const hoy = new Date();

            let edad = hoy.getFullYear() - fechaNac.getFullYear();
            const m = hoy.getMonth() - fechaNac.getMonth();
            if (m < 0 || (m === 0 && hoy.getDate() < fechaNac.getDate())) {
                edad--;
            }

            if (edad < 18) {
                errorFecha.textContent = "⚠ Debes ser mayor de 18 años para realizar pagos en línea";
                errorFecha.style.display = "block";
                inputFecha.classList.add("error-input");
                isValid = false;
            }
        }

        if (!validateField("txtCorreo", "errorCorreo", true)) isValid = false;

        // La contraseña debe tener mínimo 8 caracteres.
        const inputClave = document.getElementById("txtClave");
        const errorClave = document.getElementById("errorClave");
        errorClave.style.display = "none";
        errorClave.textContent = "";
        inputClave.classList.remove("error-input");
        const clave = inputClave.value.trim();
        if (clave === "") {
            errorClave.textContent = "⚠ Completa este campo";
            errorClave.style.display = "block";
            inputClave.classList.add("error-input");
            isValid = false;
        } else if (clave.length < 8) {
            errorClave.textContent = "⚠ La contraseña debe tener mínimo 8 caracteres";
            errorClave.style.display = "block";
            inputClave.classList.add("error-input");
            isValid = false;
        }

        if (!isValid) {
            return;
        }

        // Evita doble clic y dobles POST que puedan crear la cuenta y luego
        // mostrar erróneamente "correo ya registrado" en la segunda petición.
        const btn = document.getElementById("btnCrearCuenta");
        const textoOriginalBtn = btn ? btn.textContent : "CREAR CUENTA";
        if (btn) {
            btn.disabled = true;
            btn.textContent = "CREANDO CUENTA...";
        }

        const chkAutorizacion = document.getElementById("chkAutorizacion");
        const payload = {
            txtNombre: document.getElementById("txtNombre").value.trim(),
            txtApellido: document.getElementById("txtApellido").value.trim(),
            cboTipoDoc: document.getElementById("cboTipoDoc").value,
            txtIdentificacion: documento.value.trim(),
            txtTelefono: telefono.value.trim(),
            txtFechaNacimiento: inputFecha.value.trim(),
            txtCorreo: document.getElementById("txtCorreo").value.trim(),
            txtClave: inputClave.value,
            chkAutorizacion: chkAutorizacion && chkAutorizacion.checked ? "SI" : "NO"
        };

        try {
            const result = await registrarUsuario(payload);
            if (result.ok) {
                sessionStorage.setItem(
                    "registroExitoso",
                    result.message || "¡Cuenta creada con éxito! Ya puedes iniciar sesión."
                );
                window.location.href = result.redirectUrl || "/login.html";
            } else {
                mostrarErrorGeneral(result.error || "No se pudo crear la cuenta.");
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = textoOriginalBtn;
                }
            }
        } catch (err) {
            mostrarErrorGeneral(err.message || "Error al crear la cuenta.");
            if (btn) {
                btn.disabled = false;
                btn.textContent = textoOriginalBtn;
            }
        }
    });
});