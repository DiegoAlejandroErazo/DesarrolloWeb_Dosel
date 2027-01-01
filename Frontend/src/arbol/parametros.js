/** Descripción de los controles del inspector. Los rangos son los mismos que valida la API. */
export const SILUETAS = {
  redonda: 'Redonda', extendida: 'Extendida', columnar: 'Columnar', conica: 'Cónica', llorona: 'Llorona', palma: 'Palma',
};
export const HOJAS = {
  roble: 'Lobulada', ovalada: 'Ovalada', redonda: 'Redonda', arce: 'Palmeada', lanceolada: 'Lanceolada',
  compuesta: 'Compuesta', plumosa: 'Plumosa', digitada: 'Digitada', aguja: 'Agujas', acicula: 'Acículas',
  escama: 'Escamas', flor: 'Flor', racimo: 'Racimo', palma: 'Penca',
};
export const CORTEZAS = {
  surcada: 'Surcada', lisa: 'Lisa', abedul: 'Abedul', escamosa: 'Escamosa', anillada: 'Anillada',
};

const c = (campo, nombre, min, max, paso, unidad = '') => ({ campo, nombre, min, max, paso, unidad });

export const TRONCO = [
  c('altura', 'Altura', 2, 60, 0.5, 'm'),
  c('grosor', 'Grosor', 0.05, 4, 0.05, 'm'),
  c('curvatura', 'Curvatura', 0, 1, 0.01),
  c('raices', 'Raíces', 0, 1, 0.01),
];
export const RAMAS = [
  c('ramas', 'Cantidad', 3, 90, 1),
  c('niveles', 'Niveles', 1, 3, 1),
  c('bifurcaciones', 'Bifurcaciones', 2, 12, 1),
  c('inicio_copa', 'Inicio de la copa', 0, 0.9, 0.01),
  c('angulo', 'Ángulo', 10, 120, 1, '°'),
  c('largo_ramas', 'Largo', 0.05, 0.9, 0.01),
  c('gravedad', 'Gravedad', -1, 1, 0.01),
];
export const FOLLAJE = [
  c('densidad', 'Densidad', 0, 2, 0.01),
  c('tamano_hoja', 'Tamaño', 0.1, 3, 0.01, 'm'),
];
/** Una palma no se ramifica: solo tiene pencas. */
export const PENCAS = [
  c('ramas', 'Cantidad', 3, 60, 1),
  c('largo_ramas', 'Largo', 0.05, 0.6, 0.01),
  c('tamano_hoja', 'Ancho', 0.1, 0.8, 0.01),
  c('gravedad', 'Caída', -1, 1, 0.01),
];

export const ESTACIONES = {
  Primavera: { color_hoja: '#A9CF5C', color_hoja_2: '#6FA03A', densidad: 0.8 },
  Verano: { color_hoja: '#7FA83C', color_hoja_2: '#477428', densidad: 1.05 },
  Otoño: { color_hoja: '#E89A2C', color_hoja_2: '#B8431F', densidad: 0.75 },
  Invierno: { densidad: 0 },
};

export const nuevaSemilla = () => Math.floor(Math.random() * 1_000_000);

export const formaInicial = () => ({
  semilla: nuevaSemilla(), silueta: 'redonda', altura: 12, grosor: 0.6, inicio_copa: 0.25, curvatura: 0.3,
  raices: 0.5, ramas: 24, niveles: 3, bifurcaciones: 6, angulo: 58, largo_ramas: 0.4, gravedad: 0,
  hoja: 'ovalada', densidad: 1, tamano_hoja: 0.5, color_hoja: '#7FA83C', color_hoja_2: '#4C7A2A',
  corteza: 'surcada', color_corteza: '#6E5642',
});

/** Al pasar de árbol a palma (o al revés) hay parámetros que cambian de sentido. */
export function cambiarSilueta(forma, silueta) {
  if (silueta === 'palma' && forma.silueta !== 'palma') {
    return { silueta, hoja: 'palma', ramas: 24, largo_ramas: 0.3, tamano_hoja: 0.42, gravedad: 0.5, grosor: 0.4, corteza: 'anillada' };
  }
  if (silueta !== 'palma' && forma.silueta === 'palma') {
    const { semilla, altura, ...base } = formaInicial();
    return { ...base, silueta };
  }
  return { silueta };
}
