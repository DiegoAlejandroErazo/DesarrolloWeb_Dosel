const entero = new Intl.NumberFormat('es-CO');
const decimal = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
const fecha = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatoEntero = (n) => entero.format(n);
export const formatoMetros = (n) => `${decimal.format(n)} m`;
export const formatoFecha = (iso) => fecha.format(new Date(iso));
export const contar = (n, singular, plural = `${singular}s`) => `${entero.format(n)} ${n === 1 ? singular : plural}`;

/** "Palma de cera" -> "palma-de-cera", para nombrar archivos. */
export const aNombreDeArchivo = (texto) =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'arbol';
