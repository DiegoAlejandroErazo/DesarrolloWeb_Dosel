import { Suspense, lazy } from 'react';
import { Navigate, Outlet, RouterProvider, createBrowserRouter } from 'react-router-dom';
import { ProveedorAvisos } from './componentes/Avisos.jsx';
import { Cargando } from './componentes/Estados.jsx';
import Catalogo from './paginas/Catalogo.jsx';
import Categorias from './paginas/Categorias.jsx';
import NoEncontrada from './paginas/NoEncontrada.jsx';
import Panel from './paginas/Panel.jsx';

// El estudio trae Three.js: se descarga aparte para que el resto abra rápido.
const Estudio = lazy(() => import('./paginas/Estudio.jsx'));

function Marco() {
  return (
    <ProveedorAvisos>
      <Suspense fallback={<Cargando texto="Abriendo el estudio" />}>
        <Outlet />
      </Suspense>
    </ProveedorAvisos>
  );
}

const enrutador = createBrowserRouter([
  {
    element: <Marco />,
    children: [
      { path: '/', element: <Navigate to="/estudio/portada" replace /> },
      // :id puede ser un número, "nuevo" o "portada" (el árbol destacado).
      { path: '/estudio/:id', element: <Estudio /> },
      { path: '/catalogo', element: <Catalogo /> },
      { path: '/categorias', element: <Categorias /> },
      { path: '/panel', element: <Panel /> },
      { path: '*', element: <NoEncontrada /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={enrutador} />;
}
