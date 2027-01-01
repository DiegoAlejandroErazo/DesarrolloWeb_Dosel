import { Link } from 'react-router-dom';
import Barra from '../componentes/Barra.jsx';
import { useTitulo } from '../hooks/useTitulo.js';

export default function NoEncontrada() {
  useTitulo('Página no encontrada');
  return (
    <div className="pagina">
      <Barra />
      <main id="contenido" className="estado">
        <h1>Esta página no existe</h1>
        <p>Revisa la dirección o busca el árbol en el catálogo.</p>
        <Link to="/catalogo" className="boton boton-principal">Ir al catálogo</Link>
      </main>
    </div>
  );
}
