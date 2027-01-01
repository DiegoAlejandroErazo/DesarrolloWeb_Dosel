import { Router } from 'express';
import { bd } from '../config/bd.js';
import { estadisticas } from '../controladores/arbol.controlador.js';
import { subir } from '../controladores/miniatura.controlador.js';
import { recibirMiniatura } from '../middlewares/subida.js';
import { rutasArboles } from './arboles.rutas.js';
import { rutasCategorias } from './categorias.rutas.js';

export const rutas = Router();

rutas.get('/salud', async (_req, res) => {
  await bd.query('SELECT 1');
  res.json({ estado: 'ok', base_de_datos: 'conectada' });
});
rutas.get('/estadisticas', estadisticas);
rutas.use('/categorias', rutasCategorias);
rutas.use('/arboles', rutasArboles);
rutas.post('/miniaturas', recibirMiniatura, subir);
