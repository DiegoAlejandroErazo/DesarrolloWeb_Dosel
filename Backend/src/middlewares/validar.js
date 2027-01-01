import { ErrorHttp } from '../utilidades/error-http.js';

/**
 * Valida una parte de la petición (body, params o query) con un esquema de Zod.
 * Si es correcta, deja los datos limpios en req.valido; si no, responde 400 con
 * el detalle de cada campo.
 */
export const validar = (esquema, parte = 'body') => (req, _res, next) => {
  const resultado = esquema.safeParse(req[parte] ?? {});
  if (!resultado.success) {
    const detalles = resultado.error.issues.map(({ path, message }) => ({
      campo: path.join('.') || parte, // en objetos anidados: forma.altura
      mensaje: message,
    }));
    throw new ErrorHttp(400, 'Hay datos por corregir.', detalles);
  }
  req.valido = { ...req.valido, [parte]: resultado.data };
  next();
};
