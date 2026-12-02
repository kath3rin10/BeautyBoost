import {
    obtenerCatalogoAdmin,
    ejecutarAccionProductoAdmin,
    ejecutarAccionCategoriaAdmin
} from "../../api/productosApi.js";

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

function hidratarTopbarAdmin(admin) {
    const userNameEl = document.getElementById("adminUserNameText");
    if (userNameEl && admin) {
        userNameEl.textContent = admin.nombre || admin.correo || "Administrador";
    }
}

function esc(value) {
    if (value == null) return "";
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getContextPath() {
    return document.body.getAttribute("data-context-path") || "";
}

function getCloudinaryBase() {
    return document.body.getAttribute("data-cloudinary-base") || "https://res.cloudinary.com/dxxi1h8i8/image/upload/v1756847815/";
}

function imageUrl(context, value) {
    const raw = value == null ? "" : String(value).trim();
    if (!raw) return `${context}/Vista/img/default.jpg`;
    if (/^https?:\/\//i.test(raw)) return raw;
    const clean = raw.replace(/^\/+/, "").replace(/^(?:Vista\/img\/|img\/)/i, "");
    return `${getCloudinaryBase()}${clean}`;
}

function imagePath(value) {
    const ctx = getContextPath();
    const raw = (value || "").trim();
    if (!raw) return `${ctx}/Vista/img/default.jpg`;
    if (/^https?:\/\//i.test(raw)) return raw;
    const clean = raw.replace(/^\/+/, "").replace(/^(?:Vista\/img\/|img\/)/i, "");
    return `${getCloudinaryBase()}${clean}`;
}

function formatearPrecioAdmin(precio) {
    const num = Number(precio || 0);
    const conComas = num.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    });
    return `$${conComas.replace(/,/g, ".")}`;
}

function mostrarMensajesFlash() {
    const mensajeExito = sessionStorage.getItem("mensajeExito");
    const mensajeError = sessionStorage.getItem("mensajeError");
    sessionStorage.removeItem("mensajeExito");
    sessionStorage.removeItem("mensajeError");

    const exitoBox = document.getElementById("adminMensajeExito");
    const exitoText = document.getElementById("adminMensajeExitoText");
    if (exitoBox && exitoText) {
        if (mensajeExito && mensajeExito.trim() !== "") {
            exitoText.textContent = mensajeExito;
            exitoBox.style.display = "";
        } else {
            exitoBox.style.display = "none";
        }
    }

    const errorBox = document.getElementById("adminMensajeError");
    const errorText = document.getElementById("adminMensajeErrorText");
    if (errorBox && errorText) {
        if (mensajeError && mensajeError.trim() !== "") {
            errorText.textContent = mensajeError;
            errorBox.style.display = "";
        } else {
            errorBox.style.display = "none";
        }
    }
}

function filterSubcategories(selectId, categoryId, selected) {
    const select = document.getElementById(selectId);
    if (!select) return;
    Array.from(select.options).forEach((opt) => {
        if (!opt.value) {
            opt.hidden = false;
            return;
        }
        const cat = opt.getAttribute("data-categoria");
        opt.hidden = !!(categoryId && cat && cat !== String(categoryId));
    });
    if (selected) {
        select.value = String(selected);
    } else if (select.selectedOptions[0] && select.selectedOptions[0].hidden) {
        select.value = "";
    }
}

function poblarSelectsCategoriasYSubcategorias(listaCategorias, listaSubcategorias) {
    const catSelects = [
        document.getElementById("crearCategoriaSelect"),
        document.getElementById("editCategoria")
    ];

    catSelects.forEach((sel) => {
        if (!sel) return;
        sel.innerHTML = '<option value="">Seleccione...</option>' +
            listaCategorias.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join("");
    });

    const subSelects = [
        document.getElementById("crearSubcategoria"),
        document.getElementById("editSubcategoria")
    ];

    subSelects.forEach((sel) => {
        if (!sel) return;
        sel.innerHTML = '<option value="">Sin subcategoría</option>' +
            listaSubcategorias.map((sc) => `<option value="${esc(sc.id)}" data-categoria="${esc(sc.categoria)}">${esc(sc.nombre)}</option>`).join("");
    });
}

function renderProductosAdmin(listaProductos) {
    const ctx = getContextPath();
    const totalEl = document.getElementById("totalProductosTexto");
    if (totalEl) {
        totalEl.textContent = `${listaProductos.length} productos encontrados.`;
    }

    const tbody = document.getElementById("inventarioProductosBody");
    if (!tbody) return;

    if (!Array.isArray(listaProductos) || listaProductos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-admin-state">No hay productos registrados en el inventario.</td></tr>';
        return;
    }

    tbody.innerHTML = listaProductos.map((prod) => {
        const id = Number(prod.id ?? 0);
        const stock = Number(prod.stock ?? 0);
        const precio = Number(prod.precio ?? 0);
        const catId = Number(prod.idCategoria ?? 0);
        const subId = Number(prod.subcategoriaId ?? 0);
        const nombre = prod.nombre == null ? "" : String(prod.nombre);
        const descripcion = prod.descripcion == null ? "" : String(prod.descripcion);
        const categoria = prod.nombreCategoria == null ? "Sin categoría" : String(prod.nombreCategoria);
        const estado = prod.estado == null ? "Activo" : String(prod.estado);
        const img = prod.imagen == null ? "" : String(prod.imagen);
        const descCorta = descripcion.length > 55 ? `${descripcion.substring(0, 55)}…` : descripcion;
        const stockLowClass = stock < 10 ? "stock-low" : "";
        const statusClass = estado.toLowerCase() === "inactivo" ? "inactive" : "active";

        return `
            <tr data-searchable data-search-text="${esc(nombre)} ${esc(categoria)} #${id}">
                <td><div class="product-admin-thumb"><img src="${esc(imageUrl(ctx, img))}" alt="${esc(nombre)}" onerror="this.onerror=null;this.src='${esc(ctx)}/Vista/img/default.jpg';"></div></td>
                <td><strong>#${id}</strong></td>
                <td><div class="product-name-cell"><strong>${esc(nombre)}</strong><small>${esc(descCorta)}</small></div></td>
                <td>${esc(categoria)}</td>
                <td class="product-price">${formatearPrecioAdmin(precio)}</td>
                <td><span class="stock-value ${stockLowClass}">${stock}</span></td>
                <td><span class="status-badge ${statusClass}">${esc(estado)}</span></td>
                <td>
                    <div class="admin-row-actions">
                        <button type="button" class="icon-btn product-edit-btn" title="Editar producto" aria-label="Editar producto"
                            data-modal-open="editarProductoModal"
                            data-id="${id}"
                            data-nombre="${esc(nombre)}"
                            data-descripcion="${esc(descripcion)}"
                            data-precio="${precio}"
                            data-stock="${stock}"
                            data-categoria="${catId}"
                            data-subcategoria="${subId}"
                            data-estado="${esc(estado)}"
                            data-imagen="${esc(img)}">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button type="button" class="icon-btn" title="Ver producto" aria-label="Ver producto"
                            data-modal-open="verProductoModal"
                            data-id="${id}"
                            data-nombre="${esc(nombre)}"
                            data-descripcion="${esc(descripcion)}"
                            data-precio="${precio}"
                            data-stock="${stock}"
                            data-categoria="${esc(categoria)}"
                            data-estado="${esc(estado)}"
                            data-imagen="${esc(img)}">
                            <i class="fas fa-eye"></i>
                        </button>
                        <form class="delete-product-form" data-id-producto="${id}">
                            <input type="hidden" name="action" value="eliminar">
                            <input type="hidden" name="idProducto" value="${id}">
                            <button class="icon-btn danger" type="submit" title="Eliminar producto" aria-label="Eliminar producto"><i class="fas fa-trash-can"></i></button>
                        </form>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

function renderCategoriasAdmin(listaCategorias) {
    const countEl = document.getElementById("totalCategoriasCount");
    if (countEl) {
        countEl.textContent = String(Array.isArray(listaCategorias) ? listaCategorias.length : 0);
    }

    const tbody = document.getElementById("listaCategoriasBody");
    if (!tbody) return;

    if (!Array.isArray(listaCategorias) || listaCategorias.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="category-empty">No hay categorías registradas.</td></tr>';
        return;
    }

    tbody.innerHTML = listaCategorias.map((c) => `
        <tr>
            <td>#${esc(c.id)}</td>
            <td class="category-name">${esc(c.nombre)}</td>
            <td>
                <div class="category-actions">
                    <button type="button" class="category-text-btn edit" data-category-edit data-id="${esc(c.id)}" data-name="${esc(c.nombre)}"><i class="fas fa-pen"></i> Editar</button>
                    <form class="delete-category-form" data-id-categoria="${esc(c.id)}">
                        <input type="hidden" name="action" value="eliminar">
                        <input type="hidden" name="idCategoria" value="${esc(c.id)}">
                        <button type="submit" class="category-text-btn delete"><i class="fas fa-trash-can"></i> Eliminar</button>
                    </form>
                </div>
            </td>
        </tr>
    `).join("");
}

function abrirEditarCategoria(btn) {
    const id = document.getElementById("editCategoriaId");
    const nombre = document.getElementById("editCategoriaNombre");
    const modal = document.getElementById("editarCategoriaModal");
    if (!id || !nombre || !modal || !btn) return;
    id.value = btn.getAttribute("data-id") || "";
    nombre.value = btn.getAttribute("data-name") || "";
    modal.hidden = false;
    document.body.classList.add("modal-open");
    window.setTimeout(() => nombre.focus(), 50);
}

function bindModalesYEventos() {
    document.addEventListener("click", (e) => {
        const open = e.target.closest("[data-modal-open]");
        if (open) {
            const id = open.getAttribute("data-modal-open");
            const modal = document.getElementById(id);
            if (!modal) return;

            if (id === "editarProductoModal") {
                document.getElementById("editIdProducto").value = open.dataset.id || "";
                document.getElementById("editNombre").value = open.dataset.nombre || "";
                document.getElementById("editDescripcion").value = open.dataset.descripcion || "";
                document.getElementById("editPrecio").value = open.dataset.precio || "";
                document.getElementById("editStock").value = open.dataset.stock || 0;
                document.getElementById("editEstado").value = open.dataset.estado || "Activo";
                document.getElementById("editCategoria").value = open.dataset.categoria || "";
                document.getElementById("editImagenActual").value = open.dataset.imagen || "";
                document.getElementById("editImagenUrl").value = open.dataset.imagen || "";
                filterSubcategories("editSubcategoria", open.dataset.categoria || "", open.dataset.subcategoria || "");
            }

            if (id === "verProductoModal") {
                document.getElementById("viewId").textContent = `#${open.dataset.id || "0"}`;
                document.getElementById("viewNombre").textContent = open.dataset.nombre || "Producto";
                document.getElementById("viewPrecio").textContent = `$${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(Number(open.dataset.precio || 0))}`;
                document.getElementById("viewStock").textContent = open.dataset.stock || "0";
                document.getElementById("viewCategoria").textContent = open.dataset.categoria || "Sin categoría";
                document.getElementById("viewDescripcion").textContent = open.dataset.descripcion || "Sin descripción registrada.";
                const badge = document.getElementById("viewEstado");
                const estado = open.dataset.estado || "Activo";
                badge.textContent = estado;
                badge.className = `status-badge ${estado.toLowerCase() === "inactivo" ? "inactive" : "active"}`;
                document.getElementById("viewImagen").src = imagePath(open.dataset.imagen || "");
            }

            modal.hidden = false;
            document.body.classList.add("modal-open");
            return;
        }

        const editCatBtn = e.target.closest("[data-category-edit]");
        if (editCatBtn) {
            e.preventDefault();
            e.stopPropagation();
            abrirEditarCategoria(editCatBtn);
            return;
        }

        if (e.target.closest("[data-modal-close]")) {
            const modal = e.target.closest(".bb-modal-overlay");
            if (modal) {
                modal.hidden = true;
                document.body.classList.remove("modal-open");
            }
        } else if (e.target.classList.contains("bb-modal-overlay")) {
            e.target.hidden = true;
            document.body.classList.remove("modal-open");
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            document.querySelectorAll(".bb-modal-overlay:not([hidden])").forEach((m) => {
                m.hidden = true;
                document.body.classList.remove("modal-open");
            });
        }
    });

    const createCat = document.querySelector('#crearProductoModal select[name="categoriaId"]');
    if (createCat) {
        createCat.addEventListener("change", () => filterSubcategories("crearSubcategoria", createCat.value, ""));
    }

    const editCat = document.getElementById("editCategoria");
    if (editCat) {
        editCat.addEventListener("change", () => filterSubcategories("editSubcategoria", editCat.value, ""));
    }

    if (window.location.hash === "#categorias") {
        const categorias = document.getElementById("categoriasModal");
        if (categorias) {
            categorias.hidden = false;
            document.body.classList.add("modal-open");
        }
    }
}

