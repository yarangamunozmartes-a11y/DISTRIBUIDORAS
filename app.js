//=========================================
// CONFIGURACIÓN DE SUPABASE
//=========================================
const SUPABASE_URL = "https://kywktfrorgigkzzngztg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_RFvdRmHV0pniKyz1hjMidg_wlurJ-ma";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

//=========================================
// DATOS DEL PAGO
//=========================================
const PAGO = {
    monto: 5,
    moneda: "S/",
    numeroYape: "967483151"
};

//=========================================
// ELEMENTOS DOM
//=========================================
const modal = document.getElementById("modal");
const btnRegistrar = document.getElementById("btnRegistrar");
const cerrarModal = document.getElementById("cerrarModal");
const mensajePago = document.getElementById("mensajePago");
const cerrarPago = document.getElementById("cerrarPago");
const contenedorEmpresas = document.getElementById("contenedorEmpresas");
const buscador = document.getElementById("buscar");
const ciudadFiltro = document.getElementById("ciudadFiltro");
const formEmpresa = document.getElementById("formEmpresa");

const inputNombre = document.getElementById("nombre");
const inputDescripcion = document.getElementById("descripcion");
const inputCiudad = document.getElementById("ciudad");
const inputDistrito = document.getElementById("distrito");
const inputDireccion = document.getElementById("direccion");
const inputUbicacion = document.getElementById("ubicacion");
const inputWhatsapp = document.getElementById("whatsapp");
const inputFacebook = document.getElementById("facebook");
const inputCorreo = document.getElementById("correo");
const inputFoto = document.getElementById("foto");
const inputCatalogo = document.getElementById("catalogo");

//=========================================
// VARIABLES GLOBALES
//=========================================
let empresas = [];
let empresasFiltradas = [];

//=========================================
// ========== UTILIDADES ==========
//=========================================
function validarCorreo(correo) {
    if (correo === "") return true;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}
