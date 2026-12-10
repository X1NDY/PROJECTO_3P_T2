// El nombre público se obtiene de una sesión validada; nunca se toma del almacenamiento sin comprobarla.
document.addEventListener('DOMContentLoaded', async () => {
    const enlace = document.querySelector('a[href="login.html"]');
    const token = localStorage.getItem('sesion_usuarios') || sessionStorage.getItem('sesion_usuarios');
    if (!enlace || !token || !window.supabase) return;
    try {
        const cliente = window.supabase.createClient('https://nakggxqpmnyiufhtwscn.supabase.co','sb_publishable_jdbt3wTQ1HiNcYjDcYzerQ_xLmvNN9P');
        const {data,error} = await cliente.rpc('mi_perfil_sistema',{p_token:token});
        if (error || !data?.nombre) return;
        enlace.textContent = data.nombre;
        enlace.href = 'gestion.html';
        enlace.setAttribute('aria-label', `Ir al panel de ${data.nombre}`);
    } catch (error) { console.error('No se pudo consultar la sesión pública:',error); }
});
