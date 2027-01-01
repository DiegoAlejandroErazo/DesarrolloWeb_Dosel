import { Router } from 'express';
import * as controlador from '../controladores/arbol.controlador.js';
import { validar } from '../middlewares/validar.js';
import { esquemaArbol, esquemaArbolParcial, esquemaConsulta } from '../validaciones/arbol.validacion.js';
import { esquemaId } from '../validaciones/comunes.js';

const conId = validar(esquemaId, 'params');

export const rutasArboles = Router()
  .get('/', validar(esquemaConsulta, 'query'), controlador.listar)
  .get('/:id', conId, controlador.obtener)
  .post('/', validar(esquemaArbol), controlador.crear)
  .put('/:id', conId, validar(esquemaArbol), controlador.actualizar)
  .patch('/:id', conId, validar(esquemaArbolParcial), controlador.actualizar)
  .delete('/:id', conId, controlador.eliminar)
  .post('/:id/descargas', conId, controlador.registrarDescarga);
