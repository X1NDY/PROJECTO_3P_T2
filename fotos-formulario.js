// Las fotos elegidas en el equipo se reducen y se guardan en imagen_url como imagen JPEG.
// También se admite pegar un enlace HTTPS público en el mismo campo.
document.addEventListener('DOMContentLoaded',()=>{
  const selector=document.querySelector('[data-foto-archivo]');
  const campo=document.getElementById('imagen_url');
  const vista=document.querySelector('[data-foto-vista]');
  if(!selector||!campo||!vista)return;
  const mostrar=()=>{const valor=campo.value.trim();vista.classList.toggle('hidden',!valor);if(valor)vista.src=valor};
  campo.addEventListener('input',mostrar);
  selector.addEventListener('change',async()=>{
    const archivo=selector.files?.[0];if(!archivo)return;
    if(!archivo.type.startsWith('image/')){selector.value='';const aviso=document.createElement('p');aviso.className='text-red-300 text-sm mt-2';aviso.textContent='Selecciona una imagen válida.';selector.after(aviso);setTimeout(()=>aviso.remove(),5000);return}
    try{
      const original=await createImageBitmap(archivo);
      const escala=Math.min(1,640/Math.max(original.width,original.height));
      const lienzo=document.createElement('canvas');lienzo.width=Math.max(1,Math.round(original.width*escala));lienzo.height=Math.max(1,Math.round(original.height*escala));
      lienzo.getContext('2d').drawImage(original,0,0,lienzo.width,lienzo.height);original.close();
      const imagen=lienzo.toDataURL('image/jpeg',.72);
      if(imagen.length>350000)throw Error('La imagen es demasiado grande; utiliza una foto menor.');
      campo.value=imagen;mostrar();
    }catch(error){const aviso=document.createElement('p');aviso.className='text-red-300 text-sm mt-2';aviso.textContent=error.message||'No se pudo preparar la imagen.';selector.after(aviso);setTimeout(()=>aviso.remove(),5000);selector.value=''}
  });
  mostrar();
});
