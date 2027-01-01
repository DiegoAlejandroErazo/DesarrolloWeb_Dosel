import { bd, enTransaccion } from '../config/bd.js';

const CAMPOS_FORMA = [
  'semilla', 'silueta', 'altura', 'grosor', 'inicio_copa', 'curvatura', 'raices', 'ramas', 'niveles',
  'bifurcaciones', 'angulo', 'largo_ramas', 'gravedad', 'hoja', 'densidad', 'tamano_hoja', 'color_hoja',
  'color_hoja_2', 'corteza', 'color_corteza',
];

const SELECCION = `
  SELECT a.*, c.nombre AS categoria_nombre, c.color AS categoria_color,
         ${CAMPOS_FORMA.map((campo) => `f.${campo}`).join(', ')},
         (SELECT GROUP_CONCAT(e.nombre ORDER BY e.nombre SEPARATOR ',')
            FROM arbol_etiqueta ae
            JOIN etiquetas e ON e.id = ae.etiqueta_id
           WHERE ae.arbol_id = a.id) AS etiquetas
    FROM arboles a
    JOIN categorias c ON c.id = a.categoria_id
    JOIN formas f ON f.arbol_id = a.id`;

const ORDENES = {
  recientes: 'a.creado_en DESC, a.id DESC',
  nombre: 'a.nombre ASC',
  altos: 'f.altura DESC, a.nombre ASC',
  bajos: 'f.altura ASC, a.nombre ASC',
  livianos: 'a.triangulos ASC, a.id ASC',
  detallados: 'a.triangulos DESC, a.id ASC',
  descargados: 'a.descargas DESC, a.nombre ASC',
};

/** Convierte la fila de MySQL en el objeto que entrega la API. */
function aArbol(fila) {
  if (!fila) return null;
  const { categoria_id, categoria_nombre, categoria_color, etiquetas, ...resto } = fila;
  const forma = {};
  for (const campo of CAMPOS_FORMA) {
    forma[campo] = resto[campo];
    delete resto[campo];
  }
  return {
    ...resto,
    destacado: Boolean(fila.destacado),
    categoria: { id: categoria_id, nombre: categoria_nombre, color: categoria_color },
    etiquetas: etiquetas ? etiquetas.split(',') : [],
    miniatura_url: fila.miniatura ? `/archivos/miniaturas/${fila.miniatura}` : null,
    forma,
  };
}

function construirFiltro({ buscar, categoria, etiqueta }) {
  const condiciones = [];
  const valores = [];
  if (buscar) {
    // Se escapan % y _ para que se busquen como texto y no como comodines.
    const patron = `%${buscar.replace(/[\\%_]/g, '\\$&')}%`;
    condiciones.push(`(a.nombre LIKE ? OR a.nombre_cientifico LIKE ? OR a.origen LIKE ? OR EXISTS (
      SELECT 1 FROM arbol_etiqueta ae JOIN etiquetas e ON e.id = ae.etiqueta_id
       WHERE ae.arbol_id = a.id AND e.nombre LIKE ?))`);
    valores.push(patron, patron, patron, patron);
  }
  if (categoria) {
    condiciones.push('a.categoria_id = ?');
    valores.push(categoria);
  }
  if (etiqueta) {
    condiciones.push(`EXISTS (
      SELECT 1 FROM arbol_etiqueta ae JOIN etiquetas e ON e.id = ae.etiqueta_id
       WHERE ae.arbol_id = a.id AND e.nombre = ?)`);
    valores.push(etiqueta);
  }
  return { donde: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '', valores };
}

export async function listar({ orden, pagina, limite, ...filtros }) {
  const { donde, valores } = construirFiltro(filtros);
  const [[{ total }]] = await bd.query(`SELECT COUNT(*) AS total FROM arboles a ${donde}`, valores);
  const [filas] = await bd.query(
    `${SELECCION} ${donde} ORDER BY ${ORDENES[orden]} LIMIT ? OFFSET ?`,
    [...valores, limite, (pagina - 1) * limite],
  );
  return { arboles: filas.map(aArbol), total };
}

