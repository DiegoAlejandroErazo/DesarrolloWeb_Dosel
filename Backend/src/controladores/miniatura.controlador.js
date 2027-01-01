import { guardarMiniatura } from '../utilidades/archivos.js';
import { ErrorHttp } from '../utilidades/error-http.js';

const FIRMA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const rechazar = (mensaje) => new ErrorHttp(400, 'Hay datos por corregir.', [{ campo: 'archivo', mensaje }]);

export async function subir(req, res) {
  if (!req.file) throw rechazar('Adjunta una imagen .png.');
  // Se revisa el contenido y no la extensión, que se puede cambiar a mano.
  if (!req.file.buffer.subarray(0, 8).equals(FIRMA_PNG)) throw rechazar('La miniatura debe ser un .png.');
  res.status(201).json({ datos: { miniatura: await guardarMiniatura(req.file.buffer) } });
}
