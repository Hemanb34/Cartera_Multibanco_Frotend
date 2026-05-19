// 1. Configuración global: Definimos dónde está corriendo nuestro Backend
const API_BASE_URL = "http://localhost:9090"; // Revisa que sea 9090 o el puerto real de tu Spring Boot

// 2. Referencias a los elementos del DOM (HTML) que vamos a manipular
const buscarCedulaInput = document.getElementById("buscarCedula");
const btnCargarCuentas = document.getElementById("btnCargarCuentas");
const tablaCuentasBody = document.getElementById("tablaCuentasBody");

// 3. Escuchador de Eventos: Detectar cuándo el usuario da clic en el botón
btnCargarCuentas.addEventListener("click", () => {
    const cedula = buscarCedulaInput.value.trim();
    
    if (cedula === "") {
        alert("Por favor, ingresa una cédula válida.");
        return;
    }
    
    // Si la cédula no está vacía, llamamos a la función encargada de consultar la API
    obtenerCuentasPorUsuario(cedula);
});

// 4. Función que consume el Endpoint del Backend (GET /cuentas/{cedula})
function obtenerCuentasPorUsuario(cedula) {
    // Mostramos un mensaje temporal en la tabla mientras llegan los datos
    tablaCuentasBody.innerHTML = `<tr><td colspan="4" class="text-center">Cargando cuentas...</td></tr>`;

    // Realizamos la petición HTTP asíncrona usando la API Fetch nativa del navegador
    fetch(`${API_BASE_URL}/cuentas/${cedula}`)
        .then(response => {
            if (!response.ok) {
                throw new Error("No se pudo obtener la información del servidor.");
            }
            return response.json(); // Convertimos el cuerpo de la respuesta de JSON a un objeto JS
        })
        .then(cuentas => {
            // Una vez transformados los datos, llamamos a la función que los dibuja en pantalla
            renderizarTablaCuentas(cuentas);
        })
        .catch(error => {
            console.error("Error al consumir la API:", error);
            tablaCuentasBody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center" style="color: red;">
                        Error al cargar las cuentas. Asegúrate de que el backend esté encendido y la cédula exista.
                    </td>
                </tr>`;
        });
}

// 5. Función encargada de iterar el arreglo de cuentas y construir el HTML de la tabla
function renderizarTablaCuentas(cuentas) {
    // Limpiamos el contenido anterior de la tabla
    tablaCuentasBody.innerHTML = "";

    // Si el usuario no tiene ninguna cuenta registrada en la base de datos
    if (cuentas.length === 0) {
        tablaCuentasBody.innerHTML = `<tr><td colspan="4" class="text-center">Este usuario no tiene cuentas bancarias asociadas.</td></tr>`;
        return;
    }

    // Mapeo manual de nombres de bancos según su ID
    const nombresBancos = {
        1: "Bancolombia",
        2: "Davivienda",
        3: "Nequi",
        4: "BBVA",
        5: "Banco de Bogotá"
    };

    // Recorremos el arreglo de cuentas que nos devolvió el Backend
    cuentas.forEach(cuenta => {
        const fila = document.createElement("tr");
        const nombreBanco = nombresBancos[cuenta.banco_id] || `Banco ID: ${cuenta.banco_id}`;
        const saldoFormateado = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(cuenta.saldo);

        fila.innerHTML = `
            <td><strong>${cuenta.cuenta}</strong></td>
            <td>${nombreBanco}</td>
            <td>${saldoFormateado}</td>
            <td>
                <button class="btn-edit" onclick="cargarCuentaEnFormulario('${cuenta.cuenta}', ${cuenta.banco_id}, ${cuenta.saldo})">Editar</button>
                <button class="btn-delete" onclick="eliminarCuentaAPI('${cuenta.cuenta}')">Eliminar</button>
            </td>
        `;
        tablaCuentasBody.appendChild(fila);
    });
}

// ==========================================
// REFERENCIAS DEL DOM (Para el Formulario)
// ==========================================
const cuentaForm = document.getElementById("cuentaForm");
const originalCuentaIdInput = document.getElementById("originalCuentaId");
const numeroCuentaInput = document.getElementById("numeroCuenta");
const bancoIdSelect = document.getElementById("bancoId");
const saldoCuentaInput = document.getElementById("saldoCuenta");
const formTitle = document.getElementById("formTitle");
const btnCancelar = document.getElementById("btnCancelar");

// ==========================================
// ESCUCHADOR DEL EVENTO SUBMIT (Guardar / Actualizar)
// ==========================================
cuentaForm.addEventListener("submit", (evento) => {
    evento.preventDefault(); 

    const cedula = buscarCedulaInput.value.trim();
    if (cedula === "") {
        alert("Primero debes ingresar la cédula de un usuario para asignarle la cuenta.");
        return;
    }

    const numeroCuenta = numeroCuentaInput.value.trim();
    const bancoId = parseInt(bancoIdSelect.value);
    const saldo = parseFloat(saldoCuentaInput.value);
    
    const originalCuentaId = originalCuentaIdInput.value;
    const esEdicion = originalCuentaId !== "";

// CORRECCIÓN: Usar bancoId (en CamelCase) para que coincida exactamente con el modelo de Java
    const datosCuenta = {
        cuenta: numeroCuenta,
        bancoId: bancoId, // <-- Cambiado de banco_id a bancoId
        saldo: saldo,
        cedula: cedula 
    };

    let url = "";
    let metodo = "";

    if (esEdicion) {
        url = `${API_BASE_URL}/cuentas/${originalCuentaId}`;
        metodo = "PUT";
    } else {
        url = `${API_BASE_URL}/cuentas`;
        metodo = "POST";
    }

    // Ejecutamos la petición HTTP hacia el backend
    fetch(url, {
        method: metodo,
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(datosCuenta)
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("Error al procesar la operación en el servidor.");
        }
        return response.text(); 
    })
    .then(resultado => {
        alert(esEdicion ? "Cuenta actualizada con éxito." : "Cuenta registrada con éxito.");
        limpiarFormulario();
        obtenerCuentasPorUsuario(cedula); // Refresca automáticamente
    })
    .catch(error => {
        console.error("Error en la operación:", error);
        alert("Ocurrió un error. Verifica que el número de cuenta no esté duplicado.");
    });
});

// ==========================================
// FUNCIÓN PARA CARGAR LOS DATOS EN EL FORMULARIO (Preparar Edición)
// ==========================================
function cargarCuentaEnFormulario(numeroCuenta, bancoId, saldo) {
    formTitle.innerText = "Modificar Cuenta";
    document.getElementById("btnGuardar").innerText = "Actualizar Cambios";
    btnCancelar.classList.remove("hidden"); 

    originalCuentaIdInput.value = numeroCuenta; 
    numeroCuentaInput.value = numeroCuenta;
    bancoIdSelect.value = bancoId;
    saldoCuentaInput.value = saldo;
}

// ==========================================
// BOTÓN CANCELAR EDICIÓN
// ==========================================
btnCancelar.addEventListener("click", () => {
    limpiarFormulario();
});

function limpiarFormulario() {
    cuentaForm.reset(); 
    originalCuentaIdInput.value = ""; 
    
    formTitle.innerText = "Registrar Nueva Cuenta";
    document.getElementById("btnGuardar").innerText = "Guardar Cuenta";
    btnCancelar.classList.add("hidden"); 
}

// ==========================================
// FUNCIÓN PARA ELIMINAR UNA CUENTA (Delete)
// ==========================================
function eliminarCuentaAPI(numeroCuenta) {
    // 1. Lanzamos una confirmación al usuario
    const confirmar = confirm(`¿Estás seguro de que deseas eliminar o desvincular la cuenta ${numeroCuenta}?`);
    
    // Si el usuario presiona "Cancelar", detenemos la ejecución de inmediato
    if (!confirmar) {
        return; 
    }

    // 2. Capturamos la cédula actual para poder refrescar la lista después de borrar
    const cedula = buscarCedulaInput.value.trim();

    // 3. Ejecutamos la petición DELETE hacia el backend (/cuentas/{cuenta})
    fetch(`${API_BASE_URL}/cuentas/${numeroCuenta}`, {
        method: "DELETE" // Especificamos el método HTTP de eliminación
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("No se pudo eliminar la cuenta en el servidor.");
        }
        return response.text(); // Tu backend devuelve un texto plano ("Cuenta eliminada")
    })
    .then(resultado => {
        alert(`Cuenta ${numeroCuenta} eliminada con éxito.`);
        
        // 4. Si el formulario izquierdo tenía cargada esta misma cuenta en modo edición, lo limpiamos
        if (originalCuentaIdInput.value === numeroCuenta) {
            limpiarFormulario();
        }

        // 5. Refrescamos la tabla automáticamente para reflejar el borrado
        obtenerCuentasPorUsuario(cedula);
    })
    .catch(error => {
        console.error("Error al eliminar:", error);
        alert("Ocurrió un error al intentar eliminar la cuenta bancaria.");
    });
}