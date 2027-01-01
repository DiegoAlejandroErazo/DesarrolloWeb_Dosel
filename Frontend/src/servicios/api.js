/** Cliente HTTP: única puerta de salida de la interfaz hacia la API REST. */
const BASE = import.meta.env.VITE_API_URL ?? '';

export class ErrorApi extends Error {
  constructor(mensaje, estado, detalles = []) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }

  /** { nombre: 'El nombre debe tener…' } para pintar cada error en su campo. */
  get porCampo() {
    return Object.fromEntries(this.detalles.map(({ campo, mensaje }) => [campo, mensaje]));
  }
}

export async function pedir(ruta, { metodo = 'GET', cuerpo, senal } = {}) {
  const esFormulario = cuerpo instanceof FormData;
  let respuesta;
  try {
    respuesta = await fetch(`${BASE}/api${ruta}`, {
      method: metodo,
      signal: senal,
      headers: cuerpo && !esFormulario ? { 'Content-Type': 'application/json' } : undefined,
      body: esFormulario ? cuerpo : cuerpo && JSON.stringify(cuerpo),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ErrorApi('No hay conexión con el servidor. Comprueba que el backend esté encendido.', 0);
  }

  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw new ErrorApi(
      datos?.error?.mensaje ?? 'El servidor no respondió. Comprueba que el backend esté encendido.',
      respuesta.status,
      datos?.error?.detalles,
    );
  }
  return datos;
}

/** Dirección completa de un archivo servido por el backend. */
export const urlArchivo = (ruta) => (ruta ? `${BASE}${ruta}` : null);
