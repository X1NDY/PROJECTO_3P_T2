(() => {
    document.documentElement.style.visibility = "hidden";
    let cerrandoSesion = false;
    const crearCliente = () => window.supabase.createClient(
        "https://nakggxqpmnyiufhtwscn.supabase.co",
        "sb_publishable_jdbt3wTQ1HiNcYjDcYzerQ_xLmvNN9P"
    );
    const irAlLogin = () => {
        localStorage.removeItem("sesion_usuarios");
        sessionStorage.removeItem("sesion_usuarios");
        window.location.replace("login.html");
    };
    async function validarSesion() {
        if (cerrandoSesion) return;
        try {
            const token = sessionStorage.getItem("sesion_usuarios")
                || localStorage.getItem("sesion_usuarios");
            if (!token) return irAlLogin();
            const cliente = crearCliente();
            const { data, error } = await cliente.rpc("validar_sesion_usuario", {
                p_token: token
            });
            if (error || data !== true) return irAlLogin();
            const { data: perfil, error: errorPerfil } = await cliente.rpc("mi_perfil_sistema", { p_token: token });
            if (errorPerfil || !perfil?.rol) return irAlLogin();
            document.querySelectorAll('[data-admin-only], a[href="usuarios.html"]').forEach(elemento => {
                elemento.hidden = perfil.rol !== 'administrador';
            });
            const paginaAdministrador = ['/usuarios.html', '/personal.html', '/proveedores.html'];
            if (paginaAdministrador.some(pagina => location.pathname.endsWith(pagina)) && perfil.rol !== 'administrador') {
                window.location.replace('gestion.html');
                return;
            }
            if (location.pathname.endsWith('/servicios-admin.html')
                && !['administrador', 'empleado'].includes(perfil.rol.trim().toLowerCase())) {
                window.location.replace('gestion.html');
                return;
            }
            construirPanel(perfil);
            if (!cerrandoSesion) document.documentElement.style.visibility = "visible";
        } catch (error) {
            console.error("No se pudo validar la sesión:", error);
            irAlLogin();
        }
    }
    function construirPanel(perfil) {
        if (document.getElementById('panelCompartido')) return;
        const anterior = document.querySelector('aside');
        const panel = document.createElement('aside');
        panel.id = 'panelCompartido';
        panel.className = anterior?.className || 'w-full md:w-64 shrink-0';
        panel.style.backgroundColor = '#0f172a';
        panel.style.borderRight = '1px solid rgba(56,189,248,.2)';
        panel.classList.add('p-4');
        const titulo = document.createElement('h1');
        titulo.className = 'text-sky-400 text-lg font-bold mb-8';
        titulo.textContent = '🚀 Traductores e Intérpretes II';
        const identidad = document.createElement('p');
        identidad.className = 'text-sm text-slate-300 mb-6 break-words';
        identidad.textContent = `${perfil.nombre} · ${perfil.rol === 'administrador' ? 'Administrador' : 'Empleado'}`;
        const fotoPerfil = document.createElement('img');
        fotoPerfil.src = perfil.imagen_url || 'mercadito-logo.ico';
        fotoPerfil.alt = `Foto de ${perfil.nombre}`;
        fotoPerfil.className = 'w-14 h-14 rounded-full object-cover border border-sky-500/40 mb-3';
        fotoPerfil.onerror = () => { fotoPerfil.onerror = null; fotoPerfil.src = 'mercadito-logo.ico'; };
        const menu = document.createElement('nav');
        menu.className = 'flex flex-col gap-2';
        const enlaces = [['🏠 Inicio del panel','gestion.html'],['📦 Inventario','inventario.html'],['🛍️ Servicios','servicios-admin.html'],...(perfil.rol === 'administrador' ? [['👥 Personal','personal.html'],['🏭 Proveedores','proveedores.html'],['🔐 Usuarios (Admin)','usuarios.html']] : []),['Mi cuenta','mi-cuenta.html']];
        enlaces.forEach(([etiqueta,destino]) => {
            const a = document.createElement('a');
            a.href = destino;
            a.textContent = etiqueta;
            a.className = 'block rounded-lg px-3 py-2.5 text-slate-300 hover:bg-slate-800 hover:text-sky-300';
            if (location.pathname.endsWith('/' + destino)) a.classList.add('bg-sky-500/10','text-sky-300');
            menu.appendChild(a);
        });
        const inicio = document.createElement('a');
        inicio.href = 'index.html';
        inicio.textContent = 'Sitio público';
        inicio.className = 'block mt-7 rounded-lg border border-sky-500/30 px-3 py-2.5 text-sky-300';
        const boton = document.getElementById('cerrarSesion');
        boton.className = 'w-full mt-6 rounded-lg border border-red-500/30 px-3 py-2.5 text-red-300';
        panel.append(titulo,fotoPerfil,identidad,menu,inicio,boton);
        if (anterior) anterior.replaceWith(panel);
        else { document.body.classList.add('flex','flex-col','md:flex-row'); document.body.prepend(panel); }
    }
    document.addEventListener("DOMContentLoaded", () => {
        const boton = document.getElementById("cerrarSesion");
        if (!boton) return;

        boton.addEventListener("click", async () => {
            if (cerrandoSesion) return;
            cerrandoSesion = true;
            boton.disabled = true;
            boton.textContent = "Cerrando sesión...";
            document.documentElement.style.visibility = "hidden";
            const tokens = new Set([
                sessionStorage.getItem("sesion_usuarios"),
                localStorage.getItem("sesion_usuarios")
            ].filter(Boolean));
            // Borrar ambos almacenamientos, incluso si falla la conexión.
            sessionStorage.removeItem("sesion_usuarios");
            localStorage.removeItem("sesion_usuarios");
            try {
                if (tokens.size) {
                    const cliente = crearCliente();
                    await Promise.race([
                        Promise.all([...tokens].map(p_token =>
                            cliente.rpc("cerrar_sesion_usuario", { p_token })
                        )),
                        new Promise(resolve => setTimeout(resolve, 5000))
                    ]);
                }
            } catch (error) {
                console.error("No se pudo revocar la sesión remota:", error);
            } finally {
                irAlLogin();
            }
        });
    });
    validarSesion();
    window.addEventListener("pageshow", evento => {
        if (evento.persisted) {
            document.documentElement.style.visibility = "hidden";
            validarSesion();
        }
    });
})();
