import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export const RAIZ_BACKEND = join(dirname(fileURLToPath(import.meta.url)), '../..');

dotenv.config({ path: join(RAIZ_BACKEND, '.env'), quiet: true });

const host = process.env.DB_HOST ?? 'localhost';

export const entorno = {
  puerto: Number(process.env.PUERTO ?? 4000),
  origenPermitido: process.env.ORIGEN_PERMITIDO ?? 'http://localhost:5173',
  bd: {
    host,
    port: Number(process.env.DB_PUERTO ?? 3306),
    user: process.env.DB_USUARIO ?? 'root',
    password: process.env.DB_CLAVE ?? '',
    database: process.env.DB_NOMBRE ?? 'dosel',
    // MySQL 8 pide intercambiar una clave pública para autenticar sin TLS. Es
    // seguro en el mismo equipo; con un servidor remoto se debe usar TLS.
    allowPublicKeyRetrieval: ['localhost', '127.0.0.1', '::1'].includes(host),
  },
};

export const CARPETA_ARCHIVOS = join(RAIZ_BACKEND, 'archivos');
export const CARPETA_MINIATURAS = join(CARPETA_ARCHIVOS, 'miniaturas');
