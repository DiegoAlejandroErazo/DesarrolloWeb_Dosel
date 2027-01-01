import { pedir } from './api.js';

export const listarCategorias = (senal) => pedir('/categorias', { senal }).then((r) => r.datos);
export const crearCategoria = (datos) => pedir('/categorias', { metodo: 'POST', cuerpo: datos }).then((r) => r.datos);
export const actualizarCategoria = (id, datos) =>
  pedir(`/categorias/${id}`, { metodo: 'PUT', cuerpo: datos }).then((r) => r.datos);
export const eliminarCategoria = (id) => pedir(`/categorias/${id}`, { metodo: 'DELETE' });
