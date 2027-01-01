import { Router } from 'express';
import * as controlador from '../controladores/categoria.controlador.js';
import { validar } from '../middlewares/validar.js';
import { esquemaCategoria } from '../validaciones/categoria.validacion.js';
import { esquemaId } from '../validaciones/comunes.js';

const conId = validar(esquemaId, 'params');

export const rutasCategorias = Router()
  .get('/', controlador.listar)
  .get('/:id', conId, controlador.obtener)
  .post('/', validar(esquemaCategoria), controlador.crear)
  .put('/:id', conId, validar(esquemaCategoria), controlador.actualizar)
  .delete('/:id', conId, controlador.eliminar);
