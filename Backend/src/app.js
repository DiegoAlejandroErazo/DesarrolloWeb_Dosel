import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { CARPETA_ARCHIVOS, entorno } from './config/entorno.js';
import { manejarErrores, rutaNoEncontrada } from './middlewares/errores.js';
import { rutas } from './rutas/index.js';

export const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: entorno.origenPermitido }));
app.use(morgan('dev'));
app.use(express.json({ limit: '100kb' }));

app.use('/archivos', express.static(CARPETA_ARCHIVOS, { maxAge: '7d', index: false, fallthrough: true }));
app.use('/api', rutas);

app.use(rutaNoEncontrada);
app.use(manejarErrores);
