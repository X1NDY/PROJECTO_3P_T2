/* ==========================================================================
   PASO 1: CONFIGURACIÓN DE LA CONEXIÓN A SUPABASE
   Usamos la conexión compartida con Proveedores.
   ========================================================================== */
import { supabase as supabaseClient } from "./conexion.js";

const botonMenu = document.getElementById("alternarMenuProveedores");
const panelMenu = document.getElementById("panelMenuProveedores");

botonMenu.addEventListener("click", () => {
    const menuAbierto = panelMenu.classList.toggle("hidden") === false;
    botonMenu.setAttribute("aria-expanded", String(menuAbierto));
});

panelMenu.querySelectorAll("a").forEach(enlace => {
    enlace.addEventListener("click", () => {
        panelMenu.classList.add("hidden");
        botonMenu.setAttribute("aria-expanded", "false");
    });
});

let codigoEditando = null;
let guardando = false;
let proveedoresRegistrados = [];
const camposProveedor = ["empresa", "representante", "telefono", "direccion_empresa", "email"];

function cancelarEdicionProveedor() {
    document.getElementById("proveedorForm").reset();
    document.getElementById("imagen_url").value = "";
    codigoEditando = null;
    document.getElementById("tituloProveedor").textContent = "➕ Registrar Proveedor";
    document.getElementById("btnGuardar").textContent = "💾 Guardar Proveedor";
    document.getElementById("cancelarProveedor").hidden = true;
}

function editarProveedor(proveedor) {
    if (guardando) return;
    codigoEditando = proveedor.codigo;
    camposProveedor.forEach(campo => {
        document.getElementById(campo).value = proveedor[campo] ?? "";
    });
    document.getElementById("imagen_url").value = proveedor.imagen_url ?? "";
    document.getElementById("tituloProveedor").textContent = "✏️ Editar Proveedor";
    document.getElementById("btnGuardar").textContent = "Actualizar Proveedor";
    document.getElementById("cancelarProveedor").hidden = false;
    document.getElementById("proveedorForm").scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("empresa").focus();
}

/* ==========================================================================
   PASO 2: NOTIFICACIONES VISUALES NEÓN
   ========================================================================== */
function mostrarNotificacion(mensaje, tipo = "success") {
    const notificacion = document.createElement("div");
    const colorFondo = tipo === "success"
        ? "bg-emerald-950/90 border-emerald-500/50 text-emerald-300"
        : "bg-red-950/90 border-red-500/50 text-red-300";
    notificacion.className = `fixed bottom-5 left-5 right-5 md:left-auto md:max-w-md z-50 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur text-sm transition-all duration-300 ${colorFondo}`;
    notificacion.setAttribute("role", tipo === "success" ? "status" : "alert");
    // textContent muestra los datos como texto y evita interpretar código HTML.
    notificacion.textContent = mensaje;
    document.body.appendChild(notificacion);
    setTimeout(() => {
        notificacion.style.opacity = "0";
        setTimeout(() => notificacion.remove(), 300);
    }, 4000);
}

function confirmarEliminacionProveedor(proveedor) {
    const dialogo = document.createElement("dialog");
    dialogo.className = "m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-red-500/50 bg-slate-900 p-6 text-slate-200 shadow-2xl backdrop:bg-slate-950/75";
    dialogo.setAttribute("aria-labelledby", "tituloEliminarProveedor");
    dialogo.setAttribute("aria-describedby", "mensajeEliminarProveedor");
    dialogo.innerHTML = '<h2 id="tituloEliminarProveedor" class="mb-3 text-xl font-bold text-red-300">Eliminar proveedor</h2>' +
        '<p id="mensajeEliminarProveedor"></p>' +
        '<form method="dialog" class="mt-6 flex flex-wrap justify-end gap-3">' +
        '<button value="cancelar" autofocus class="rounded-lg bg-slate-700 px-4 py-2 hover:bg-slate-600">Cancelar</button>' +
        '<button value="eliminar" class="boton-eliminar">Eliminar</button>' +
        '</form>';
    dialogo.querySelector("#mensajeEliminarProveedor").textContent =
        '¿Deseas eliminar a ' + proveedor.empresa + ' (' + proveedor.codigo + ')?';

    document.body.appendChild(dialogo);
    dialogo.showModal();

    return new Promise(resolve => {
        dialogo.addEventListener("close", () => {
            const confirmado = dialogo.returnValue === "eliminar";
            dialogo.remove();
            resolve(confirmado);
        }, { once: true });
    });
}
//--------------------------------------------------------------------------
async function eliminarProveedor(proveedor) {
    if (guardando) return;
    guardando = true;
    document.getElementById("btnGuardar").disabled = true;
    document.getElementById("cancelarProveedor").disabled = true;
    try {
        if (!(await confirmarEliminacionProveedor(proveedor))) return;
        const { data, error } = await supabaseClient.from("proveedores")
            .delete().eq("codigo", proveedor.codigo).select("codigo");
        if (error) throw error;
        if (!data?.length) throw new Error("No se eliminó el registro. Actualiza el listado y verifica los permisos.");
        if (codigoEditando === proveedor.codigo) cancelarEdicionProveedor();
        mostrarNotificacion("Proveedor eliminado correctamente.");
        await cargarProveedores();
    } catch (error) {
        mostrarNotificacion("Error al eliminar: " + error.message, "error");
    } finally {
        guardando = false;
        document.getElementById("btnGuardar").disabled = false;
        document.getElementById("cancelarProveedor").disabled = false;
    }
}

