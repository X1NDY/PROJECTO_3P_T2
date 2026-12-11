// El catálogo público muestra los servicios activos.
const clienteCatalogo=window.supabase?.createClient('https://nakggxqpmnyiufhtwscn.supabase.co','sb_publishable_jdbt3wTQ1HiNcYjDcYzerQ_xLmvNN9P');
const catalogo=document.getElementById('catalogo'),estado=document.getElementById('estado');
function tarjeta(producto){
    const articulo=document.createElement('article');
    articulo.className='card rounded-2xl overflow-hidden';
    const imagen=document.createElement('img');
    imagen.src=producto.imagen_url||'mercadito.jpg';
    imagen.alt=`Foto de ${producto.nombre}`;
    imagen.loading='lazy';imagen.className='w-full h-48 object-cover';
    imagen.onerror=()=>{imagen.onerror=null;imagen.src='mercadito.jpg'};
    const contenido=document.createElement('div');contenido.className='p-5';
    const nombre=document.createElement('h2');nombre.className='font-black text-xl';nombre.textContent=producto.nombre;
    const categoria=document.createElement('p');categoria.className='text-sm text-[#1f6f4a]';categoria.textContent=producto.categoria;
    const descripcion=document.createElement('p');descripcion.className='text-slate-600 mt-2';descripcion.textContent=producto.descripcion;
    const precio=document.createElement('strong');precio.className='block text-[#1f6f4a] mt-4';precio.textContent=producto.precio == null ? 'Precio a consultar' : `L ${Number(producto.precio).toFixed(2)}`;
    const consulta=document.createElement('a');consulta.href='contacto.html';consulta.className='btn inline-block mt-4';consulta.textContent='Consultar servicio';
    contenido.append(categoria,nombre,descripcion,precio,consulta);articulo.append(imagen,contenido);return articulo;
}
async function cargarCatalogo(){
    try{
        if(!clienteCatalogo)throw Error('Sin conexión');
        const {data,error}=await clienteCatalogo.from('servicios')
            .select('nombre,descripcion,categoria,precio,imagen_url')
            .eq('activo',true).order('orden').order('id');
        if(error)throw error;
        catalogo.replaceChildren(...(data||[]).map(tarjeta));
        estado.textContent=data?.length?'':'Todavía no hay servicios disponibles.';
    }catch(error){console.error('Catálogo:',error);estado.textContent='No se pudo cargar el catálogo. Inténtalo más tarde.'}
}
cargarCatalogo();
