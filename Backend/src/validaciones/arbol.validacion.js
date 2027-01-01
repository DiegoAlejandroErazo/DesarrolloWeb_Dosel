import { z } from 'zod';
import { texto } from './comunes.js';

export const LICENCIAS = ['CC0', 'CC BY', 'CC BY-SA', 'CC BY-NC'];
const SILUETAS = ['redonda', 'extendida', 'columnar', 'conica', 'llorona', 'palma'];
const HOJAS = [
  'roble', 'ovalada', 'redonda', 'arce', 'lanceolada', 'compuesta', 'plumosa',
  'digitada', 'aguja', 'acicula', 'escama', 'flor', 'racimo', 'palma',
];
const CORTEZAS = ['surcada', 'lisa', 'abedul', 'escamosa', 'anillada'];

const opcion = (nombre, valores) => z.enum(valores, { error: `${nombre} debe ser una de: ${valores.join(', ')}.` });
const numero = (nombre, minimo, maximo) =>
  z
    .number({ error: `${nombre} debe ser un número.` })
    .min(minimo, `${nombre} debe ser mínimo ${minimo}.`)
    .max(maximo, `${nombre} debe ser máximo ${maximo}.`);
const entero = (nombre, minimo, maximo) => numero(nombre, minimo, maximo).int(`${nombre} debe ser un número entero.`);
const color = (nombre) =>
  z.string({ error: `Falta ${nombre}.` }).regex(/^#[0-9a-f]{6}$/i, 'El color debe tener el formato #RRGGBB.');

/** Parámetros del modelo 3D. Los rangos evitan formas que bloqueen el navegador. */
export const esquemaForma = z.object({
  semilla: entero('La semilla', 0, 999999),
  silueta: opcion('La silueta', SILUETAS),
  altura: numero('La altura', 2, 60),
  grosor: numero('El grosor', 0.05, 4),
  inicio_copa: numero('El inicio de la copa', 0, 0.9),
  curvatura: numero('La curvatura', 0, 1),
  raices: numero('El tamaño de las raíces', 0, 1),
  ramas: entero('El número de ramas', 3, 90),
  niveles: entero('El número de niveles', 1, 3),
  bifurcaciones: entero('El número de bifurcaciones', 2, 12),
  angulo: entero('El ángulo', 10, 120),
  largo_ramas: numero('El largo de las ramas', 0.05, 0.9),
  gravedad: numero('La gravedad', -1, 1),
  hoja: opcion('El tipo de hoja', HOJAS),
  densidad: numero('La densidad', 0, 2),
  tamano_hoja: numero('El tamaño de la hoja', 0.1, 3),
  color_hoja: color('el color de la hoja'),
  color_hoja_2: color('el segundo color de la hoja'),
  corteza: opcion('La corteza', CORTEZAS),
  color_corteza: color('el color de la corteza'),
}, { error: 'Falta la forma del árbol.' });

const base = {
  categoria_id: z
    .number({ error: 'Elige una categoría.' })
    .int('La categoría no es válida.')
    .positive('La categoría no es válida.'),
  nombre: texto('El nombre', 3, 80),
  nombre_cientifico: texto('El nombre científico', 3, 80),
  descripcion: texto('La descripción', 10, 400),
  autor: texto('El autor', 2, 80),
  licencia: opcion('La licencia', LICENCIAS),
  triangulos: entero('El número de triángulos', 0, 5_000_000),
  ramilletes: entero('El número de ramilletes', 0, 1_000_000),
};

const opcionales = {
  origen: z.string().trim().max(60, 'El origen admite máximo 60 caracteres.'),
  // Sin rutas (../): solo letras, números y guiones.
  miniatura: z.string().regex(/^[a-z0-9-]+\.png$/i, 'La miniatura debe ser un .png.').nullable(),
  destacado: z.boolean({ error: 'Destacado debe ser verdadero o falso.' }),
  etiquetas: z
    .array(
      z.string().trim().toLowerCase()
        .min(2, 'Cada etiqueta debe tener al menos 2 caracteres.')
        .max(30, 'Cada etiqueta admite máximo 30 caracteres.'),
      { error: 'Las etiquetas deben enviarse como una lista.' },
    )
    .max(6, 'Puedes usar máximo 6 etiquetas.')
    .transform((lista) => [...new Set(lista)]),
};

/** POST y PUT: el registro completo. */
export const esquemaArbol = z.object({
  ...base,
  forma: esquemaForma,
  origen: opcionales.origen.default(''),
  miniatura: opcionales.miniatura.default(null),
  destacado: opcionales.destacado.default(false),
  etiquetas: opcionales.etiquetas.default([]),
});

/** PATCH: solo los campos que cambian, al menos uno. */
export const esquemaArbolParcial = z
  .object({ ...base, ...opcionales, forma: esquemaForma.partial() })
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, 'Envía al menos un campo para actualizar.');

/** Parámetros de búsqueda del catálogo. */
export const esquemaConsulta = z.object({
  buscar: z.string().trim().max(80, 'La búsqueda admite máximo 80 caracteres.').optional(),
  categoria: z.coerce
    .number({ error: 'La categoría debe ser un número.' })
    .int('La categoría debe ser un número entero.')
    .positive('La categoría debe ser mayor que cero.')
    .optional(),
  etiqueta: z.string().trim().toLowerCase().max(30).optional(),
  orden: z
    .enum(['recientes', 'nombre', 'altos', 'bajos', 'livianos', 'detallados', 'descargados'], {
      error: 'El orden debe ser: recientes, nombre, altos, bajos, livianos, detallados o descargados.',
    })
    .default('recientes'),
  pagina: z.coerce
    .number({ error: 'La página debe ser un número.' })
    .int('La página debe ser un número entero.')
    .min(1, 'La página mínima es 1.')
    .default(1),
  limite: z.coerce
    .number({ error: 'El límite debe ser un número.' })
    .int('El límite debe ser un número entero.')
    .min(1, 'El límite mínimo es 1.')
    .max(60, 'El límite máximo es 60.')
    .default(24),
});
