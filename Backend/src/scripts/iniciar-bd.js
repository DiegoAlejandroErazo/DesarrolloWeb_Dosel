/**
 * Prepara el proyecto desde cero: crea la base de datos, carga los datos de
 * ejemplo y copia sus miniaturas.
 * ATENCIÓN: borra los datos anteriores. Uso: npm run bd:iniciar
 */
import { cp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import mysql from 'mysql2/promise';
import { CARPETA_ARCHIVOS, RAIZ_BACKEND, entorno } from '../config/entorno.js';

const { database, ...servidor } = entorno.bd;
let conexion;
try {
  conexion = await mysql.createConnection({ ...servidor, charset: 'utf8mb4', multipleStatements: true });
  for (const archivo of ['01-esquema.sql', '02-datos-iniciales.sql']) {
    const sql = await readFile(join(RAIZ_BACKEND, '../base-de-datos', archivo), 'utf8');
    // Los scripts usan el nombre "dosel"; aquí se respeta el definido en .env.
    await conexion.query(
      sql
        .replace(/(CREATE DATABASE IF NOT EXISTS|USE) dosel/g, (_t, orden) => `${orden} \`${database}\``),
    );
    console.log(`Ejecutado ${archivo}`);
  }
  await rm(CARPETA_ARCHIVOS, { recursive: true, force: true });
  await cp(join(RAIZ_BACKEND, 'semillas'), CARPETA_ARCHIVOS, { recursive: true });
  console.log(`Base de datos "${database}" lista con los árboles de ejemplo.`);
} catch (error) {
  console.error(`No se pudo preparar la base de datos: ${error.message || error.code}`);
  console.error('Verifica que MySQL esté encendido y que los datos de backend/.env sean correctos.');
  process.exitCode = 1;
} finally {
  await conexion?.end();
}
