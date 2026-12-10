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
            if (location.pathname.endsWith('/usuarios.html') && perfil.rol !== 'administrador') {
                window.location.replace('gestion.html');
                return;
            }
            const navegacion = document.querySelector('nav');
            if (navegacion && !navegacion.querySelector('a[href="mi-cuenta.html"]')) {
                const miCuenta = document.createElement('a');
                miCuenta.href = 'mi-cuenta.html';
                miCuenta.textContent = 'Mi cuenta';
                miCuenta.className = 'block px-3 py-2.5 text-sky-300';
                navegacion.appendChild(miCuenta);
            }
            if (!cerrandoSesion) document.documentElement.style.visibility = "visible";
        } catch (error) {
            console.error("No se pudo validar la sesión:", error);
            irAlLogin();
        }
    }
    document.addEventListener("DOMContentLoaded", () => {
        const boton = document.getElementById("cerrarSesion");
        if (!boton) return;

        // Acceso rápido al inicio público sin destruir la sesión activa.
        const inicio = document.createElement("a");
        inicio.href = "index.html";
        inicio.textContent = "Inicio";
        inicio.className = "w-full mb-2 flex items-center gap-3 px-3 py-2.5 rounded-lg text-sky-300 border border-sky-500/30 hover:bg-sky-500/10 transition";
        boton.parentNode.insertBefore(inicio, boton);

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
