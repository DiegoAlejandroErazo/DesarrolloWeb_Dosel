import { app } from './app.js';
import { bd } from './config/bd.js';
import { entorno } from './config/entorno.js';

try {
  await bd.query('SELECT 1 FROM arboles LIMIT 1');
} catch (error) {
  console.error(`No se pudo usar la base de datos "${entorno.bd.database}": ${error.message || error.code}`);
  console.error('Revisa backend/.env y ejecuta "npm run bd:iniciar" antes de arrancar.');
  process.exit(1);
}

app.listen(entorno.puerto, (error) => {
  if (error) throw error;
  console.log(`API de Dosel lista en http://localhost:${entorno.puerto}/api`);
});
