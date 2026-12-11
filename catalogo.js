const clienteCatalogoProductos = window.supabase?.createClient(
    'https://nakggxqpmnyiufhtwscn.supabase.co',
    'sb_publishable_jdbt3wTQ1HiNcYjDcYzerQ_xLmvNN9P'
);
const listaProductos = document.getElementById('productos');
const estadoCatalogo = document.getElementById('estado');
const formatoPrecio = new Intl.NumberFormat('es-HN', { style: 'currency', currency: 'HNL' });

function tarjetaProducto(producto) {
    const tarjeta = document.createElement('article');
    tarjeta.className = 'overflow-hidden rounded-2xl border border-[#eadfca] bg-[#fffdf6] shadow-sm';

    const imagen = document.createElement('img');
    imagen.className = 'h-48 w-full object-cover';
    imagen.alt = producto.imagen_url ? producto.nombre : '';
    imagen.loading = 'lazy';
    imagen.addEventListener('error', () => {
        imagen.alt = '';
        imagen.src = 'mercadito.jpg';
    }, { once: true });
    imagen.src = producto.imagen_url || 'mercadito.jpg';

    const contenido = document.createElement('div');
    contenido.className = 'p-5';
    const nombre = document.createElement('h2');
    nombre.className = 'text-xl font-black';
    nombre.textContent = producto.nombre;
    const descripcion = document.createElement('p');
    descripcion.className = 'mt-2 text-slate-600';
    descripcion.textContent = producto.descripcion;
    const precio = document.createElement('strong');
    precio.className = 'mt-4 block text-[#1f6f4a]';
    precio.textContent = formatoPrecio.format(producto.precio);
    contenido.append(nombre, descripcion, precio);
    tarjeta.append(imagen, contenido);
    return tarjeta;
}

async function cargarProductos() {
    let ultimoCodigo = null;
    try {
        if (!clienteCatalogoProductos) throw new Error('Supabase no está disponible');
        while (true) {
            let consulta = clienteCatalogoProductos.from('catalogo_inventario')
                .select('codigo,nombre,descripcion,precio,imagen_url')
                .order('codigo', { ascending: false }).limit(100);
            if (ultimoCodigo !== null) consulta = consulta.lt('codigo', ultimoCodigo);
            const { data, error } = await consulta;
            if (error) throw error;
            if (!data.length) break;
            listaProductos.append(...data.map(tarjetaProducto));
            ultimoCodigo = data[data.length - 1].codigo;
        }
        estadoCatalogo.textContent = listaProductos.children.length ? '' : 'Aún no hay productos disponibles.';
    } catch (error) {
        console.error('Catálogo de productos:', error);
        estadoCatalogo.textContent = listaProductos.children.length
            ? 'No se pudieron cargar todos los productos. Recarga la página para reintentar.'
            : 'No se pudo cargar el catálogo. Recarga la página para reintentar.';
    }
}

cargarProductos();