async function recargarCatalogo() {
    const data = await obtenerCatalogoAdmin();
    poblarSelectsCategoriasYSubcategorias(data.listaCategorias, data.listaSubcategorias);
    renderCategoriasAdmin(data.listaCategorias);
    renderProductosAdmin(data.listaProductos);
}

function bindFormulariosAdmin() {
    const crearProductoForm = document.getElementById("crearProductoForm");
    if (crearProductoForm) {
        crearProductoForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const fd = Object.fromEntries(new FormData(crearProductoForm).entries());
            const res = await ejecutarAccionProductoAdmin(fd);
            if (res.ok) {
                sessionStorage.setItem("mensajeExito", res.mensajeExito || "Producto creado correctamente.");
                document.getElementById("crearProductoModal").hidden = true;
                document.body.classList.remove("modal-open");
                crearProductoForm.reset();
                mostrarMensajesFlash();
                await recargarCatalogo();
            } else {
                sessionStorage.setItem("mensajeError", res.mensajeError);
                mostrarMensajesFlash();
            }
        });
    }

    const editarProductoForm = document.getElementById("editarProductoForm");
    if (editarProductoForm) {
        editarProductoForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const fd = Object.fromEntries(new FormData(editarProductoForm).entries());
            const res = await ejecutarAccionProductoAdmin(fd);
            if (res.ok) {
                sessionStorage.setItem("mensajeExito", res.mensajeExito || "Producto actualizado correctamente.");
                document.getElementById("editarProductoModal").hidden = true;
                document.body.classList.remove("modal-open");
                mostrarMensajesFlash();
                await recargarCatalogo();
            } else {
                sessionStorage.setItem("mensajeError", res.mensajeError);
                mostrarMensajesFlash();
            }
        });
    }

    document.addEventListener("submit", async (e) => {
        const delProdForm = e.target.closest(".delete-product-form");
        if (delProdForm) {
            e.preventDefault();
            if (!confirm("¿Eliminar este producto? Esta acción no se puede deshacer.")) return;
            const fd = Object.fromEntries(new FormData(delProdForm).entries());
            const res = await ejecutarAccionProductoAdmin(fd);
            if (res.ok) {
                sessionStorage.setItem("mensajeExito", res.mensajeExito || "Producto eliminado correctamente.");
                mostrarMensajesFlash();
                await recargarCatalogo();
            } else {
                sessionStorage.setItem("mensajeError", res.mensajeError);
                mostrarMensajesFlash();
            }
            return;
        }

        const delCatForm = e.target.closest(".delete-category-form");
        if (delCatForm) {
            e.preventDefault();
            if (!confirm("¿Eliminar esta categoría? Si tiene productos o subcategorías relacionadas, la base de datos impedirá la eliminación.")) return;
            const fd = Object.fromEntries(new FormData(delCatForm).entries());
            const res = await ejecutarAccionCategoriaAdmin(fd);
            if (res.ok) {
                sessionStorage.setItem("mensajeExito", res.mensajeExito || "Categoría eliminada correctamente.");
                mostrarMensajesFlash();
                await recargarCatalogo();
            } else {
                sessionStorage.setItem("mensajeError", res.mensajeError);
                mostrarMensajesFlash();
            }
        }
    });

    const crearCategoriaForm = document.getElementById("crearCategoriaForm");
    if (crearCategoriaForm) {
        crearCategoriaForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const fd = Object.fromEntries(new FormData(crearCategoriaForm).entries());
            const res = await ejecutarAccionCategoriaAdmin(fd);
            if (res.ok) {
                sessionStorage.setItem("mensajeExito", res.mensajeExito || "Categoría creada correctamente.");
                crearCategoriaForm.reset();
                mostrarMensajesFlash();
                await recargarCatalogo();
            } else {
                sessionStorage.setItem("mensajeError", res.mensajeError);
                mostrarMensajesFlash();
            }
        });
    }

    const editarCategoriaForm = document.getElementById("editarCategoriaForm");
    if (editarCategoriaForm) {
        editarCategoriaForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const fd = Object.fromEntries(new FormData(editarCategoriaForm).entries());
            const res = await ejecutarAccionCategoriaAdmin(fd);
            if (res.ok) {
                sessionStorage.setItem("mensajeExito", res.mensajeExito || "Categoría actualizada correctamente.");
                document.getElementById("editarCategoriaModal").hidden = true;
                document.body.classList.remove("modal-open");
                mostrarMensajesFlash();
                await recargarCatalogo();
            } else {
                sessionStorage.setItem("mensajeError", res.mensajeError);
                mostrarMensajesFlash();
            }
        });
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    const admin = obtenerAdminSesion();
    if (!esAdministradorValido(admin)) {
        window.location.href = "/login.html";
        return;
    }

    hidratarTopbarAdmin(admin);
    mostrarMensajesFlash();
    bindModalesYEventos();
    bindFormulariosAdmin();

    try {
        await recargarCatalogo();
    } catch (error) {
        console.error("Error cargando catálogo administrativo:", error);
    }
});