function validarWhatsapp(numero) {
    return /^[0-9]{9,15}$/.test(numero);
}
function validarURL(url) {
    if (url === "") return true;
    try { new URL(url); return true; } catch { return false; }
}
function formatearFecha(fecha) {
    return new Date(fecha).toLocaleDateString("es-PE", {
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}
function capitalizar(texto) {
    return texto.toLowerCase().replace(/\b\w/g, letra => letra.toUpperCase());
}
function limpiarTexto(texto) {
    return texto.trim().replace(/\s+/g, " ");
}
function esperar(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

//=========================================
// ========== VERIFICAR CONEXIÓN ==========
//=========================================
async function verificarConexion() {
    try {
        const { error } = await supabaseClient.from("empresas").select("id").limit(1);
        if (error) {
            console.error("❌ Error de conexión:", error.message);
            return false;
        }
        console.log("✅ Conectado correctamente a Supabase");
        return true;
    } catch (error) {
        console.error("❌ Error inesperado:", error);
        return false;
    }
}

//=========================================
// ========== UI - MODAL ==========
//=========================================
function abrirModal() {
    modal.style.display = "flex";
    document.body.style.overflow = "hidden";
}
function cerrarModalRegistro() {
    modal.style.display = "none";
    document.body.style.overflow = "auto";
}

//=========================================
// ========== UI - PAGO ==========
//=========================================
function mostrarPago() {
    mensajePago.style.display = "flex";
    document.body.style.overflow = "hidden";
}
function ocultarPago() {
    mensajePago.style.display = "none";
    document.body.style.overflow = "auto";
}

//=========================================
// ========== UI - EMPRESAS ==========
//=========================================
function mostrarCargando() {
    contenedorEmpresas.innerHTML = `
        <div class="cargando fade">
            <div class="loader"></div>
            <h2>Cargando empresas...</h2>
        </div>
    `;
}
function mostrarVacio() {
    contenedorEmpresas.innerHTML = `
        <div class="vacio fade">
            <h2>No existen empresas registradas.</h2>
        </div>
    `;
}
function mostrarError(mensaje) {
    contenedorEmpresas.innerHTML = `
        <div class="error fade">
            <h2>${mensaje}</h2>
        </div>
    `;
}

function crearTarjeta(empresa) {
    return `
<div class="card fade">
    <img src="${empresa.logo || 'https://via.placeholder.com/300x240?text=Sin+Logo'}" alt="${empresa.nombres}">
    <div class="cardBody">
        <h2>${empresa.nombres}</h2>
        <span class="ciudad">
            <i class="fa-solid fa-location-dot"></i>
            ${empresa.ciudad}
        </span>
        <span class="distrito">
            <i class="fa-solid fa-map"></i>
            ${empresa.distrito}
        </span>
        <p>${empresa.descripcion || 'Sin descripción'}</p>
        <div class="botones">
            <a href="https://wa.me/${empresa.whatsapp}" target="_blank">
                <button class="btnWhatsapp">WhatsApp</button>
            </a>
            ${empresa.facebook ? `<a href="${empresa.facebook}" target="_blank"><button class="btnFacebook">Facebook</button></a>` : ''}
            ${empresa.catalogo ? `<a href="${empresa.catalogo}" target="_blank"><button class="btnCatalogo">Catálogo</button></a>` : ''}
            ${empresa.ubicacion ? `<a href="${empresa.ubicacion}" target="_blank"><button class="btnUbicacion">Ubicación</button></a>` : ''}
        </div>
    </div>
</div>
`;
}

function pintarEmpresas(lista) {
    if (!lista || lista.length === 0) {
        mostrarVacio();
        return;
    }
    contenedorEmpresas.innerHTML = "";
    lista.forEach(empresa => {
        contenedorEmpresas.innerHTML += crearTarjeta(empresa);
    });
}

//=========================================
// ========== EMPRESAS - CRUD ==========
//=========================================
async function cargarEmpresas() {
    mostrarCargando();
    try {
        const { data, error } = await supabaseClient
            .from("empresas")
            .select("*")
            .eq("estado", "Activo")
            .order("nombres", { ascending: true });  // 🔴 Cambiado a "nombres"

        if (error) throw error;

        empresas = data || [];
        empresasFiltradas = [...empresas];
        pintarEmpresas(empresas);
        cargarCiudades(empresas);
        console.log("✅ Empresas cargadas:", empresas.length);
    } catch (error) {
        console.error("Error cargando empresas:", error);
        mostrarError("No fue posible cargar las empresas.");
    }
}

function buscarEmpresa(texto) {
    texto = texto.toLowerCase();
    empresasFiltradas = empresas.filter(empresa =>
        (empresa.nombres && empresa.nombres.toLowerCase().includes(texto)) ||
        (empresa.descripcion && empresa.descripcion.toLowerCase().includes(texto)) ||
        (empresa.ciudad && empresa.ciudad.toLowerCase().includes(texto)) ||
        (empresa.distrito && empresa.distrito.toLowerCase().includes(texto))
    );
    pintarEmpresas(empresasFiltradas);
}

function filtrarCiudad(ciudad) {
    if (ciudad === "") {
        empresasFiltradas = [...empresas];
    } else {
        empresasFiltradas = empresas.filter(empresa => empresa.ciudad === ciudad);
    }
    pintarEmpresas(empresasFiltradas);
}

function cargarCiudades(lista) {
    let opciones = '<option value="">Todas las ciudades</option>';
    const ciudades = [];
    lista.forEach(empresa => {
        if (empresa.ciudad && !ciudades.includes(empresa.ciudad)) {
            ciudades.push(empresa.ciudad);
        }
    });
    ciudades.sort();
    ciudades.forEach(ciudad => {
        opciones += `<option value="${ciudad}">${ciudad}</option>`;
    });
    ciudadFiltro.innerHTML = opciones;
}

function cargarCiudadesFormulario() {
    const ciudades = [
        "Amazonas", "Áncash", "Apurímac", "Arequipa", "Ayacucho",
        "Cajamarca", "Callao", "Cusco", "Huancavelica", "Huánuco",
        "Ica", "Junín", "La Libertad", "Lambayeque", "Lima",
        "Loreto", "Madre de Dios", "Moquegua", "Pasco", "Piura",
        "Puno", "San Martín", "Tacna", "Tumbes", "Ucayali"
    ];
    inputCiudad.innerHTML = '<option value="">Seleccione una ciudad</option>';
    ciudades.forEach(ciudad => {
        inputCiudad.innerHTML += `<option value="${ciudad}">${ciudad}</option>`;
    });
}

//=========================================
// ========== REGISTRO ==========
//=========================================
function validarFormulario() {
    if (inputNombre.value.trim() === "") {
        alert("Ingrese el nombre de la empresa.");
        inputNombre.focus();
        return false;
    }
    if (inputDescripcion.value.trim() === "") {
        alert("Ingrese una descripción.");
        inputDescripcion.focus();
        return false;
    }
    if (inputCiudad.value === "") {
        alert("Seleccione una ciudad.");
        inputCiudad.focus();
        return false;
    }
    if (inputDistrito.value.trim() === "") {
        alert("Ingrese el distrito.");
        inputDistrito.focus();
        return false;
    }
    if (inputDireccion.value.trim() === "") {
        alert("Ingrese la dirección.");
        inputDireccion.focus();
        return false;
    }
    if (inputWhatsapp.value.trim() === "") {
        alert("Ingrese el WhatsApp.");
        inputWhatsapp.focus();
        return false;
    }
    if (inputFoto.files.length === 0) {
        alert("Seleccione el logo de la empresa.");
        return false;
    }
    if (inputCatalogo.files.length === 0) {
        alert("Seleccione el catálogo PDF.");
        return false;
    }
    return true;
}

function obtenerDatosFormulario() {
    return {
        nombres: inputNombre.value.trim(),   // 🔴 Cambiado
        descripcion: inputDescripcion.value.trim(),
        ciudad: inputCiudad.value,
        distrito: inputDistrito.value.trim(),
        direccion: inputDireccion.value.trim(),
        ubicacion: inputUbicacion.value.trim(),
        whatsapp: inputWhatsapp.value.trim(),
        facebook: inputFacebook.value.trim(),
        correo: inputCorreo.value.trim()
    };
}

function validarImagen(file) {
    const tipos = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    return tipos.includes(file.type);
}
function validarPDF(file) {
    return file.type === "application/pdf";
}
function validarPeso(file) {
    const maxSize = 5 * 1024 * 1024; // 5MB
    return file.size <= maxSize;
}

// Subir logo (bucket "logos")
async function subirLogo(file) {
    const nombre = `${Date.now()}_${file.name}`;
    const { error } = await supabaseClient.storage
        .from("logos")          // ← Cambiado
        .upload(nombre, file);
    if (error) {
        console.error("Error subiendo logo:", error);
        return null;
    }
    const { data: urlData } = supabaseClient.storage
        .from("logos")          // ← Cambiado
        .getPublicUrl(nombre);
    return urlData.publicUrl;
}

// Subir catálogo (bucket "catalogos")
async function subirCatalogo(file) {
    const nombre = `${Date.now()}_${file.name}`;
    const { error } = await supabaseClient.storage
        .from("catalogos")      // ← Cambiado
        .upload(nombre, file);
    if (error) {
        console.error("Error subiendo catálogo:", error);
        return null;
    }
    const { data: urlData } = supabaseClient.storage
        .from("catalogos")      // ← Cambiado
        .getPublicUrl(nombre);
    return urlData.publicUrl;
}

// Eliminar archivo (según el bucket)
async function eliminarArchivo(url) {
    if (!url) return;
    // Extraer el nombre del archivo de la URL
    const path = url.split('/').pop();
    // Intentar eliminar de ambos buckets (por si acaso)
    await supabaseClient.storage.from("logos").remove([path]);
    await supabaseClient.storage.from("catalogos").remove([path]);
}
async function subirArchivos() {
    const logo = inputFoto.files[0];
    const catalogo = inputCatalogo.files[0];

    if (!validarImagen(logo)) {
        alert("El logo debe ser una imagen PNG, JPG, JPEG o WEBP.");
        return null;
    }
    if (!validarPDF(catalogo)) {
        alert("El catálogo debe ser un archivo PDF.");
        return null;
    }
    if (!validarPeso(logo)) {
        alert("El logo supera el tamaño permitido (5MB).");
        return null;
    }
    if (!validarPeso(catalogo)) {
        alert("El catálogo supera el tamaño permitido (5MB).");
        return null;
    }

    const logoURL = await subirLogo(logo);
    if (!logoURL) {
        alert("No fue posible subir el logo.");
        return null;
    }

    const catalogoURL = await subirCatalogo(catalogo);
    if (!catalogoURL) {
        await eliminarArchivo(logoURL);
        alert("No fue posible subir el catálogo.");
        return null;
    }

    return { logo: logoURL, catalogo: catalogoURL };
}

function bloquearFormulario() {
    formEmpresa.querySelectorAll("input, textarea, select, button").forEach(el => {
        el.disabled = true;
    });
}
function desbloquearFormulario() {
    formEmpresa.querySelectorAll("input, textarea, select, button").forEach(el => {
        el.disabled = false;
    });
}
function limpiarFormulario() {
    formEmpresa.reset();
}

async function registrarEmpresa() {
    if (!validarFormulario()) return;

    bloquearFormulario();

    try {
        const archivos = await subirArchivos();
        if (!archivos) {
            desbloquearFormulario();
            return;
        }

        const datos = obtenerDatosFormulario();
        const empresa = {
            nombres: datos.nombres,   // 🔴 Cambiado
            descripcion: datos.descripcion,
            ciudad: datos.ciudad,
            distrito: datos.distrito,
            direccion: datos.direccion,
            ubicacion: datos.ubicacion || '',
            whatsapp: datos.whatsapp,
            facebook: datos.facebook || '',
            correo: datos.correo || '',
            logo: archivos.logo,
            catalogo: archivos.catalogo,
            estado: "Pendiente",
            fecha_registro: new Date().toISOString()
        };

        console.log("📝 Registrando empresa:", empresa);

        const { error } = await supabaseClient.from("empresas").insert([empresa]);

        if (error) {
            await eliminarArchivo(archivos.logo);
            await eliminarArchivo(archivos.catalogo);
            throw error;
        }

        console.log("✅ Empresa registrada correctamente.");
        desbloquearFormulario();
        limpiarFormulario();
        cerrarModalRegistro();
        mostrarPago();

    } catch (error) {
        console.error("❌ Error al registrar:", error);
        desbloquearFormulario();
        alert("Ocurrió un error al registrar la empresa: " + error.message);
    }
}

//=========================================
// ========== BUSCADOR ==========
//=========================================
function limpiarBuscador() {
    buscador.value = "";
}
function limpiarFiltroCiudad() {
    ciudadFiltro.value = "";
}
function limpiarFiltros() {
    limpiarBuscador();
    limpiarFiltroCiudad();
    pintarEmpresas(empresas);
}
function enfocarBuscador() {
    buscador.focus();
}

const placeholders = [
    "Buscar empresa...",
    "Buscar por ciudad...",
    "Buscar por distrito...",
    "Buscar productos naturales..."
];
let indicePlaceholder = 0;
setInterval(() => {
    indicePlaceholder++;
    if (indicePlaceholder >= placeholders.length) indicePlaceholder = 0;
    buscador.placeholder = placeholders[indicePlaceholder];
}, 4000);

//=========================================
// ========== REFRESCAR ==========
//=========================================
async function recargarEmpresas() {
    await cargarEmpresas();
}

//=========================================
// ========== INICIAR APP ==========
//=========================================
async function iniciarAplicacion() {
    console.log("===================================");
    console.log("IMPORTADORAS DEL PERÚ");
    console.log("Iniciando aplicación...");
    console.log("===================================");

    try {
        const conectado = await verificarConexion();
        if (!conectado) {
            mostrarError("No fue posible conectar con la base de datos.");
            return;
        }
        await cargarEmpresas();
        cargarCiudadesFormulario();
        console.log("✅ Aplicación iniciada correctamente.");
    } catch (error) {
        console.error(error);
        mostrarError("Ocurrió un error al iniciar la aplicación.");
    }
}

//=========================================
// ========== EVENTOS ==========
//=========================================
btnRegistrar.addEventListener("click", abrirModal);
cerrarModal.addEventListener("click", cerrarModalRegistro);
window.addEventListener("click", function(e) {
    if (e.target === modal) cerrarModalRegistro();
});

cerrarPago.addEventListener("click", ocultarPago);
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") ocultarPago();
});
mensajePago.addEventListener("click", function(event) {
    if (event.target === mensajePago) ocultarPago();
});

formEmpresa.addEventListener("submit", async function(event) {
    event.preventDefault();
    await registrarEmpresa();
});

buscador.addEventListener("input", function() {
    const texto = buscador.value.trim();
    buscarEmpresa(texto);
});

ciudadFiltro.addEventListener("change", function() {
    filtrarCiudad(ciudadFiltro.value);
});

document.addEventListener("keydown", function(event) {
    if (event.ctrlKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        enfocarBuscador();
    }
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        limpiarFiltros();
    }
});

