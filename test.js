const fetch = require('node-fetch');
const EventSource = require('eventsource');
const urls = require('./util/urls'); // Probando la importación del archivo

const API_BASE_URL = 'http://localhost:3001';

async function runTests() {
    console.log("--- PROBANDO IMPORTACIÓN DE urls.js ---");
    console.log("URL Base de Cuevana:", urls.BASE_URL);
    console.log("Género de ejemplo:", urls.GENRES[0]);
    console.log("Importación de urls.js funciona correctamente.\n");

    // --- TEST 1: Probar la búsqueda ---
    console.log("--- TEST 1: PROBANDO BÚSQUEDA (/search) ---");
    try {
        const searchQuery = 'dune';
        console.log(`Buscando: "${searchQuery}"...`);
        const searchRes = await fetch(`${API_BASE_URL}/search?q=${searchQuery}`);
        const searchData = await searchRes.json();
        
        if (searchData.length > 0) {
            console.log(`Búsqueda exitosa. Encontrados ${searchData.length} resultados. Primer resultado:`);
            console.log(searchData[0]);
        } else {
            console.log("La búsqueda no arrojó resultados (esto puede ser normal).");
        }
    } catch (error) {
        console.error("Error en el test de búsqueda:", error.message);
    }
    console.log("\n---------------------------------------------\n");


    // --- TEST 2: Probar una sección ---
    console.log("--- TEST 2: PROBANDO SECCIÓN (/section/estrenos) ---");
    try {
        console.log("Obteniendo películas de la sección 'estrenos'...");
        const sectionRes = await fetch(`${API_BASE_URL}/section/estrenos`);
        const sectionData = await sectionRes.json();
        if (sectionData.length > 0) {
            console.log(`Sección obtenida con éxito. Encontradas ${sectionData.length} películas. Primera película:`);
            console.log(sectionData[0]);
        } else {
            console.log("No se encontraron películas en la sección (esto puede ser normal).");
        }
    } catch (error) {
        console.error("Error en el test de sección:", error.message);
    }
    console.log("\n---------------------------------------------\n");


    // --- TEST 3: Probar detalles y video de una película ---
    console.log("--- TEST 3: PROBANDO DETALLES DE PELÍCULA Y VIDEO (/movie) ---");
    // Usaremos una URL de película real. ESTA URL PUEDE CAMBIAR O DEJAR DE FUNCIONAR.
    // Si falla, busca una película en cuevana.is y reemplaza la URL.
    const movieUrl = 'https://www.cuevana.is/pelicula/dune-parte-dos'; 
    const requestId = `test-${Date.now()}`;
    console.log(`Solicitando detalles para: ${movieUrl}`);
    console.log(`Request ID: ${requestId}\n`);

    // Conectarse al stream de logs ANTES de hacer la petición principal
    const logSource = new EventSource(`${API_BASE_URL}/logs/${requestId}`);
    
    console.log(">>> [LOGS DEL SCRAPER EN TIEMPO REAL] <<<");
    logSource.onmessage = (event) => {
        const data = JSON.parse(event.data);
        console.log(`[SCRAPER LOG]: ${data.message}`);
    };
    
    logSource.onerror = (err) => {
        if (err.status) { // Un error HTTP significa que el stream terminó
            console.log("[LOGS] Conexión cerrada por el servidor.");
        } else {
            console.error("[LOGS] Error en EventSource:", err);
        }
        logSource.close();
    };
    
    try {
        const movieRes = await fetch(`${API_BASE_URL}/movie?url=${encodeURIComponent(movieUrl)}&requestId=${requestId}`);
        console.log("\n>>> [RESULTADO FINAL DE LA API] <<<");
        if (movieRes.status === 200) {
            const movieData = await movieRes.json();
            console.log("¡Éxito! Se encontraron los detalles y el video de la película:");
            console.log({
                title: movieData.title,
                synopsis: movieData.synopsis.substring(0, 100) + '...', // Acortado para brevedad
                directVideoUrl: movieData.directVideoUrl,
                referer: movieData.referer
            });
        } else {
            const errorData = await movieRes.json();
            console.error(`Error ${movieRes.status}: No se pudo obtener el video. Respuesta del servidor:`);
            console.error(errorData);
        }
    } catch (error) {
        console.error("Error en el test de detalles de película:", error.message);
    } finally {
        // Asegurarse de que la conexión de logs se cierre al final
        if (logSource.readyState !== EventSource.CLOSED) {
            logSource.close();
        }
        console.log("\n--- FIN DE LOS TESTS ---");
    }
}

runTests();