/* ==========================================================================
   PASO 3: MOSTRAR EL PROVEEDORES (Leer / Consultar)
   Traemos los registros desde Supabase y dibujamos la tabla.
   ========================================================================== */
function mostrarEstadoTabla(mensaje, esError = false) {
    const tableBody = document.getElementById("proveedoresTableBody");
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 7;
    celda.className = `py-6 text-center ${esError ? "text-red-400" : "text-slate-400"}`;
    celda.textContent = mensaje;
    fila.appendChild(celda);
    tableBody.replaceChildren(fila);
}

function mostrarProveedores() {
    const texto = document.getElementById("buscarProveedores").value.trim().toLowerCase();
    const proveedores = proveedoresRegistrados.filter(proveedor =>
        [proveedor.empresa, proveedor.representante, proveedor.telefono, proveedor.direccion_empresa, proveedor.email].some(valor =>
            String(valor ?? "").toLowerCase().includes(texto))
    );
    document.getElementById("totalProveedores").textContent = texto
        ? `${proveedores.length} de ${proveedoresRegistrados.length} registros`
        : `${proveedores.length} registros`;
    if (proveedores.length === 0) {
        mostrarEstadoTabla(texto ? "No se encontró proveedor con esa búsqueda." : "No hay proveedores registrados.");
        return;
    }
    const tableBody = document.getElementById("proveedoresTableBody");
    tableBody.replaceChildren();
    proveedores.forEach(proveedor => {
        const fila = document.createElement("tr");
        fila.className = "border-b border-slate-800/60 hover:bg-slate-800/30 transition";
        const fotoCelda = document.createElement('td');
        fotoCelda.className = 'p-2';
        const foto = document.createElement('img');
        foto.src = proveedor.imagen_url || 'mercadito.jpg';
        foto.alt = `Logotipo de ${proveedor.empresa}`;
        foto.className = 'w-12 h-12 object-cover rounded-lg';
        fotoCelda.appendChild(foto);
        fila.appendChild(fotoCelda);
        const valores = [proveedor.empresa, proveedor.representante, proveedor.telefono, proveedor.direccion_empresa, proveedor.email];
        valores.forEach(valor => {
            const celda = document.createElement("td");
            celda.className = "py-3 px-3 text-slate-200 break-words max-w-xs";
            celda.textContent = valor;
            fila.appendChild(celda);
        });
        const acciones = document.createElement("td");
        acciones.className = "whitespace-nowrap";
        for (const [texto, clase, accion] of [
            ["✏️ Editar", "boton-editar", () => editarProveedor(proveedor)],
            ["🗑️ Eliminar", "boton-eliminar", () => eliminarProveedor(proveedor)]
        ]) {
            const boton = document.createElement("button");
            boton.type = "button";
            boton.className = clase;
            boton.textContent = texto;
            boton.addEventListener("click", async () => {
                if (guardando) return;
                boton.disabled = true;
                try { await accion(); } finally { boton.disabled = false; }
            });
            acciones.appendChild(boton);
        }
        fila.appendChild(acciones);
        tableBody.appendChild(fila);
    });
}