setInterval(async () => {
    await recargarEmpresas();
}, 60000);

document.addEventListener("visibilitychange", async function() {
    if (!document.hidden) {
        await recargarEmpresas();
    }
});

window.addEventListener("DOMContentLoaded", iniciarAplicacion);

//=========================================
// PANEL DE ADMINISTRACIÓN
//=========================================

const btnAdmin = document.getElementById('btnAdmin');
const panelAdmin = document.getElementById('panelAdmin');
const claveAdmin = document.getElementById('claveAdmin');
const btnLoginAdmin = document.getElementById('btnLoginAdmin');
const empresasPendientes = document.getElementById('empresasPendientes');

// Mostrar/ocultar panel
btnAdmin.addEventListener('click', () => {
    panelAdmin.style.display = panelAdmin.style.display === 'block' ? 'none' : 'block';
    empresasPendientes.style.display = 'none';
});

// Login
btnLoginAdmin.addEventListener('click', async () => {
    const clave = claveAdmin.value.trim();
    if (clave !== 'aunteamoalmendra36') {  // 🔑 Cambia esta contraseña
        alert('Contraseña incorrecta');
        return;
    }
    await cargarPendientes();
    empresasPendientes.style.display = 'block';
});

// Cargar empresas pendientes
async function cargarPendientes() {
    try {
        const { data, error } = await supabaseClient
            .from('empresas')
            .select('*')
            .eq('estado', 'Pendiente')
            .order('fecha_registro', { ascending: false });

        if (error) throw error;

        if (data.length === 0) {
            empresasPendientes.innerHTML = '<p style="color:#888;">No hay empresas pendientes.</p>';
            return;
        }

        let html = '<ul style="list-style:none; padding:0; margin:0;">';
        data.forEach(emp => {
            html += `
                <li style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid #eee;">
                    <div>
                        <strong>${emp.nombres}</strong><br>
                        <small style="color:#888;">${emp.correo || 'Sin correo'}</small>
                    </div>
                    <button class="btn-activar" data-id="${emp.id}" style="background:#22c55e; color:white; border:none; border-radius:6px; padding:6px 14px; font-size:13px; font-weight:600; cursor:pointer;">
                        Activar
                    </button>
                </li>
            `;
        });
        html += '</ul>';
        empresasPendientes.innerHTML = html;

        // Eventos de los botones "Activar"
        document.querySelectorAll('.btn-activar').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.target.dataset.id;
                await activarEmpresa(id);
            });
        });

    } catch (error) {
        console.error('Error cargando pendientes:', error);
        alert('Error al cargar empresas pendientes');
    }
}

// Activar empresa
async function activarEmpresa(id) {
    if (!confirm('¿Activar esta empresa?')) return;

    try {
        const { error } = await supabaseClient
            .from('empresas')
            .update({ estado: 'Activo' })
            .eq('id', id);

        if (error) throw error;

        alert('✅ Empresa activada correctamente');
        await cargarPendientes();  // Recargar lista
        await recargarEmpresas();  // Actualizar vista principal

    } catch (error) {
        console.error('Error activando empresa:', error);
        alert('Error al activar empresa');
    }
}
