/** Error con código de estado HTTP. El manejador de errores lo convierte en JSON. */
export class ErrorHttp extends Error {
  constructor(estado, mensaje, detalles = []) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}

export const noEncontrado = (que) => new ErrorHttp(404, `No existe ${que}.`);
