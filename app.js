/* ==========================================================================
   PASO 1: CONFIGURACIÓN DE LA CONEXIÓN A SUPABASE
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
const formulario = document.getElementById("productForm");
// Inicio también carga este archivo, pero no contiene el formulario de inventario.
if (!formulario) return;

const botonGuardar = formulario.querySelector('button[type="submit"]');
const botonCancelar = document.getElementById("cancelarEdicion");
const campoImagen = document.getElementById("imagen_url");
const campoBusqueda = document.getElementById("buscarInventario");
const conteoInventario = document.getElementById("conteoInventario");
const botonPdf = document.getElementById("descargarInventarioPdf");
let productosInventario = null;
let exportandoPdf = false;
let codigoProductoEditando = null;
let guardando = false;

const SUPABASE_URL = "https://nakggxqpmnyiufhtwscn.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_jdbt3wTQ1HiNcYjDcYzerQ_xLmvNN9P";

// Iniciamos el cliente de Supabase para conectar la web con la nube
const supabaseClient = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;
const tokenInventario = () => localStorage.getItem('sesion_usuarios') || sessionStorage.getItem('sesion_usuarios');
let puedeGestionarInventario = false;
async function verificarRolInventario() {
    const { data, error } = await supabaseClient.rpc('mi_perfil_sistema', { p_token: tokenInventario() });
    if (error || !data?.rol) throw new Error('No se pudo verificar la sesión.');
    puedeGestionarInventario = ['administrador', 'empleado'].includes(data.rol.trim().toLowerCase());
    formulario.closest('section').hidden = !puedeGestionarInventario;
    document.querySelector('th:last-child').hidden = !puedeGestionarInventario;
    if (!puedeGestionarInventario) formulario.closest('main').querySelector('section:last-child').classList.add('lg:col-span-3');
}

function mostrarNotificacion(mensaje, tipo = "success") {
    const aviso = document.createElement("div");
    aviso.className = `fixed bottom-5 left-5 right-5 md:left-auto md:max-w-md z-50 px-4 py-3 rounded-xl border shadow-2xl ${tipo === "success" ? "bg-emerald-950 text-emerald-300 border-emerald-500" : "bg-red-950 text-red-300 border-red-500"}`;
    aviso.setAttribute("role", tipo === "success" ? "status" : "alert");
    aviso.textContent = mensaje;
    document.body.appendChild(aviso);
    setTimeout(() => aviso.remove(), 4000);
}

function confirmarEliminarProducto() {
    return new Promise(resolve => {
        const dialogo = document.createElement('dialog');
        dialogo.className = 'm-auto rounded-xl border border-red-500/40 bg-slate-900 p-6 text-slate-100 shadow-2xl backdrop:bg-slate-950/70';
        const texto = document.createElement('p');
        texto.textContent = '¿Deseas eliminar este producto?';
        const cancelar = document.createElement('button');
        cancelar.textContent = 'Cancelar';
        cancelar.className = 'mt-5 mr-3 rounded-lg bg-slate-700 px-4 py-2';
        const eliminar = document.createElement('button');
        eliminar.textContent = 'Eliminar';
        eliminar.className = 'rounded-lg bg-red-600 px-4 py-2';
        cancelar.onclick = () => dialogo.close('cancelar');
        eliminar.onclick = () => dialogo.close('eliminar');
        dialogo.append(texto, cancelar, eliminar);
        dialogo.addEventListener('close', () => { resolve(dialogo.returnValue === 'eliminar'); dialogo.remove(); }, { once: true });
        document.body.appendChild(dialogo);
        dialogo.showModal();
    });
}

function mostrarEstado(mensaje) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 4;
    celda.className = "py-4 text-center text-slate-400";
    celda.textContent = mensaje;
    fila.appendChild(celda);
    document.getElementById("productTableBody").replaceChildren(fila);
}

async function cargarInventario() {
    productosInventario = null;
    conteoInventario.textContent = "";
    botonPdf.disabled = true;
    mostrarEstado("Cargando inventario...");
    try {
        if (!supabaseClient) throw new Error("No se pudo cargar Supabase. Recarga la página.");
        const { data, error } = await supabaseClient.rpc('listar_inventario_sistema', { p_token: tokenInventario() });
        if (error) throw error;
        productosInventario = data ?? [];
        botonPdf.disabled = exportandoPdf;
        mostrarInventario();
    } catch (error) {
        mostrarEstado(error.code === "PGRST205"
            ? "Falta crear la tabla inventario en Supabase. Ejecuta el archivo inventario.sql."
            : "No se pudo cargar el inventario. Recarga la página para reintentar.");
        mostrarNotificacion('No se pudo consultar el inventario. Comprueba la configuración en Supabase.', "error");
    }
}

function normalizarBusqueda(valor) {
    return valor.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

function mostrarInventario() {
    if (productosInventario === null) return;
    const total = productosInventario.length;
    const consulta = normalizarBusqueda(campoBusqueda.value);
    const resultados = productosInventario.filter(producto =>
        normalizarBusqueda(producto.nombre).includes(consulta) || String(producto.codigo).includes(consulta)
    );
    conteoInventario.textContent = consulta
        ? `${resultados.length} de ${total} productos`
        : `${total} ${total === 1 ? "producto registrado" : "productos registrados"}`;
    if (resultados.length === 0) {
        mostrarEstado(total === 0 ? "No hay productos registrados." : "No se encontraron productos con esa búsqueda.");
        return;
    }
    const tabla = document.getElementById("productTableBody");
    tabla.replaceChildren();
    resultados.forEach(producto => {
        const fila = document.createElement("tr");
        fila.className = "border-b border-slate-800/60 hover:bg-slate-800/30";
        for (const valor of [producto.nombre, producto.cantidad, `L${Number(producto.precio).toFixed(2)}`]) {
            const celda = document.createElement("td");
            celda.className = "py-3 px-2 text-slate-200 break-words";
            celda.textContent = valor;
            fila.appendChild(celda);
        }
        const miniatura = document.createElement('img');
        miniatura.src = producto.imagen_url || 'mercadito.jpg';
        miniatura.alt = `Foto de ${producto.nombre}`;
        miniatura.className = 'w-12 h-12 object-cover rounded-lg mb-1';
        fila.firstChild.prepend(miniatura);
        const acciones = document.createElement("td");
        acciones.className = "py-3 px-2 text-center space-x-2";
        acciones.hidden = !puedeGestionarInventario;
        for (const [texto, accion] of puedeGestionarInventario ? [
            ["Editar", () => prepararEdicion(producto)],
            ["Eliminar", () => eliminarProducto(producto.codigo)]
        ] : []) {
            const boton = document.createElement("button");
            boton.type = "button";
            boton.textContent = texto;
            boton.className = "text-xs text-sky-300 border border-sky-500/30 px-2 py-1 rounded";
            boton.addEventListener("click", async () => {
                if (guardando) return;
                boton.disabled = true;
                try { await accion(); } finally { boton.disabled = false; }
            });
            acciones.appendChild(boton);
        }
        fila.appendChild(acciones);
        tabla.appendChild(fila);
    });
}

async function descargarInventarioPdf() {
    if (!productosInventario || exportandoPdf) return;
    const productos = productosInventario;
    exportandoPdf = true;
    botonPdf.disabled = true;
    try {
        await descargarTablaPdf({
            titulo: "Inventario",
            archivo: "inventario",
            columnas: ["Código", "Producto", "Cantidad", "Precio unitario"],
            filas: productos.map(producto => [producto.codigo, producto.nombre, producto.cantidad, `L ${Number(producto.precio).toFixed(2)}`]),
            mensajeVacio: "No hay productos registrados.",
            estilosColumnas: { 2: { halign: "right" }, 3: { halign: "right" } }
        });
    } catch (error) {
        console.error("Error al exportar inventario:", error);
        mostrarNotificacion("No se pudo generar el PDF del inventario. Recarga la página e inténtalo de nuevo.", "error");
    } finally {
        exportandoPdf = false;
        botonPdf.disabled = productosInventario === null;
    }
}

function cancelarEdicion() {
    codigoProductoEditando = null;
    formulario.reset();
    campoImagen.dispatchEvent(new Event("input"));
    botonGuardar.textContent = "Guardar Producto";
    botonCancelar.hidden = true;
}

function prepararEdicion(producto) {
    codigoProductoEditando = producto.codigo;
    for (const campo of ["nombre", "cantidad", "precio", "descripcion", "imagen_url"]) {
        document.getElementById(campo).value = producto[campo] ?? "";
    }
    formulario.querySelector("[data-foto-archivo]").value = "";
    campoImagen.dispatchEvent(new Event("input"));
    botonGuardar.textContent = "Actualizar Producto";
    botonCancelar.hidden = false;
    document.getElementById("nombre").focus();
    formulario.scrollIntoView({ behavior: "smooth", block: "start" });
}

formulario.addEventListener("submit", async evento => {
    evento.preventDefault();
    if (guardando || !puedeGestionarInventario || !formulario.reportValidity()) return;
    const nombre = document.getElementById("nombre").value.trim();
    const cantidad = Number(document.getElementById("cantidad").value);
    const precio = Number(document.getElementById("precio").value);
    if (!nombre || !Number.isSafeInteger(cantidad) || cantidad < 0 || cantidad > 2147483647 || !Number.isFinite(precio) || precio < 0 || precio > 99999999.99) {
        mostrarNotificacion("Ingresa un nombre, una cantidad entre 0 y 2147483647 y un precio entre 0 y 99999999.99.", "error");
        return;
    }
    guardando = true;
    botonGuardar.disabled = true;
    botonCancelar.disabled = true;
    botonGuardar.textContent = "Guardando...";
    try {
        if (!supabaseClient) throw new Error("No se pudo cargar Supabase. Recarga la página.");
        const producto = { nombre, cantidad, precio, descripcion: document.getElementById("descripcion").value.trim(), imagen_url: campoImagen.value.trim() || null };
        const { data, error } = await supabaseClient.rpc('guardar_inventario_sistema', {
            p_token: tokenInventario(), p_codigo: codigoProductoEditando,
            p_nombre: producto.nombre, p_cantidad: producto.cantidad, p_precio: producto.precio,
            p_descripcion: producto.descripcion, p_imagen_url: producto.imagen_url
        });
        if (error) throw error;
        if (data == null) throw new Error("No se guardó el producto.");
        cancelarEdicion();
        mostrarNotificacion("Producto guardado correctamente.");
        await cargarInventario();
    } catch (error) {
        console.error('Error al guardar inventario:', error);
        mostrarNotificacion('No se pudo guardar el producto. Ejecuta supabase_inventario_roles.sql en Supabase y vuelve a intentar.', "error");
    } finally {
        guardando = false;
        botonGuardar.disabled = false;
        botonCancelar.disabled = false;
        botonGuardar.textContent = codigoProductoEditando === null ? "Guardar Producto" : "Actualizar Producto";
    }
});

async function eliminarProducto(codigo) {
    if (guardando || !puedeGestionarInventario || !(await confirmarEliminarProducto())) return;
    guardando = true;
    botonGuardar.disabled = true;
    botonCancelar.disabled = true;
    try {
        const { data, error } = await supabaseClient.rpc('eliminar_inventario_sistema', { p_token: tokenInventario(), p_codigo: codigo });
        if (error) throw error;
        if (data == null) throw new Error("No se eliminó el producto.");
        if (codigoProductoEditando === codigo) cancelarEdicion();
        mostrarNotificacion("Producto eliminado correctamente.");
        await cargarInventario();
    } catch (error) {
        console.error('Error al eliminar inventario:', error);
        mostrarNotificacion('No se pudo eliminar el producto. Comprueba que tu sesión sigue activa.', "error");
    } finally {
        guardando = false;
        botonGuardar.disabled = false;
        botonCancelar.disabled = false;
    }
}

botonCancelar.addEventListener("click", cancelarEdicion);
botonPdf.addEventListener("click", descargarInventarioPdf);
campoBusqueda.addEventListener("input", mostrarInventario);
verificarRolInventario().then(cargarInventario).catch(error => mostrarNotificacion(error.message, 'error'));
});
