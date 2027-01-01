import { randomUUID } from 'node:crypto';
import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CARPETA_MINIATURAS } from '../config/entorno.js';
import { ErrorHttp } from './error-http.js';

export async function guardarMiniatura(contenido) {
  await mkdir(CARPETA_MINIATURAS, { recursive: true });
  const nombre = `${randomUUID()}.png`;
  await writeFile(join(CARPETA_MINIATURAS, nombre), contenido);
  return nombre;
}

export async function comprobarMiniatura(nombre) {
  if (!nombre) return;
  try {
    await stat(join(CARPETA_MINIATURAS, nombre));
  } catch {
    throw new ErrorHttp(400, 'Hay datos por corregir.', [
      { campo: 'miniatura', mensaje: 'La miniatura indicada no existe en el servidor. Súbela primero.' },
    ]);
  }
}

export async function borrarMiniatura(nombre) {
  if (nombre) await rm(join(CARPETA_MINIATURAS, nombre), { force: true });
}