async function cargarProveedores() {
    mostrarEstadoTabla("Cargando proveedores desde Supabase...");
    const boton = document.getElementById("recargarProveedores");
    boton.disabled = true;
    const botonPdf = document.getElementById("descargarReportePdf");
    botonPdf.disabled = true;
    try {
        if (!supabaseClient) throw new Error("No se pudo cargar Supabase. Recarga la página.");
        const { data: proveedores, error } = await supabaseClient
            .from("proveedores")
            .select("codigo, empresa, representante, telefono, direccion_empresa, email, imagen_url")
            .order("empresa", { ascending: true });
        if (error) throw error;
        proveedoresRegistrados = proveedores || [];
        mostrarProveedores();
        botonPdf.disabled = false;
    } catch (error) {
        document.getElementById("totalProveedores").textContent = "Sin conexión";
        mostrarEstadoTabla("No se pudo cargar los proveedores. Pulsa Actualizar para reintentar.", true);
        mostrarNotificacion("Error al cargar: " + error.message, "error");
    } finally {
        boton.disabled = false;
    }
}

/* ==========================================================================
   PASO 4: REGISTRAR PROVEEDORES (Crear)
   La identidad se guarda como texto para conservar ceros iniciales.
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
    let exportandoPdf = false;
    const botonPdf = document.getElementById("descargarReportePdf");
    botonPdf.addEventListener("click", async () => {
        if (botonPdf.hidden || exportandoPdf) return;
        exportandoPdf = true;
        try {
            await descargarTablaPdf({
                titulo: "Proveedores",
                archivo: "proveedores",
                columnas: ["Empresa", "Representante", "Teléfono", "Dirección", "Correo"],
                filas: proveedoresRegistrados.map(registro => [registro.empresa, registro.representante, registro.telefono, registro.direccion_empresa, registro.email]),
                mensajeVacio: "No hay proveedores registrados."
            });
        } catch (error) {
            console.error("Error al generar el PDF:", error);
            mostrarNotificacion("No se pudo generar el PDF. Intenta de nuevo.", "error");
        } finally {
            exportandoPdf = false;
        }
    });
    const formulario = document.getElementById("proveedorForm");
    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();
        const boton = document.getElementById("btnGuardar");
        if (guardando || !formulario.reportValidity()) return;
        const proveedor = {};
        for (const campo of camposProveedor) {
            const input = document.getElementById(campo);
            proveedor[campo] = input.value.trim();
            if (!proveedor[campo]) {
                mostrarNotificacion("Completa todos los campos sin usar solamente espacios.", "error");
                input.focus();
                return;
            }
        }
        proveedor.imagen_url = document.getElementById("imagen_url").value.trim() || null;
        guardando = true;
        boton.disabled = true;
        document.getElementById("cancelarProveedor").disabled = true;
        boton.textContent = "Guardando...";
        try {
            if (!supabaseClient) throw new Error("No se pudo cargar Supabase. Recarga la página.");
            const editando = codigoEditando !== null;
            const consulta = editando
                ? supabaseClient.from("proveedores").update(proveedor).eq("codigo", codigoEditando).select("codigo")
                : supabaseClient.from("proveedores").insert([proveedor]).select("codigo");
            const { data, error } = await consulta;
            if (error) throw error;
            if (!data?.length) throw new Error("No se guardó el proveedor. Actualiza la página y verifica los permisos.");
            cancelarEdicionProveedor();
            mostrarNotificacion(editando ? "Proveedor actualizado correctamente." : "Proveedor registrado correctamente.");
            await cargarProveedores();
        } catch (error) {
            mostrarNotificacion("Error al guardar: " + error.message, "error");
        } finally {
            guardando = false;
            document.getElementById("btnGuardar").disabled = false;
            document.getElementById("cancelarProveedor").disabled = false;
            document.getElementById("btnGuardar").textContent = codigoEditando === null ? "💾 Guardar Proveedor" : "Actualizar Proveedor";
        }
    });

    document.getElementById("buscarProveedores").addEventListener("input", mostrarProveedores);

    // PASO 5: Carga inicial y actualización manual del listado.
    document.getElementById("recargarProveedores").addEventListener("click", cargarProveedores);
    document.getElementById("cancelarProveedor").addEventListener("click", () => {
        if (!guardando) cancelarEdicionProveedor();
    });
    cargarProveedores();
});
