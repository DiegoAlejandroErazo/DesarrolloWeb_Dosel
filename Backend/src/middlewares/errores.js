import multer from 'multer';
import { ErrorHttp } from '../utilidades/error-http.js';

export function rutaNoEncontrada(req, _res, next) {
  next(new ErrorHttp(404, `No existe la ruta ${req.method} ${req.path}.`));
}

/** Traduce errores conocidos de librerías a un código HTTP con mensaje claro. */
function traducir(error) {
  if (error instanceof ErrorHttp) return error;
  if (error.type === 'entity.parse.failed') {
    return new ErrorHttp(400, 'El cuerpo de la petición no es un JSON válido.');
  }
  if (error instanceof multer.MulterError) {
    return error.code === 'LIMIT_FILE_SIZE'
      ? new ErrorHttp(413, 'El archivo supera el tamaño permitido.')
      : new ErrorHttp(400, 'Envía un solo archivo en el campo "archivo".');
  }
  switch (error.code) {
    case 'ER_DUP_ENTRY':
      return new ErrorHttp(409, 'Ya existe un registro con ese nombre.', [
        { campo: 'nombre', mensaje: 'Ese nombre ya está en uso.' },
      ]);
    case 'ER_NO_REFERENCED_ROW_2':
      return new ErrorHttp(400, 'Hay datos por corregir.', [
        { campo: 'categoria_id', mensaje: 'La categoría elegida no existe.' },
      ]);
    case 'ER_ROW_IS_REFERENCED_2':
      return new ErrorHttp(409, 'No se puede eliminar: la categoría todavía tiene árboles.');
    default:
      return null;
  }
}

// Express reconoce un manejador de errores por sus cuatro parámetros.
export function manejarErrores(error, _req, res, _next) {
  const conocido = traducir(error);
  if (!conocido) console.error(error);
  const { estado, message, detalles } =
    conocido ?? new ErrorHttp(500, 'Ocurrió un error en el servidor. Intenta de nuevo.');
  res.status(estado).json({ error: { mensaje: message, detalles } });
}
