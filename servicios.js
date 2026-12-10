// El catálogo público consulta exclusivamente la vista comercial del inventario.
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
    const descripcion=document.createElement('p');descripcion.className='text-slate-600 mt-2 min-h-12';descripcion.textContent=producto.descripcion||'Disponible en nuestro mercadito.';
    const precio=document.createElement('strong');precio.className='block text-[#1f6f4a] mt-4';precio.textContent=`L ${Number(producto.precio).toFixed(2)}`;
    const consulta=document.createElement('a');consulta.href='contacto.html';consulta.className='btn inline-block mt-4';consulta.textContent='Consultar producto';
    contenido.append(nombre,descripcion,precio,consulta);articulo.append(imagen,contenido);return articulo;
}
async function cargarCatalogo(){
    try{
        if(!clienteCatalogo)throw Error('Sin conexión');
        const {data,error}=await clienteCatalogo.from('catalogo_inventario').select('codigo,nombre,descripcion,precio,imagen_url').order('codigo',{ascending:false});
        if(error)throw error;
        catalogo.replaceChildren(...(data||[]).map(tarjeta));
        estado.textContent=data?.length?'Consulta nuestros productos disponibles.':'Todavía no hay productos disponibles.';
    }catch(error){console.error('Catálogo:',error);estado.textContent='No se pudo cargar el catálogo. Inténtalo más tarde.'}
}
cargarCatalogo();
