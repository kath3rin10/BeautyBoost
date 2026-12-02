(function () {
    'use strict';

    const body = document.body;
    const contextPath = body ? (body.dataset.contextPath || '') : '';
    const userEmail = body ? (body.dataset.userEmail || '') : '';
    let usuarioLogueado = body ? body.dataset.loggedIn === 'true' : false;
    const cloudinaryBase = body ? (body.dataset.cloudinaryBase || '') : '';
    window.contextPath = contextPath;

    function safeJSON(key) {
        try { return JSON.parse(localStorage.getItem(key)) || []; } catch (e) { return []; }
    }
    function cartKey() { const em = (window.__bbUserEmail || userEmail || '').trim(); return 'beautyBoostCart_' + (em || 'invitado'); }
    function favKey() { return 'beautyBoostFavs_' + (userEmail || 'invitado'); }
    function money(value) { return '$' + Number(value || 0).toLocaleString('es-CO'); }
    function escaparHTML(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
    function showModal(id) { const el = document.getElementById(id); if (el) { el.hidden = false; el.classList.add('modal-visible'); } }
    function hideModal(id) { const el = document.getElementById(id); if (el) { el.classList.remove('modal-visible'); el.hidden = true; } }
    function showInlineMessage(message) {
        let box = document.getElementById('bbInlineMessage');
        if (!box) { box = document.createElement('div'); box.id = 'bbInlineMessage'; box.className = 'form-validation-error'; document.body.prepend(box); }
        box.textContent = message; box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const IMAGENES_PRODUCTO = {
        'base hidratante': 'base_hidratante.png',
        'base natural': 'base_natural.png',
        'Base Fluida HD': 'Base_Fluida_HD.png',
        'Base Matte Pro': 'BaseMattePro.png',
        'Bronzer Bronze Sun': 'bronzer_bronze_sun.png',
        'Bronzer Sun Kiss': 'bronzer_sun_kiss.png',
        'Contorno Stick Pro': 'contorno_stick_pro.png',
        'Corrector Bright Touch': 'corrector_bright_touch.png',
        'Corrector Full Cover': 'corrector_full_cover.png',
        'Corrector Perfect Skin': 'corrector_perfect_skin.png',
        'Delineador Black Pro': 'Delineador_Black_Pro.png',
        'Delineador Liquid Pro': 'Delineador_Liquid_Pro.png',
        'Delineador Pencil Black': 'Delineador_Pencil_Black.png',
        'Gel Brow Fix': 'Gel_Brow_Fix.png',
        'Gel Fijador de Cejas': 'gel_fijador_de_cejas.png',
        'Iluminador Golden Glow': 'iluminador_golden_glow.png',
        'Iluminador Rose Light': 'iluminador_rose_light.png',
        'Iluminador Shine Gold': 'iluminador_shine_gold.png',
        'L\u00c3\u00a1piz para Cejas Brow Define': 'Lapiz_para_Cejas_Brow_Define.png',
        'Brow Pencil Define': 'Brow_Pencil_Define.png',
        'Labial Matte Chic': 'Labial_Matte_Chic.png',
        'Labial Nude Soft': 'Labial_Nude_Soft.png',
        'Labial Red Passion': 'Labial_Red_Passion.png',
        'Labial Velvet': 'Labial_Velvet.png',
        'Labial Nude': 'Labial_Nude.png',
        'Lip Gloss Crystal': 'Lip_Gloss_Crystal.png',
        'Lip Gloss Shine': 'Lip_Gloss_Shine.png',
        'Lip Tint Natural': 'Lip_Tint_Natural.png',
        'M\u00c3\u00a1scara Mega Volume': 'Mascara_Mega_Volume.png',
        'Mascara Mega Volume': 'Mascara_Mega_Volume.png',
        'M\u00c3\u00a1scara Waterproof Pro': 'Mascara_Waterproof_Pro.png',
        'Mascara Waterproof Pro': 'Mascara_Waterproof_Pro.png',
        'Mascara Volume Max': 'Mascara_Volumen_Max.png',
        'M\u00c3\u00a1scara Volume Max': 'Mascara_Volumen_Max.png',
        'Paleta de Sombras Escarchada': 'paleta_de_sombras_escarchada.png',
        'Paleta de sombras escarchada': 'paleta_de_sombras_escarchada.png',
        'Paleta de Sombras Nude': 'paleta_de_sombras_Nude.png',
        'Paleta de sombras Nude': 'paleta_de_sombras_Nude.png',
        'Pesta\u00c3\u00b1as Postizas Glam': 'Pestanas_Postizas_Glam.png',
        'Polvo Compacto Matte': 'polvo_compacto_matte.png',
        'Polvo Suelto Soft Matte': 'polvo_suelto_soft_matte.png',
        'Primer': 'primer.png',
        'Primer Hidratante': 'primerhidratante.png',
        'Primer Matte': 'primermatte.png',
        'Rubor Coral': 'ruborcoral.png',
        'Rubor Rosa': 'ruborrosa.png',
        'Sombras Color': 'sombras_color.png',
        'Sombras Nude': 'sombras_nude.png',
        'Sombras': 'sombras.png',
        'Spray Fix Makeup': 'Spray_Fix_Makeup.png'
    };

    function resolverImagenProducto(producto) {
        if (!producto) return '';
        let rawImage = String(producto.imagen || producto.imagenUrl || producto.imagen_url || '').trim().replace(/\\/g, '/');
        if (!rawImage) {
            const nombre = String(producto.nombre || producto.nombreProd || '').trim();
            rawImage = IMAGENES_PRODUCTO[nombre] || '';
            if (!rawImage) {
                const clave = nombre.toLowerCase();
                const encontrada = Object.keys(IMAGENES_PRODUCTO).find(k => k.toLowerCase() === clave);
                rawImage = encontrada ? IMAGENES_PRODUCTO[encontrada] : '';
            }
        }
        if (!rawImage) return '';
        if (/^https?:\/\//i.test(rawImage)) return rawImage;
        rawImage = rawImage.replace(/^.*?Vista\/img\//i, '');
        rawImage = rawImage.replace(/^.*?web\/img\//i, '');
        rawImage = rawImage.replace(/^\/+/, '');
        if (/^img\//i.test(rawImage)) rawImage = rawImage.substring(4);
        return rawImage || '';
    }

    function categoriaPorId(id) {
        switch (Number(id)) {
            case 1: return 'cuidado-facial';
            case 2: return 'maquillaje';
            case 11: return 'brochas';
            case 13: return 'novedades';
            default: return 'otros';
        }
    }

    function inferirSubcategoriaProducto(p) {
        const categoriaId = Number(p.categoriaIdCategoria || p.categoriaId || 0);
        const texto = (String(p.nombre || p.nombreProd || '') + ' ' + String(p.descripcion || p.descripcionProd || '')).toLowerCase();
        if (![2, 13].includes(categoriaId)) return '';
        if (/corrector/.test(texto)) return 'Rostro - Correctores';
        if (/delineador/.test(texto) && /labio|labios/.test(texto)) return 'Labios - Delineadores';
        if (/delineador/.test(texto)) return 'Ojos - Delineadores';
        if (/cejas/.test(texto)) return 'Ojos - Cejas';
        if (/m\u00c3\u00a1scara|mascara|pesta\u00c3\u00b1ina/.test(texto)) return 'Ojos - Pesta\u00c3\u00b1inas';
        if (/sombra|paleta de sombras/.test(texto)) return 'Ojos - Sombras';
        if (/gloss/.test(texto)) return 'Labios - Gloss';
        if (/labial|tinta de labios/.test(texto)) return 'Labios - Labiales';
        if (/rubor/.test(texto)) return 'Rostro - Rubores';
        if (/iluminador/.test(texto)) return 'Rostro - Iluminadores';
        if (/contorno/.test(texto)) return 'Rostro - Contornos';
        if (/polvo/.test(texto)) return 'Rostro - Polvos';
        if (/base/.test(texto)) return 'Rostro - Bases';
        return '';
    }

    function normalizarProductosBD(items) {
        return (Array.isArray(items) ? items : []).map(p => {
            const id = Number(p.id ?? p.idProducto ?? p.id_producto ?? 0);
            const nombre = p.nombre ?? p.nombreProd ?? p.nombre_prod ?? '';
            const descripcion = p.descripcion ?? p.descripcionProd ?? p.descripcion_prod ?? '';
            const categoriaIdCategoria = Number(p.categoriaIdCategoria ?? p.categoriaId ?? p.categoria_id_categoria ?? 0);
            const categoria = p.categoria || categoriaPorId(categoriaIdCategoria);
            const subcategoriaNombre = String(p.subcategoriaNombre || '').trim() || inferirSubcategoriaProducto({ ...p, nombre, descripcion, categoriaIdCategoria });
            return {
                ...p,
                id,
                nombre,
                descripcion,
                categoriaIdCategoria,
                categoria,
                imagen: resolverImagenProducto({ ...p, nombre }),
                subcategoriaNombre
            };
        });
    }

    function rutaImagen(producto) {
        let ruta = String(resolverImagenProducto(producto) || '').trim().replace(/\\/g, '/');
        if (!ruta) return 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22320%22%20height%3D%22320%22%20viewBox%3D%220%200%20320%20320%22%3E%3Crect%20width%3D%22320%22%20height%3D%22320%22%20rx%3D%2224%22%20fill%3D%22%23fdf3f6%22%2F%3E%3Ccircle%20cx%3D%22160%22%20cy%3D%22135%22%20r%3D%2246%22%20fill%3D%22%23f3dce3%22%2F%3E%3Ctext%20x%3D%22160%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%20font-family%3D%22sans-serif%22%20font-size%3D%2216%22%20font-weight%3D%22600%22%20fill%3D%22%238f3045%22%3EBEAUTY%20BOOST%3C%2Ftext%3E%3C%2Fsvg%3E';
        if (/^https?:\/\//i.test(ruta)) return ruta;
        ruta = ruta.replace(/^\/+/, '');
        return (cloudinaryBase || '') + encodeURI(ruta);
    }

    let productosCatalogoActual = [];
    let filtroCategoriaActual = 'todo';
    let filtroSubcategoriaActual = 'todo';
    let filtroBusquedaActual = '';

    function productosFuente() {
        if (productosCatalogoActual.length) return productosCatalogoActual;
        if (Array.isArray(window.products) && window.products.length) return normalizarProductosBD(window.products);
        return [];
    }

    function establecerProductosCatalogo(items) {
        productosCatalogoActual = normalizarProductosBD(items);
        window.products = productosCatalogoActual;
        aplicarFiltrosCatalogo();
    }

    function aplicarFiltrosCatalogo() {
        const fuente = productosFuente();
        const q = filtroBusquedaActual.toLowerCase().trim();
        let resultado = fuente;

        if (filtroSubcategoriaActual !== 'todo') {
            resultado = fuente.filter(p => String(p.subcategoriaNombre || '').toLowerCase() === filtroSubcategoriaActual.toLowerCase());
        } else if (filtroCategoriaActual !== 'todo') {
            if (filtroCategoriaActual === 'mas-vendidos') {
                const destacados = fuente.filter(p => p.esMasVendido === true || p.esMasVendido === 'true' || p.badge === 'M\u00c3\u00a1s Vendido');
                resultado = destacados.length ? destacados : [...fuente].sort((a, b) => Number(b.stock || 0) - Number(a.stock || 0)).slice(0, 12);
            } else {
                resultado = fuente.filter(p => String(p.categoria || '').toLowerCase() === filtroCategoriaActual);
            }
        }

        if (q) {
            resultado = resultado.filter(p => (String(p.nombre || '') + ' ' + String(p.descripcion || '')).toLowerCase().includes(q));
        }
        renderizarGrid(resultado);
    }

    function filtrarSubcategoria(valor) { filtroSubcategoriaActual = valor || 'todo'; aplicarFiltrosCatalogo(); }

    let productoSeleccionadoId = null;

    function verDetalleFragment(id) { abrirModalDetalle(id); }

    function actualizarContadorCarrito() {
        const total = safeJSON(cartKey()).reduce((sum, item) => sum + (Number(item.cantidad) || 0), 0);
        document.querySelectorAll('[data-cart-count]').forEach(function (el) {
            el.textContent = String(total);
            el.classList.toggle('is-empty', total === 0);
        });
    }

    function mostrarToast(mensaje) {
        let toast = document.getElementById('bbToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'bbToast';
            toast.className = 'bb-toast';
            document.body.appendChild(toast);
        }
        toast.textContent = mensaje;
        toast.classList.add('show');
        clearTimeout(window.__bbToastTimer);
        window.__bbToastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
    }

    async function validarStockServidor(id, cantidad) {
        const p = productosFuente().find(x => Number(x.id) === Number(id));
        if (!p) return { status: 'error', message: 'Producto no encontrado.' };
        const disponible = Number(p.stock ?? 0);
        if (disponible <= 0 || Number(cantidad) > disponible) {
            return { status: 'error', message: 'No hay suficiente stock disponible.' };
        }
        return { status: 'success', stock: disponible };
    }

    async function agregarProductoAlCarrito(id, cantidad) {
        if (!usuarioLogueado) { mostrarAlertaPersonalizada('Antes de agregar cosas al carrito o a favoritos necesitas iniciar sesión.'); return false; }
        const p = productosFuente().find(x => Number(x.id) === Number(id)); if (!p) return false;
        const q = Math.max(1, Number(cantidad) || 1);
        let cart = safeJSON(cartKey()); const i = cart.findIndex(x => Number(x.id) === Number(p.id));
        const existente = i >= 0 ? (Number(cart[i].cantidad) || 0) : 0; const requested = existente + q;
        const check = await validarStockServidor(p.id, requested);
        if (check.status !== 'success') { mostrarToast(check.message || 'No hay suficiente stock disponible.'); return false; }
        if (i >= 0) { cart[i].cantidad = requested; cart[i].imagen = p.imagen; cart[i].precio = p.precio; cart[i].nombre = p.nombre; }
        else cart.push({ id: p.id, nombre: p.nombre, precio: p.precio, imagen: p.imagen, cantidad: q });
        localStorage.setItem(cartKey(), JSON.stringify(cart)); actualizarContadorCarrito(); mostrarToast('✓ ' + p.nombre + ' se agregó al carrito'); return true;
    }

    function renderizarGrid(items) {
        const grid = document.getElementById('productGrid');
        if (!grid) return;
        const favoritos = safeJSON(favKey());
        if (!items || !items.length) {
            grid.innerHTML = '<div class="catalog-empty-message">No se encontraron productos en esta sección.</div>';
            return;
        }
        grid.innerHTML = items.map(function (p) {
            const fav = favoritos.some(x => Number(x.id) === Number(p.id));
            const nombre = String(p.nombre || 'Producto');
            const descripcion = String(p.descripcion || 'Producto Beauty Boost para complementar tu rutina.').trim();
            const stock = Number(p.stock || 0);
            const disponible = stock > 0;
            return '<article class="product-item-card" data-product-id="' + p.id + '" tabindex="0" role="button" aria-label="Ver detalles de ' + escaparHTML(nombre) + '">' +
                '<span class="product-badge">' + escaparHTML(p.badge || 'Producto') + '</span>' +
                '<button type="button" class="product-favorite ' + (fav ? 'is-favorite' : '') + '" data-action="favorite" data-id="' + p.id + '" title="' + (fav ? 'Quitar de favoritos' : 'Marcar como favorito') + '" aria-pressed="' + (fav ? 'true' : 'false') + '">' + (fav ? '♥' : '♡') + '</button>' +
                '<div class="product-img-box"><img src="' + rutaImagen(p) + '" alt="' + escaparHTML(nombre) + '" loading="lazy"></div>' +
                '<div class="product-rating-row"><span class="product-rating">★ 4.9</span></div>' +
                '<h3 class="product-name">' + escaparHTML(nombre) + '</h3>' +
                '<p class="product-short-description">' + escaparHTML(descripcion) + '</p>' +
                '<div class="product-card-footer"><div><span class="product-price-value">' + money(p.precio) + '</span><span class="product-stock-mini ' + (disponible ? '' : 'out') + '">' + (disponible ? 'En existencia' : 'Agotado') + '</span></div>' +
                '<button type="button" class="add-to-cart-btn" data-action="add-cart" data-id="' + p.id + '" title="' + (disponible ? 'Agregar al carrito' : 'Producto agotado') + '" aria-label="' + (disponible ? 'Agregar ' + escaparHTML(nombre) + ' al carrito' : 'Producto agotado') + '" ' + (disponible ? '' : 'disabled') + '>+</button></div>' +
                '<button type="button" class="product-detail-link" data-action="detail" data-id="' + p.id + '">Ver detalles</button>' +
                '</article>';
        }).join('');

        grid.querySelectorAll('.product-img-box img').forEach(function (img) {
            img.addEventListener('error', function () {
                this.onerror = null;
                this.src = 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22320%22%20height%3D%22320%22%20viewBox%3D%220%200%20320%20320%22%3E%3Crect%20width%3D%22320%22%20height%3D%22320%22%20rx%3D%2224%22%20fill%3D%22%23fdf3f6%22%2F%3E%3Ccircle%20cx%3D%22160%22%20cy%3D%22135%22%20r%3D%2246%22%20fill%3D%22%23f3dce3%22%2F%3E%3Ctext%20x%3D%22160%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%20font-family%3D%22sans-serif%22%20font-size%3D%2216%22%20font-weight%3D%22600%22%20fill%3D%22%238f3045%22%3EBEAUTY%20BOOST%3C%2Ftext%3E%3C%2Fsvg%3E';
            });
        });
    }

    function renderizarFavoritosPerfil() {
        const box = document.getElementById('favoritesProfileGrid');
        if (!box) return;
        if (box.querySelector('.favorite-profile-card')) return;
        const favoritos = safeJSON(favKey());
        if (!favoritos.length && !box.querySelector('.favorites-empty')) {
            box.innerHTML = '<div class="favorites-empty"><div>♡</div><h4>A\u00c3\u00ban no tienes favoritos</h4><p>Marca el corazón de un producto y aparecerá aquí.</p><a href="' + contextPath + '/Usuario/Producto.html" class="btn-primary-brown">Explorar productos</a></div>';
        }
    }

    function obtenerIdsFavoritosSesion() {
        if (!usuarioLogueado) return [];
        const raw = document.body?.dataset.favoriteIds || '';
        const ids = (raw.match(/\d+/g) || []).map(Number).filter(Boolean);
        return [...new Set(ids)];
    }

    function sincronizarFavoritosConSesion() {
        if (!usuarioLogueado) return;
        const ids = obtenerIdsFavoritosSesion();
        const favoritos = ids.map(id => productosFuente().find(p => Number(p.id) === id)).filter(Boolean);
        localStorage.setItem(favKey(), JSON.stringify(favoritos));
    }

    function actualizarEstadoVisualFavorito(id, marcado) {
        document.querySelectorAll('.product-favorite[data-id="' + id + '"], .modal-favorite-button[data-id="' + id + '"], #modalFavoriteButton[data-id="' + id + '"]').forEach(btn => {
            btn.classList.toggle('is-favorite', marcado);
            btn.setAttribute('aria-pressed', marcado ? 'true' : 'false');
            if (btn.classList.contains('modal-favorite-button') || btn.id === 'modalFavoriteButton') {
                btn.innerHTML = (marcado ? '♥' : '♡') + ' <span>' + (marcado ? 'En favoritos' : 'Añadir a favoritos') + '</span>';
            } else {
                btn.textContent = marcado ? '♥' : '♡';
            }
            btn.title = marcado ? 'Quitar de favoritos' : 'Marcar como favorito';
        });
    }

        async function toggleFavorito(id) {
        if (!usuarioLogueado) { mostrarAlertaPersonalizada('Antes de agregar cosas al carrito o a favoritos necesitas iniciar sesión.'); return; }
        const p = productosFuente().find(x => Number(x.id) === Number(id));
        let fav = safeJSON(favKey());
        const i = fav.findIndex(x => Number(x.id) === Number(id));
        const profileCard = document.querySelector('.favorite-profile-card[data-favorite-profile-id="' + id + '"]');
        const anterior = i >= 0 || !!profileCard;

        if (p) {
            if (anterior) {
                const idx = fav.findIndex(x => Number(x.id) === Number(id));
                if (idx >= 0) fav.splice(idx, 1);
            } else {
                fav.push(p);
            }
            localStorage.setItem(favKey(), JSON.stringify(fav));
        }

        actualizarEstadoVisualFavorito(id, !anterior);
        if (profileCard && anterior) {
            profileCard.remove();
        }
        actualizarContadorFavoritos(anterior ? Math.max(0, Number(document.getElementById('favoritesCountBadge')?.textContent || 0) - 1) : fav.length);

        try {
            const url = (contextPath || '') + '/PerfilServlet?action=toggleFavorito&productoId=' + encodeURIComponent(Number(id));
            const r = await fetch(url, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                }
            });
            const data = await r.json().catch(() => null);
            if (!r.ok || !data || data.ok === false) {
                throw new Error((data && data.message) || 'No se pudo sincronizar el favorito');
            }

            const ahoraMarcado = typeof data.favorito === 'boolean' ? data.favorito : !anterior;
            let actual = safeJSON(favKey());
            const pos = actual.findIndex(x => Number(x.id) === Number(id));
            if (ahoraMarcado && pos < 0 && p) {
                actual.push(p);
            } else if (!ahoraMarcado && pos >= 0) {
                actual.splice(pos, 1);
            }
            localStorage.setItem(favKey(), JSON.stringify(actual));

            actualizarEstadoVisualFavorito(id, ahoraMarcado);
            if (typeof data.total === 'number') {
                actualizarContadorFavoritos(data.total);
            } else {
                actualizarContadorFavoritos(actual.length);
            }
        } catch (err) {
            if (p) {
                let actual = safeJSON(favKey());
                const j = actual.findIndex(x => Number(x.id) === Number(id));
                if (anterior && j < 0) actual.push(p);
                if (!anterior && j >= 0) actual.splice(j, 1);
                localStorage.setItem(favKey(), JSON.stringify(actual));
            }
            actualizarEstadoVisualFavorito(id, anterior);
            showInlineMessage('No fue posible guardar el favorito. Inténtalo de nuevo.');
        }

    }
    function actualizarContadorFavoritos(total) {
        const value = Number(total) || 0;
        ['favoritesCountBadge'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = value; });
        const title = document.getElementById('favoritesCountTitle'); if (title) title.textContent = '(' + value + ')';
    }

    function filtrarCategoria(cat) {
        filtroCategoriaActual = String(cat || 'todo').toLowerCase();
        filtroSubcategoriaActual = 'todo';
        document.querySelectorAll('.navbar-link[data-category]').forEach(link => {
            link.classList.toggle('active', link.dataset.category === filtroCategoriaActual);
        });
        const subcat = document.getElementById('subcategoriaFiltro');
        if (subcat) { subcat.value = filtroSubcategoriaActual; subcat.parentElement.style.display = (filtroCategoriaActual === 'maquillaje' ? 'flex' : 'none'); }
        aplicarFiltrosCatalogo();
    }

    function filtrarProductos() {
        const input = document.getElementById('txtBuscar');
        filtroBusquedaActual = (input ? input.value : '').toLowerCase().trim();
        aplicarFiltrosCatalogo();
    }

    function abrirModalDetalle(id) {
        const p = productosFuente().find(x => Number(x.id) === Number(id));
        if (!p) return;
        productoSeleccionadoId = Number(p.id);
        const badge = document.getElementById('modalCategoria');
        if (badge) {
            const isNew = Number(p.categoriaIdCategoria) === 13 || String(p.categoria || '').toLowerCase() === 'novedades';
            badge.textContent = isNew ? 'NOVEDAD' : categoriaVisible(p).toUpperCase();
        }
        setText('modalNombre', p.nombre || 'Producto');
        setText('modalDescripcion', p.descripcion || 'Sin descripción disponible.');
        setText('modalPrecio', money(p.precio));
        setText('modalModoUso', p.modoUso || modoUsoPorCategoria(p));
        const stock = Number(p.stock || 0);
        const stockEl = document.getElementById('modalStock');
        if (stockEl) {
            stockEl.textContent = stock > 0 ? 'En existencia' : 'Agotado';
            stockEl.classList.toggle('out', stock <= 0);
        }
        const productImage = rutaImagen(p);
        const img = document.getElementById('modalImg');
        if (img) {
            img.onerror = function () { this.onerror = null; this.src = 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22320%22%20height%3D%22320%22%20viewBox%3D%220%200%20320%20320%22%3E%3Crect%20width%3D%22320%22%20height%3D%22320%22%20rx%3D%2224%22%20fill%3D%22%23fdf3f6%22%2F%3E%3Ccircle%20cx%3D%22160%22%20cy%3D%22135%22%20r%3D%2246%22%20fill%3D%22%23f3dce3%22%2F%3E%3Ctext%20x%3D%22160%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%20font-family%3D%22sans-serif%22%20font-size%3D%2216%22%20font-weight%3D%22600%22%20fill%3D%22%238f3045%22%3EBEAUTY%20BOOST%3C%2Ftext%3E%3C%2Fsvg%3E'; };
            img.src = productImage;
            img.alt = p.nombre || 'Producto';
        }
        const thumbs = document.querySelectorAll('.bb-v5-thumb');
        thumbs.forEach(function (btn, index) {
            btn.dataset.thumbSrc = productImage;
            btn.classList.toggle('is-active', index === 0);
            btn.style.display = index === 0 ? 'block' : 'none';
            const thumbImg = btn.querySelector('img');
            if (thumbImg) {
                thumbImg.onerror = function () { this.onerror = null; this.src = 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22320%22%20height%3D%22320%22%20viewBox%3D%220%200%20320%20320%22%3E%3Crect%20width%3D%22320%22%20height%3D%22320%22%20rx%3D%2224%22%20fill%3D%22%23fdf3f6%22%2F%3E%3Ccircle%20cx%3D%22160%22%20cy%3D%22135%22%20r%3D%2246%22%20fill%3D%22%23f3dce3%22%2F%3E%3Ctext%20x%3D%22160%22%20y%3D%22215%22%20text-anchor%3D%22middle%22%20font-family%3D%22sans-serif%22%20font-size%3D%2216%22%20font-weight%3D%22600%22%20fill%3D%22%238f3045%22%3EBEAUTY%20BOOST%3C%2Ftext%3E%3C%2Fsvg%3E'; };
                thumbImg.src = productImage;
                thumbImg.alt = p.nombre || 'Producto';
            }
        });
        const swatch = document.getElementById('modalColorSwatch');
        if (swatch) swatch.style.background = Number(p.categoriaIdCategoria) === 2 ? '#b43f5f' : '#d9b5c1';
        const favButton = document.getElementById('modalFavoriteButton');
        if (favButton) {
            const favs = safeJSON(favKey());
            const isFav = favs.some(function (x) { return Number(x.id) === Number(p.id); });
            favButton.dataset.id = String(p.id);
            favButton.classList.toggle('is-favorite', isFav);
            favButton.setAttribute('aria-pressed', isFav ? 'true' : 'false');
            favButton.innerHTML = (isFav ? '♥' : '♡') + ' <span>' + (isFav ? 'En favoritos' : 'Añadir a favoritos') + '</span>';
            favButton.title = isFav ? 'Quitar de favoritos' : 'Marcar como favorito';
        }
        const qty = document.getElementById('modalCantidadInput');
        if (qty) qty.value = stock > 0 ? '1' : '0';
        const add = document.querySelector('[data-action="add-modal"]');
        if (add) add.disabled = stock <= 0;
        actualizarLimitesCantidadModal();
        resetProductReviewForm(p.id);
        cargarResenasProducto(p.id);
        showModal('productModal');
    }

    function categoriaVisible(p) {
        const map = { 'cuidado-facial': 'Skincare', 'maquillaje': 'Maquillaje', 'brochas': 'Brochas', 'novedades': 'Novedad', 'mas-vendidos': 'Más vendido' };
        return map[String(p.categoria || '').toLowerCase()] || 'Beauty Boost';
    }

    function modoUsoPorCategoria(p) {
        const c = String(p.categoria || '').toLowerCase();
        if (c === 'maquillaje') return 'Aplicar sobre la piel limpia y difuminar de manera uniforme según el acabado deseado.';
        if (c === 'cuidado-facial') return 'Aplicar sobre la piel limpia como parte de la rutina facial y seguir con los productos habituales.';
        if (c === 'brochas') return 'Utilizar con movimientos suaves y limpiar después de cada uso para conservar las fibras en buen estado.';
        return 'Aplicar según las indicaciones del producto y ajustar la cantidad a la intensidad deseada.';
    }

    function actualizarLimitesCantidadModal() {
        const input = document.getElementById('modalCantidadInput');
        if (!input || productoSeleccionadoId == null) return;
        const p = productosFuente().find(x => Number(x.id) === Number(productoSeleccionadoId));
        if (!p) return;
        const stock = Math.max(0, Number(p.stock || 0));
        const cart = safeJSON(cartKey());
        const existente = cart.find(x => Number(x.id) === Number(p.id));
        const yaEnCarrito = existente ? Math.max(0, Number(existente.cantidad) || 0) : 0;
        const maxAgregar = Math.max(0, stock - yaEnCarrito);
        let n = Math.max(1, parseInt(input.value, 10) || 1);
        if (maxAgregar === 0) n = 0;
        else n = Math.min(n, maxAgregar);
        input.value = String(n);

        const minus = document.querySelector('[data-action="modal-qty"][data-change="-1"]');
        const plus = document.querySelector('[data-action="modal-qty"][data-change="1"]');
        const add = document.querySelector('[data-action="add-modal"]');
        if (minus) minus.disabled = n <= 1 || maxAgregar <= 0;
        if (plus) plus.disabled = n >= maxAgregar || maxAgregar <= 0;
        if (add) {
            add.disabled = maxAgregar <= 0;
            add.title = maxAgregar <= 0 ? 'Ya tienes todo el stock disponible en tu carrito' : 'Agregar al carrito';
        }
    }

    function cambiarCantidadModal(cambio) {
        const input = document.getElementById('modalCantidadInput');
        if (!input) return;
        const p = productosFuente().find(x => Number(x.id) === Number(productoSeleccionadoId));
        if (!p) return;
        const stock = Math.max(0, Number(p.stock || 0));
        const cart = safeJSON(cartKey());
        const existente = cart.find(x => Number(x.id) === Number(p.id));
        const yaEnCarrito = existente ? Math.max(0, Number(existente.cantidad) || 0) : 0;
        const maxAgregar = Math.max(0, stock - yaEnCarrito);
        if (maxAgregar <= 0) {
            input.value = '0';
            actualizarLimitesCantidadModal();
            mostrarToast('Ya tienes todo el stock disponible de este producto en el carrito.');
            return;
        }
        let n = parseInt(input.value, 10) || 1;
        n = Math.max(1, Math.min(maxAgregar, n + Number(cambio || 0)));
        input.value = String(n);
        actualizarLimitesCantidadModal();
    }

    async function cargarResenasProducto(productoId) {
        const list = document.getElementById('modalReviewsList');
        const avg = document.getElementById('modalReviewAverage');
        const stars = document.getElementById('modalReviewStars');
        const count = document.getElementById('modalReviewCount');
        if (!list) return;
        list.innerHTML = '<div class="modal-reviews-loading">Cargando opiniones...</div>';
        try {
            const r = await fetch((contextPath || '') + '/api/resena-usuario', { credentials: 'include' });
            const todas = r.ok ? await r.json() : [];
            const reviews = (Array.isArray(todas) ? todas : []).filter(rv => {
                const pid = rv.productoId ?? rv.productoIdProducto ?? rv.producto_id_producto ?? rv.producto?.id;
                return Number(pid) === Number(productoId);
            });
            const totalCount = reviews.length;
            const average = totalCount
                ? reviews.reduce((acc, item) => acc + Number(item.calificacion ?? item.rating ?? 0), 0) / totalCount
                : 0;

            if (avg) avg.textContent = average.toFixed(1);
            if (stars) stars.textContent = '★★★★★'.split('').map((s, i) => i < Math.round(average) ? '★' : '☆').join('');
            if (count) count.textContent = totalCount + (totalCount === 1 ? ' reseña' : ' reseñas');

            if (!reviews.length) {
                list.innerHTML = '<div class="modal-reviews-empty"><span>♡</span><strong>Aún no hay reseñas</strong><small>Sé la primera persona en compartir su experiencia.</small></div>';
                return;
            }
            list.innerHTML = reviews.map(function (rv) {
                const rating = Number(rv.calificacion ?? rv.rating ?? 0);
                const comment = rv.observacion ?? rv.comment ?? '';
                const user = rv.usuarioNombre ?? rv.user ?? 'Cliente';
                const date = rv.fecha ?? rv.date ?? '';
                return '<article class="modal-review-item"><div class="modal-review-item-top"><div><strong>' + escaparHTML(user) + '</strong><span>' + escaparHTML(String(date).split('T')[0]) + '</span></div><span class="modal-review-stars">' + ('★★★★★'.split('').map((x, i) => i < rating ? '★' : '☆').join('')) + '</span></div><p>' + escaparHTML(comment) + '</p></article>';
            }).join('');
        } catch (e) {
            list.innerHTML = '<div class="modal-reviews-empty"><strong>No pudimos cargar las reseñas</strong><small>Intenta nuevamente en unos segundos.</small></div>';
        }
    }

    function resetProductReviewForm(productId) {
        const form = document.getElementById('productReviewForm');
        if (!form) return;
        const hidden = document.getElementById('productReviewProductId');
        if (hidden) hidden.value = String(productId);
        form.reset();
        if (hidden) hidden.value = String(productId);
        const msg = document.getElementById('productReviewMessage');
        if (msg) { msg.textContent = ''; msg.className = ''; }
        actualizarContadorComentario();
    }

    function actualizarContadorComentario() {
        const area = document.getElementById('productReviewComment');
        const counter = document.getElementById('productReviewCounter');
        if (area && counter) counter.textContent = String(area.value.length) + '/255';
    }

    function agregarDesdeModal() {
        if (!usuarioLogueado) {
            mostrarAlertaPersonalizada('Antes de agregar cosas al carrito o a favoritos necesitas iniciar sesión.');
            return;
        }
        const p = productosFuente().find(x => Number(x.id) === Number(productoSeleccionadoId));
        if (!p) return;
        if (Number(p.stock || 0) <= 0) {
            mostrarToast('Este producto está agotado.');
            return;
        }
        const q = Math.max(1, parseInt(document.getElementById('modalCantidadInput')?.value, 10) || 1);
        agregarProductoAlCarrito(p.id, q).then(function (ok) {
            if (ok) {
                actualizarLimitesCantidadModal();
                mostrarToast('✓ Producto agregado al carrito. Puedes seguir comprando.');
            }
        });
    }

    function cerrarModalDetalle() { hideModal('productModal'); }
    function cerrarSuccessModal() { hideModal('cartSuccessModal'); }
    function irAlCarritoDesdeModal() { location.href = (contextPath || '') + '/Usuario/Carrito.html'; }
    function mostrarAlertaPersonalizada(msg) {
        const texto = msg || 'Debes iniciar sesión primero para poder comprar y agregar productos al carrito.';
        const e = document.getElementById('customAlertMessage');
        if (e && document.getElementById('customAlertModal') && typeof showModal === 'function') {
            e.textContent = texto;
            showModal('customAlertModal');
            return;
        }
        let ov = document.getElementById('bbSessionAlertOverlay');
        if (!ov) {
            ov = document.createElement('div');
            ov.id = 'bbSessionAlertOverlay';
            ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;';
            ov.innerHTML = '<div style="background:#fff;color:#222;max-width:420px;width:100%;border-radius:14px;padding:24px;box-shadow:0 12px 32px rgba(0,0,0,0.22);text-align:center;font-family:inherit;"><h3 style="margin:0 0 10px;font-size:18px;">Inicia sesión para continuar</h3><p id="bbSessionAlertText" style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#555;"></p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;"><button type="button" id="bbSessionAlertCancel" style="padding:10px 18px;border-radius:8px;border:1px solid #ccc;background:#f7f7f7;color:#333;cursor:pointer;">Seguir explorando</button><button type="button" id="bbSessionAlertLogin" style="padding:10px 18px;border-radius:8px;border:none;background:#8f3045;color:#fff;font-weight:600;cursor:pointer;">Iniciar sesión</button></div></div>';
            document.body.appendChild(ov);
            ov.addEventListener('click', function (ev) { if (ev.target === ov) ov.style.display = 'none'; });
            document.getElementById('bbSessionAlertCancel').addEventListener('click', function () { ov.style.display = 'none'; });
            document.getElementById('bbSessionAlertLogin').addEventListener('click', function () { redirigirLogin(); });
        }
        document.getElementById('bbSessionAlertText').textContent = texto;
        ov.style.display = 'flex';
    }
    function redirigirLogin() { location.href = (contextPath || '') + '/login.html'; }
    function verificarAccesoCarrito(e) {
        if (e) e.preventDefault();
        if (!usuarioLogueado) mostrarAlertaPersonalizada('Para ingresar al apartado del carrito debes iniciar sesión.');
        else location.href = (contextPath || '') + '/Usuario/Carrito.html';
    }

    function setText(id, v) { const e = document.getElementById(id); if (e) e.textContent = v; }

    document.addEventListener('click', function (e) {
        const category = e.target.closest('[data-category]');
        if (category) {
            e.preventDefault();
            filtrarCategoria(category.dataset.category);
            return;
        }
        const card = e.target.closest('.product-item-card');
        const action = e.target.closest('[data-action]');
        if (action) {
            const a = action.dataset.action;
            const id = Number(action.dataset.id);
            if (a === 'favorite' || a === 'modal-favorite') { e.stopPropagation(); toggleFavorito(id); return; }
            if (a === 'modal-thumb') {
                e.stopPropagation();
                const src = action.dataset.thumbSrc || action.querySelector('img')?.src;
                const main = document.getElementById('modalImg');
                if (main && src) main.src = src;
                document.querySelectorAll('.bb-v5-thumb').forEach(function (btn) { btn.classList.toggle('is-active', btn === action); });
                return;
            }
            if (a === 'add-cart') { e.stopPropagation(); agregarProductoAlCarrito(id, 1); return; }
            if (a === 'detail') { e.stopPropagation(); abrirModalDetalle(id); return; }
            if (a === 'detail-fragment') { e.stopPropagation(); verDetalleFragment(id); return; }
            if (a === 'cart-access') { verificarAccesoCarrito(e); return; }
            if (a === 'close-product-modal') { cerrarModalDetalle(); return; }
            if (a === 'modal-qty') { cambiarCantidadModal(Number(action.dataset.change)); return; }
            if (a === 'add-modal') { agregarDesdeModal(); return; }
            if (a === 'close-success') { cerrarSuccessModal(); return; }
            if (a === 'go-cart') { irAlCarritoDesdeModal(); return; }
            if (a === 'go-login') { redirigirLogin(); return; }
        }
        if (card) abrirModalDetalle(Number(card.dataset.productId));
        if (e.target.matches('[data-close-modal]')) hideModal(e.target.dataset.closeModal);
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            ['productModal', 'cartSuccessModal', 'customAlertModal'].forEach(hideModal);
        }
    });

    document.addEventListener('DOMContentLoaded', function () {
        const grid = document.getElementById('productGrid');
        if (grid) {
            productosCatalogoActual = normalizarProductosBD(window.products);
            const params = new URLSearchParams(window.location.search);
            const initialCategory = (params.get('categoria') || params.get('id_categoria') || 'todo').toLowerCase();
            const initialSearch = params.get('busqueda') || params.get('buscar') || params.get('q') || '';
            const search = document.getElementById('txtBuscar');
            const subcat = document.getElementById('subcategoriaFiltro');
            if (subcat) {
                subcat.addEventListener('change', function () { filtrarSubcategoria(this.value); });
                subcat.parentElement.style.display = (filtroCategoriaActual === 'maquillaje' ? 'flex' : 'none');
            }
            if (search && initialSearch) search.value = initialSearch;
            filtroCategoriaActual = initialCategory || 'todo';
            filtroBusquedaActual = initialSearch || '';
            fetch((contextPath || '') + '/api/usuario/sesion', { credentials: 'include' })
                .then(function (r) { return r.ok ? r.json() : null; })
                .then(function (d) {
                    if (d) {
                        usuarioLogueado = Boolean(d.autenticado === true);
                        const emSesion = (d.correo || (d.usuario && d.usuario.correo) || '').trim();
                        if (emSesion) { window.__bbUserEmail = emSesion; }
                        if (document.body) document.body.dataset.loggedIn = String(usuarioLogueado);
                    }
                    sincronizarFavoritosConSesion();
                })
                .catch(function () { sincronizarFavoritosConSesion(); });
            aplicarFiltrosCatalogo();
            actualizarContadorCarrito();
            document.querySelectorAll('.navbar-link[data-category]').forEach(link => {
                link.classList.toggle('active', link.dataset.category === filtroCategoriaActual);
            });
            search?.addEventListener('input', filtrarProductos);
        }
        const reviewComment = document.getElementById('productReviewComment');
        if (reviewComment) reviewComment.addEventListener('input', actualizarContadorComentario);
    });

    Object.assign(window, {
        verDetalleFragment,
        agregarProductoAlCarrito,
        filtrarSubcategoria,
        actualizarContadorCarrito,
        filtrarCategoria,
        filtrarProductos,
        toggleFavorito,
        abrirModalDetalle,
        cambiarCantidadModal,
        verificarAccesoCarrito,
        agregarDesdeModal,
        cerrarSuccessModal,
        irAlCarritoDesdeModal,
        mostrarAlertaPersonalizada,
        redirigirLogin,
        cerrarModalDetalle,
        cargarResenasProducto,
        establecerProductosCatalogo
    });
})();
