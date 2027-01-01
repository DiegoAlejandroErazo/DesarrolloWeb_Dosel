import { GizmoHelper, GizmoViewport, Grid, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Component, useDeferredValue, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CAMPO_DE_VISION, crearLuces, encuadrar, orientarLuces } from '../arbol/escena.js';
import { construirArbol, liberarArbol, viento } from '../arbol/modelo.js';

const VISTAS = {
  perspectiva: null,
  frente: new THREE.Vector3(0, 0.02, 1),
  lado: new THREE.Vector3(1, 0.02, 0),
  arriba: new THREE.Vector3(0, 1, 0.001),
};

function Arbol({ forma, escena, vista, alGenerar }) {
  const { invalidate, camera, size, controls, scene } = useThree();
  // Mientras se arrastra un deslizador, React atiende primero el control.
  const formaDiferida = useDeferredValue(forma);
  const arbol = useMemo(() => construirArbol(formaDiferida), [formaDiferida]);
  const luces = useMemo(crearLuces, []);
  const encuadre = useRef(null);

  useEffect(() => {
    scene.add(luces.sol, luces.sol.target, luces.cielo);
    return () => { scene.remove(luces.sol, luces.sol.target, luces.cielo); luces.sol.dispose(); };
  }, [scene, luces]);

  useEffect(() => {
    alGenerar({ ...arbol.datos, altura: arbol.limites.max.y });
    viento.altura.value = Math.max(1, arbol.limites.max.y);
    invalidate();
    return () => liberarArbol(arbol.grupo);
  }, [arbol, alGenerar, invalidate]);

  useEffect(() => { orientarLuces(luces, escena.hora, arbol.limites); invalidate(); }, [luces, escena.hora, arbol, invalidate]);

  // Acabado en malla: se cambia el material sin volver a generar el árbol.
  useEffect(() => {
    if (!escena.malla) return undefined;
    const alambre = new THREE.MeshBasicMaterial({ color: '#c9e59a', wireframe: true, transparent: true, opacity: 0.16 });
    const originales = arbol.grupo.children.map((m) => m.material);
    arbol.grupo.children.forEach((m) => { m.material = alambre; m.castShadow = false; });
    invalidate();
    return () => {
      arbol.grupo.children.forEach((m, i) => { m.material = originales[i]; m.castShadow = true; });
      alambre.dispose();
      invalidate();
    };
  }, [arbol, escena.malla, invalidate]);

  // La cámara se reencuadra al cambiar de árbol, de vista o si el tamaño cambia mucho.
  useEffect(() => {
    if (!controls) return;
    const alto = arbol.limites.max.y;
    const ancho = arbol.datos.ancho;
    const previo = encuadre.current;
    const parecido = previo && previo.vista === vista.version && previo.nombre === vista.nombre
      && Math.max(alto / previo.alto, previo.alto / alto, ancho / previo.ancho, previo.ancho / ancho) < 1.3;
    if (parecido) return;
    encuadre.current = { alto, ancho, vista: vista.version, nombre: vista.nombre };
    const { objetivo, posicion, distancia } = encuadrar(arbol.limites, size.width / size.height, 1.14);
    objetivo.y -= alto * 0.05; // deja aire para la barra de herramientas
    posicion.y -= alto * 0.05;
    const direccion = VISTAS[vista.nombre];
    camera.position.copy(direccion ? objetivo.clone().addScaledVector(direccion.clone().normalize(), distancia) : posicion);
    camera.near = distancia / 80;
    camera.far = distancia * 12;
    camera.updateProjectionMatrix();
    controls.target.copy(objetivo);
    controls.minDistance = distancia * 0.12;
    controls.maxDistance = distancia * 2.6;
    controls.update();
    invalidate();
  }, [arbol, vista, controls, camera, size, invalidate]);

  return (
    <>
      <primitive object={arbol.grupo} />
      {escena.escala && <Persona x={arbol.limites.max.x * 0.55 + 1.6} />}
    </>
  );
}

/** Silueta de 1,70 m para comparar tamaños. */
function Persona({ x }) {
  const cuerpo = useMemo(() => new THREE.LatheGeometry(
    [[0, 0], [0.13, 0], [0.12, 0.45], [0.17, 0.85], [0.15, 1.05], [0.23, 1.32], [0.2, 1.4], [0.06, 1.44], [0.06, 1.48]].map(([a, b]) => new THREE.Vector2(a, b)), 18,
  ), []);
  return (
    <group position={[x, 0, 1.5]}>
      <mesh geometry={cuerpo} castShadow><meshStandardMaterial color="#d8cdb8" roughness={0.9} /></mesh>
      <mesh position={[0, 1.59, 0]} castShadow><sphereGeometry args={[0.115, 18, 14]} /><meshStandardMaterial color="#d8cdb8" roughness={0.9} /></mesh>
    </group>
  );
}

function Suelo({ cuadricula, tono }) {
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[400, 48]} />
        <shadowMaterial color="#0b0f09" opacity={0.42} />
      </mesh>
      {cuadricula && (
        <Grid
          position={[0, 0.01, 0]} infiniteGrid cellSize={1} sectionSize={5} cellThickness={0.6} sectionThickness={1}
          cellColor={tono} sectionColor={tono} fadeDistance={70} fadeStrength={2.4}
        />
      )}
    </>
  );
}

/** Mueve el viento y cuenta las llamadas de dibujo de cada cuadro. */
function Pulso({ fuerza, alDibujar }) {
  const { gl } = useThree();
  const previas = useRef(0);
  viento.fuerza.value = fuerza;
  useFrame((_, delta) => {
    if (fuerza > 0) viento.tiempo.value += Math.min(delta, 0.05);
    const { calls } = gl.info.render;
    if (calls !== previas.current) { previas.current = calls; alDibujar(calls); }
  });
  return null;
}

class LimiteDeError extends Component {
  state = { fallo: false };
  static getDerivedStateFromError() { return { fallo: true }; }
  render() {
    return this.state.fallo
      ? <p className="visor-mensaje" role="alert">No se pudo iniciar la vista 3D. Comprueba que tu navegador tenga WebGL activado.</p>
      : this.props.children;
  }
}

export default function VisorArbol({ forma, nombre, escena, vista, alGenerar, alDibujar }) {
  return (
    <LimiteDeError>
      <div className="visor" role="img" aria-label={`Modelo 3D de ${nombre || 'un árbol nuevo'}. Arrastra para girar y usa la rueda para acercarte.`}>
        <Canvas
          camera={{ fov: CAMPO_DE_VISION, position: [8, 8, 30], near: 0.1, far: 1000 }}
          dpr={[1, 2]}
          shadows="percentage"
          frameloop={escena.viento > 0 || escena.giro ? 'always' : 'demand'}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        >
          <Arbol forma={forma} escena={escena} vista={vista} alGenerar={alGenerar} />
          <Suelo cuadricula={escena.cuadricula} tono={escena.fondo === 'dia' ? '#7d8f78' : '#7c8c6e'} />
          <Pulso fuerza={escena.viento} alDibujar={alDibujar} />
          <OrbitControls makeDefault enableDamping={false} maxPolarAngle={Math.PI * 0.52} autoRotate={escena.giro} autoRotateSpeed={1.2} />
          <GizmoHelper alignment="top-right" margin={[58, 58]}>
            <GizmoViewport axisColors={['#d9705f', '#8fc04a', '#5f9fd6']} labelColor="#10150f" />
          </GizmoHelper>
        </Canvas>
      </div>
    </LimiteDeError>
  );
}
