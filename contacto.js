const botonMenuContacto = document.getElementById("alternarMenuContacto");
const panelMenuContacto = document.getElementById("panelMenuContacto");

botonMenuContacto.addEventListener("click", () => {
    const abierto = botonMenuContacto.getAttribute("aria-expanded") === "true";
    botonMenuContacto.setAttribute("aria-expanded", String(!abierto));
    panelMenuContacto.classList.toggle("hidden", abierto);
});

document.addEventListener("keydown", evento => {
    if (evento.key === "Escape" && botonMenuContacto.offsetWidth &&
        botonMenuContacto.getAttribute("aria-expanded") === "true") {
        botonMenuContacto.click();
        botonMenuContacto.focus();
    }
});

document.addEventListener("DOMContentLoaded", () => {
    const estado = document.getElementById("estadoAtencion");
    const partes = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Tegucigalpa",
        weekday: "long",
        hour: "numeric",
        minute: "numeric",
        hourCycle: "h23"
    }).formatToParts(new Date());
    const obtenerParte = tipo => partes.find(parte => parte.type === tipo)?.value;
    const dia = obtenerParte("weekday");
    const minutosDelDia = Number(obtenerParte("hour")) * 60 + Number(obtenerParte("minute"));
    const abre = dia !== "Sunday" && minutosDelDia >= 8 * 60
        && minutosDelDia < (dia === "Saturday" ? 14 : 17) * 60;

    estado.textContent = abre ? "● Abierto ahora" : "● Cerrado ahora";
    estado.className = `mt-4 text-sm font-semibold ${abre ? "text-emerald-400" : "text-slate-400"}`;
});

// Función reutilizable para mostrar alertas estilizadas
        function mostrarAlerta(tipo, titulo, mensaje, opciones = {}) {

            Swal.fire({

                icon: tipo,
                title: titulo,
                text: mensaje,
                background: "#111827",
                color: "#e2e8f0",
                confirmButtonColor: "#0891b2",
                confirmButtonText: "Aceptar",
                ...opciones
            });
        }

        // Alerta informativa del correo provisional
        function mostrarCorreo() {

            mostrarAlerta(
                "info",
                "Correo electrónico",
                "El correo oficial de la empresa está pendiente de configuración."
            );

        }

        // Capturar el formulario de contacto
        const formulario = document.getElementById("formContacto");

        // Evento que se ejecuta al enviar el formulario
        formulario.addEventListener("submit", function(evento) {

            // Evitar que la página se recargue
            evento.preventDefault();

            // Obtener los datos ingresados por el usuario
            const nombre = document.getElementById("nombre").value.trim();
            const correo = document.getElementById("correo").value.trim();
            const telefono = document.getElementById("telefono").value.trim();
            const asunto = document.getElementById("asunto").value;
            const mensaje = document.getElementById("mensaje").value.trim();

            // Validar que los campos obligatorios estén completos
            if (nombre === "" || correo === "" ||
                asunto === "" || mensaje === "") {

                mostrarAlerta(
                    "warning",
                    "Campos incompletos",
                    "Por favor, completa todos los campos obligatorios."
                );

                return;

            }

            // Validar la longitud del mensaje
            if (mensaje.length < 10) {

                mostrarAlerta(
                    "warning",
                    "Mensaje demasiado corto",
                    "El mensaje debe contener al menos 10 caracteres."
                );

                return;

            }

            // Mostrar alerta de validación exitosa
            mostrarAlerta(
                "success",
                "¡Gracias por contactarnos!",
                nombre + ", tu formulario se ha validado correctamente. " +
                "Esta es una demostración; el mensaje aún no se envía."
            );

            // Limpiar los campos del formulario
            formulario.reset();

        });

const enlaceLlamar = document.getElementById("llamarAhora");

enlaceLlamar.addEventListener("click", evento => {
    if (typeof Swal === "undefined") return;

    evento.preventDefault();
    mostrarAlerta(
        "question",
        "¿Llamar a Mercadito Esperanza?",
        "+504 2280-3030",
        {
            iconColor: "#38bdf8",
            confirmButtonText: "Llamar",
            showCancelButton: true,
            cancelButtonText: "Cancelar",
            cancelButtonColor: "#475569",
            preConfirm: () => {
                window.location.href = enlaceLlamar.href;
            }
        }
    );
});
