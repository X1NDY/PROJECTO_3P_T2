// Destacados del inicio: la misma vista pública que alimenta el catálogo.
document.addEventListener('DOMContentLoaded',async()=>{
  const main=document.querySelector('main');if(!main||!window.supabase)return;
  const seccion=document.createElement('section');seccion.className='max-w-6xl mx-auto px-4 pb-16';
  const titulo=document.createElement('h2');titulo.className='text-3xl font-black mb-6';titulo.textContent='Productos del mercadito';
  const cuadrícula=document.createElement('div');cuadrícula.className='grid sm:grid-cols-2 lg:grid-cols-3 gap-5';
  seccion.append(titulo,cuadrícula);[...main.querySelectorAll('section')].find(x=>x.className.includes('bg-[#1f6f4a]'))?.before(seccion);
  if(!seccion.isConnected)main.appendChild(seccion);
  const cliente=window.supabase.createClient('https://nakggxqpmnyiufhtwscn.supabase.co','sb_publishable_jdbt3wTQ1HiNcYjDcYzerQ_xLmvNN9P');
  const {data,error}=await cliente.from('catalogo_inventario').select('codigo,nombre,descripcion,precio,imagen_url').order('codigo',{ascending:false}).limit(6);
  if(error){console.error('Inicio productos:',error);seccion.remove();return}
  for(const producto of data||[]){const tarjeta=document.createElement('article');tarjeta.className='card rounded-2xl overflow-hidden';const imagen=document.createElement('img');imagen.src=producto.imagen_url||'mercadito.jpg';imagen.alt=`Foto de ${producto.nombre}`;imagen.className='w-full h-44 object-cover';imagen.onerror=()=>{imagen.onerror=null;imagen.src='mercadito.jpg'};const cuerpo=document.createElement('div');cuerpo.className='p-5';const nombre=document.createElement('h3');nombre.className='font-black text-xl';nombre.textContent=producto.nombre;const descripcion=document.createElement('p');descripcion.className='text-slate-600 mt-2';descripcion.textContent=producto.descripcion||'Disponible en el mercadito.';const precio=document.createElement('strong');precio.className='text-[#1f6f4a] block mt-4';precio.textContent=`L ${Number(producto.precio).toFixed(2)}`;const enlace=document.createElement('a');enlace.href='servicios.html';enlace.className='text-[#1f6f4a] font-bold block mt-3';enlace.textContent='Ver catálogo →';cuerpo.append(nombre,descripcion,precio,enlace);tarjeta.append(imagen,cuerpo);cuadrícula.appendChild(tarjeta)}
  if(!cuadrícula.children.length)seccion.remove();
});