export async function buscarPorId(id) {
  const [[fila]] = await bd.execute(`${SELECCION} WHERE a.id = ?`, [id]);
  return aArbol(fila);
}

/** Reemplaza las etiquetas del árbol, creando las que aún no existan. */
async function guardarEtiquetas(conexion, arbolId, etiquetas) {
  await conexion.execute('DELETE FROM arbol_etiqueta WHERE arbol_id = ?', [arbolId]);
  if (etiquetas.length === 0) return;
  await conexion.query('INSERT IGNORE INTO etiquetas (nombre) VALUES ?', [etiquetas.map((e) => [e])]);
  await conexion.query(
    'INSERT INTO arbol_etiqueta (arbol_id, etiqueta_id) SELECT ?, id FROM etiquetas WHERE nombre IN (?)',
    [arbolId, etiquetas],
  );
}

/** Quita las etiquetas que ya no usa ningún árbol. */
const limpiarEtiquetas = (conexion) =>
  conexion.query(`
    DELETE e FROM etiquetas e
      LEFT JOIN arbol_etiqueta ae ON ae.etiqueta_id = e.id
     WHERE ae.etiqueta_id IS NULL`);

// Un árbol ocupa tres tablas (arboles, formas y arbol_etiqueta): se escriben en
// una transacción para que nunca quede guardado a medias.
export async function crear({ etiquetas = [], forma, ...ficha }) {
  const id = await enTransaccion(async (conexion) => {
    const [{ insertId }] = await conexion.query('INSERT INTO arboles SET ?', ficha);
    await conexion.query('INSERT INTO formas SET ?', { arbol_id: insertId, ...forma });
    await guardarEtiquetas(conexion, insertId, etiquetas);
    return insertId;
  });
  return buscarPorId(id);
}

export async function actualizar(id, { etiquetas, forma, ...ficha }) {
  await enTransaccion(async (conexion) => {
    if (Object.keys(ficha).length > 0) {
      await conexion.query('UPDATE arboles SET ? WHERE id = ?', [ficha, id]);
    }
    if (forma && Object.keys(forma).length > 0) {
      await conexion.query('UPDATE formas SET ? WHERE arbol_id = ?', [forma, id]);
    }
    if (etiquetas) {
      await guardarEtiquetas(conexion, id, etiquetas);
      await limpiarEtiquetas(conexion);
    }
  });
  return buscarPorId(id);
}

export async function eliminar(id) {
  await enTransaccion(async (conexion) => {
    await conexion.execute('DELETE FROM arboles WHERE id = ?', [id]);
    await limpiarEtiquetas(conexion);
  });
}

export async function sumarDescarga(id) {
  await bd.execute(
    'UPDATE arboles SET descargas = descargas + 1, actualizado_en = actualizado_en WHERE id = ?',
    [id],
  );
}

/** Indica si algún árbol sigue usando una miniatura, antes de borrarla del disco. */
export async function miniaturaEnUso(nombre) {
  const [[{ usos }]] = await bd.execute('SELECT COUNT(*) AS usos FROM arboles WHERE miniatura = ?', [nombre]);
  return usos > 0;
}

export async function resumir() {
  const [[fila]] = await bd.query(`
    SELECT COUNT(*) AS arboles,
           COALESCE(SUM(a.descargas), 0) AS descargas,
           COALESCE(SUM(a.triangulos), 0) AS triangulos,
           COALESCE(MAX(f.altura), 0) AS altura_maxima,
           (SELECT COUNT(*) FROM categorias) AS categorias
      FROM arboles a
      JOIN formas f ON f.arbol_id = a.id`);
  return Object.fromEntries(Object.entries(fila).map(([clave, valor]) => [clave, Number(valor)]));
}
