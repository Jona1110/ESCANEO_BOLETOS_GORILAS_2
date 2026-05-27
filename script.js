const scriptURL = 'https://script.google.com/macros/s/AKfycbwr_0Y3C75xC-B--Vy0Gi-FClB20qhvyqMlKjeO2VGDy-zPR-ocLhIdJh90miQvEHF5Dg/exec';

let boletoToken = "";
let isSubmitting = false;
let html5QrcodeScanner;

/**
 * Función que se ejecuta automáticamente cuando el usuario escanea con éxito su boleto
 */
function onScanSuccess(decodedText) {
    // Evitamos ráfagas de lectura si ya detectó algo[cite: 11]
    if (boletoToken !== "") return; 
    
    // Almacenamos el contenido del QR (Se espera que el QR solo contenga el texto del Folio, ej: GOR-1024)
    boletoToken = decodedText.trim();
    
    // Apagamos la cámara de manera limpia para liberar recursos del celular
    html5QrcodeScanner.clear().then(() => {
        console.log("Cámara cerrada. Boleto detectado: " + boletoToken);
        
        // Transición visual: Ocultamos escáner y mostramos formulario[cite: 10]
        document.getElementById('display-token').innerText = boletoToken.toUpperCase();
        document.getElementById('scanner-container').style.display = 'none';
        document.getElementById('form-container').style.display = 'block';
    }).catch(error => {
        console.error("Error al cerrar el escáner: ", error);
    });
}

/**
 * Inicialización del escáner de cámara nativa al cargar la página[cite: 11]
 */
window.onload = function() {
    html5QrcodeScanner = new Html5QrcodeScanner("reader", { 
        fps: 10, 
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0
    });
    html5QrcodeScanner.render(onScanSuccess);
};

/**
 * Envía los datos del usuario vinculados al token escaneado hacia Google Sheets[cite: 11]
 */
async function registrarNombreEnBoleto() {
    if (isSubmitting) return;

    const nombre = document.getElementById('nombreCliente').value.trim();
    const telefono = document.getElementById('telCliente').value.trim();
    const correo = document.getElementById('correoCliente').value.trim() || "N/A";
    const btnActivar = document.getElementById('btn-activar');

    if (!nombre || !telefono) {
        alert("Por favor, introduce tu Nombre y Teléfono para participar.");
        return;
    }

    isSubmitting = true;
    btnActivar.disabled = true;
    btnActivar.innerText = "PROCESANDO REGISTRO...";

    const payload = {
        action: "registrar",
        id: boletoToken, 
        nombre: nombre,
        telefono: telefono,
        correo: correo,
        tipo: "Fisico-Autoregistro",
        folio: boletoToken.replace('GOR-', '') 
    };

    try {
        const response = await fetch(scriptURL, {
            method: 'POST',
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (data.resultado === "OK") {
            document.getElementById('form-container').style.display = 'none';
            document.getElementById('success-container').style.display = 'block';
        } else {
            alert("Error en el sistema: " + data.mensaje);
            resetButton(btnActivar);
        }
    } catch (error) {
        console.error(error);
        alert("Hubo un problema de conexión. Inténtalo de nuevo.");
        resetButton(btnActivar);
    }
}

function resetButton(btn) {
    isSubmitting = false;
    btn.disabled = false;
    btn.innerText = "VINCULAR MI NOMBRE";
}