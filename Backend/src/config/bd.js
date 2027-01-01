import mysql from 'mysql2/promise';
import { entorno } from './entorno.js';

export const bd = mysql.createPool({
  ...entorno.bd,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  decimalNumbers: true, // DECIMAL llega como número y no como texto
});

/** Ejecuta varias consultas como una sola unidad: se guardan todas o ninguna. */
export async function enTransaccion(tarea) {
  const conexion = await bd.getConnection();
  try {
    await conexion.beginTransaction();
    const resultado = await tarea(conexion);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}
