/**
 * Validación en el cliente. Repite las reglas de la API para avisar al
 * instante; la API las vuelve a comprobar porque el cliente se puede saltar.
 */
export const LICENCIAS = ['CC0', 'CC BY', 'CC BY-SA', 'CC BY-NC'];

function largo(errores, datos, campo, articulo, minimo, maximo) {
  const valor = datos[campo].trim();
  if (!valor) errores[campo] = `Falta ${articulo}.`;
  else if (valor.length < minimo) errores[campo] = `Escribe al menos ${minimo} caracteres.`;
  else if (valor.length > maximo) errores[campo] = `Usa máximo ${maximo} caracteres.`;
}

export const separarEtiquetas = (texto) => [
  ...new Set(texto.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)),
];

export function validarFicha(datos) {
  const errores = {};
  largo(errores, datos, 'nombre', 'el nombre', 3, 80);
  largo(errores, datos, 'nombre_cientifico', 'el nombre científico', 3, 80);
  if (!datos.categoria_id) errores.categoria_id = 'Elige una categoría.';
  largo(errores, datos, 'descripcion', 'la descripción', 10, 400);
  largo(errores, datos, 'autor', 'el autor', 2, 80);
  const etiquetas = separarEtiquetas(datos.etiquetas);
  if (etiquetas.length > 6) errores.etiquetas = 'Usa máximo 6 etiquetas.';
  else if (etiquetas.some((e) => e.length < 2 || e.length > 30)) {
    errores.etiquetas = 'Cada etiqueta debe tener entre 2 y 30 caracteres.';
  }
  return errores;
}

export function validarCategoria(datos) {
  const errores = {};
  largo(errores, datos, 'nombre', 'el nombre', 3, 60);
  if (datos.descripcion.trim().length > 255) errores.descripcion = 'Usa máximo 255 caracteres.';
  return errores;
}
