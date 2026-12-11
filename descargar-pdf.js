async function descargarTablaPdf({ titulo, archivo, columnas, filas, mensajeVacio, estilosColumnas = {} }) {
    const title = `${titulo} | Mercadito Esperanza`;
    if (!window.jspdf?.jsPDF) throw new Error("No se pudo cargar jsPDF.");
    const pdf = new window.jspdf.jsPDF({ format: "a4" });
    if (!pdf.autoTable) throw new Error("No se pudo cargar AutoTable.");

    const logo = new Image();
    logo.src = "mercadito-logo.ico";
    await logo.decode();
    const lienzo = document.createElement("canvas");
    lienzo.width = logo.naturalWidth;
    lienzo.height = logo.naturalHeight;
    lienzo.getContext("2d").drawImage(logo, 0, 0);
    const imagen = lienzo.toDataURL("image/png");

    const ahora = new Date();
    const opcionesFecha = { timeZone: "America/Tegucigalpa" };
    const fecha = new Intl.DateTimeFormat("es-HN", { ...opcionesFecha, dateStyle: "long" }).format(ahora);
    const fechaArchivo = new Intl.DateTimeFormat("sv-SE", opcionesFecha).format(ahora);
    pdf.setProperties({ title });
    pdf.autoTable({
        head: [columnas],
        body: filas.length ? filas : [[{ content: mensajeVacio, colSpan: columnas.length }]],
        margin: { top: 42, bottom: 18, left: 14, right: 14 },
        headStyles: { fillColor: [31, 111, 74] },
        columnStyles: estilosColumnas,
        willDrawPage: () => {
            pdf.addImage(imagen, "PNG", 14, 11, 20, 20);
            pdf.setFont("helvetica", "bold").setFontSize(17);
            pdf.text(title, 39, 20);
            pdf.setFont("helvetica", "normal").setFontSize(10);
            pdf.text(fecha, 39, 27);
        },
        didDrawPage: ({ pageNumber }) => {
            pdf.setFont("helvetica", "normal").setFontSize(9);
            pdf.text(`Página ${pageNumber}`, 196, 286, { align: "right" });
        }
    });
    pdf.save(`${archivo}-mercadito-${fechaArchivo}.pdf`);
}
