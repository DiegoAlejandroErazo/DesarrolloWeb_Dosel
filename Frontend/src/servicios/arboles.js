import { pedir } from './api.js';

export function listarArboles(filtros = {}, senal) {
  const parametros = new URLSearchParams(Object.entries(filtros).filter(([, valor]) => valor));
  return pedir(`/arboles?${parametros}`, { senal });
}

const datos = (respuesta) => respuesta.datos;
export const obtenerArbol = (id, senal) => pedir(`/arboles/${id}`, { senal }).then(datos);
export const obtenerEstadisticas = (senal) => pedir('/estadisticas', { senal }).then(datos);
export const crearArbol = (arbol) => pedir('/arboles', { metodo: 'POST', cuerpo: arbol }).then(datos);
export const reemplazarArbol = (id, arbol) => pedir(`/arboles/${id}`, { metodo: 'PUT', cuerpo: arbol }).then(datos);
export const modificarArbol = (id, cambios) => pedir(`/arboles/${id}`, { metodo: 'PATCH', cuerpo: cambios }).then(datos);
export const eliminarArbol = (id) => pedir(`/arboles/${id}`, { metodo: 'DELETE' });
export const registrarDescarga = (id) => pedir(`/arboles/${id}/descargas`, { metodo: 'POST' }).then(datos);

export function subirMiniatura(imagen) {
  const formulario = new FormData();
  formulario.append('archivo', imagen, 'miniatura.png');
  return pedir('/miniaturas', { metodo: 'POST', cuerpo: formulario }).then((r) => r.datos.miniatura);
}
