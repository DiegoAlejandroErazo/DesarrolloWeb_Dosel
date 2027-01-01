import { bd } from '../config/bd.js';

const SELECCION = `
  SELECT c.id, c.nombre, c.descripcion, c.color, c.creado_en,
         COUNT(a.id) AS total_arboles
    FROM categorias c
    LEFT JOIN arboles a ON a.categoria_id = c.id`;

export async function listar() {
  const [filas] = await bd.query(`${SELECCION} GROUP BY c.id ORDER BY c.nombre`);
  return filas;
}

export async function buscarPorId(id) {
  const [[fila]] = await bd.execute(`${SELECCION} WHERE c.id = ? GROUP BY c.id`, [id]);
  return fila ?? null;
}

export async function crear({ nombre, descripcion, color }) {
  const [{ insertId }] = await bd.execute(
    'INSERT INTO categorias (nombre, descripcion, color) VALUES (?, ?, ?)',
    [nombre, descripcion, color],
  );
  return buscarPorId(insertId);
}

export async function actualizar(id, { nombre, descripcion, color }) {
  await bd.execute(
    'UPDATE categorias SET nombre = ?, descripcion = ?, color = ? WHERE id = ?',
    [nombre, descripcion, color, id],
  );
  return buscarPorId(id);
}

export async function eliminar(id) {
  await bd.execute('DELETE FROM categorias WHERE id = ?', [id]);
}
