const dbServicios = window.supabase.createClient(
    'https://nakggxqpmnyiufhtwscn.supabase.co',
    'sb_publishable_jdbt3wTQ1HiNcYjDcYzerQ_xLmvNN9P'
);
const campo = id => document.getElementById(id);
const formulario = campo('form');
const lista = campo('lista');
let servicioEditando = null;
let guardando = false;

function llamarServicios(funcion, datos = {}) {
    const token = sessionStorage.getItem('sesion_usuarios') || localStorage.getItem('sesion_usuarios');
    return dbServicios.rpc(funcion, { p_token: token, ...datos });
}

function aviso(mensaje, error = false) {
    campo('aviso').textContent = mensaje;
    campo('aviso').className = error ? 'my-4 text-red-300' : 'my-4 text-emerald-300';
}

function cancelarEdicion() {
    formulario.reset();
    campo('imagen_url').dispatchEvent(new Event('input'));
    servicioEditando = null;
    campo('titulo').textContent = 'Nuevo servicio';
    campo('cancelar').classList.add('hidden');
}

function editar(servicio) {
    if (guardando) return;
    servicioEditando = servicio.id;
    for (const nombre of ['nombre', 'descripcion', 'categoria', 'precio', 'imagen_url', 'orden']) {
        campo(nombre).value = servicio[nombre] ?? '';
    }
    campo('imagen_archivo').value = '';
    campo('imagen_url').dispatchEvent(new Event('input'));
    campo('activo').checked = servicio.activo;
    campo('titulo').textContent = 'Editar servicio';
    campo('cancelar').classList.remove('hidden');
    campo('nombre').focus();
}

function filaServicio(servicio) {
    const fila = document.createElement('tr');
    fila.className = 'border-b border-slate-800';
    const foto = fila.insertCell();
    foto.className = 'p-2';
    foto.textContent = 'Sin imagen';
    if (servicio.imagen_url) {
        const miniatura = document.createElement('img');
        miniatura.alt = `Imagen de ${servicio.nombre}`;
        miniatura.className = 'h-12 w-12 rounded-lg object-cover';
        miniatura.loading = 'lazy';
        miniatura.addEventListener('error', () => { foto.textContent = 'Imagen no disponible'; }, { once: true });
        miniatura.src = servicio.imagen_url;
        foto.replaceChildren(miniatura);
    }
    for (const texto of [servicio.nombre, servicio.categoria, servicio.activo ? 'Visible' : 'Oculto']) {
        const celda = fila.insertCell();
        celda.className = 'p-2';
        celda.textContent = texto;
    }
    const acciones = fila.insertCell();
    acciones.className = 'p-2';
    for (const [texto, estilo, accion] of [
        ['Editar', 'text-sky-300 mr-3', () => editar(servicio)],
        ['Eliminar', 'text-red-300', () => eliminar(servicio.id)]
    ]) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = estilo;
        boton.textContent = texto;
        boton.addEventListener('click', accion);
        acciones.appendChild(boton);
    }
    return fila;
}

function estadoLista(mensaje) {
    lista.replaceChildren();
    const celda = lista.insertRow().insertCell();
    celda.colSpan = 5;
    celda.className = 'p-2 text-slate-400';
    celda.textContent = mensaje;
}

async function cargar() {
    const { data, error } = await llamarServicios('listar_servicios_sistema');
    if (error) {
        console.error('Servicios:', error);
        estadoLista(error.code === 'PGRST202'
            ? 'Falta instalar las funciones de Servicios en Supabase. Ejecuta supabase_servicios.sql en el SQL Editor.'
            : 'No se pudo consultar la lista de servicios.');
    } else if (data.length) {
        lista.replaceChildren(...data.map(filaServicio));
    } else {
        estadoLista('No hay servicios registrados.');
    }
}

async function modificar(funcion, datos, alCompletar) {
    guardando = true;
    const controles = [...formulario.elements];
    controles.forEach(control => { control.disabled = true; });
    try {
        const { data, error } = await llamarServicios(funcion, datos);
        if (error || data == null) throw error ?? new Error('Operación sin resultado');
        alCompletar();
        await cargar();
    } catch (error) {
        console.error('Servicios:', error);
        aviso(error.code === 'PGRST202'
            ? 'Falta instalar las funciones de Servicios en Supabase. Ejecuta supabase_servicios.sql en el SQL Editor.'
            : 'No se pudo completar la operación. Comprueba tu sesión y los datos del servicio.', true);
    } finally {
        controles.forEach(control => { control.disabled = false; });
        guardando = false;
    }
}

async function eliminar(id) {
    if (guardando || !confirm('¿Eliminar este servicio?')) return;
    await modificar('eliminar_servicio_sistema', { p_id: id }, () => {
        if (servicioEditando === id) cancelarEdicion();
        aviso('Servicio eliminado.');
    });
}

formulario.addEventListener('submit', async evento => {
    evento.preventDefault();
    if (guardando) return;
    const nombre = campo('nombre').value.trim();
    if (!nombre) {
        aviso('Ingresa el nombre del servicio.', true);
        campo('nombre').focus();
        return;
    }
    const id = servicioEditando;
    const precio = campo('precio');
    await modificar('guardar_servicio_sistema', {
        p_id: id,
        p_nombre: nombre,
        p_descripcion: campo('descripcion').value.trim(),
        p_categoria: campo('categoria').value.trim(),
        p_precio: precio.value === '' ? null : precio.valueAsNumber,
        p_imagen_url: campo('imagen_url').value.trim(),
        p_activo: campo('activo').checked,
        p_orden: campo('orden').valueAsNumber
    }, () => {
        cancelarEdicion();
        aviso(id === null ? 'Servicio creado.' : 'Servicio actualizado.');
    });
});
campo('cancelar').addEventListener('click', cancelarEdicion);
estadoLista('Cargando servicios...');
cargar();
