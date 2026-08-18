import { BriefcaseMedical, LayoutGrid } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { AdminPanel } from './components/AdminPanel';
import { EstudioCard } from './components/EstudioCard';
import { MisTrabajosMedico } from './components/MisTrabajosMedico';
import { Navbar } from './components/Navbar';
import { LoginView } from './views/LoginView';
import { crearNuevoEncargo, enviarInforme, getEstudiosDisponibles, getEstudiosExternos, tomarEstudio } from './services/api';
import type { Estudio, Usuario } from './types';

type PestanaMedico = 'DISPONIBLES' | 'MIS_TRABAJOS';

export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [pestana, setPestana] = useState<PestanaMedico>('DISPONIBLES');
  const [estudios, setEstudios] = useState<Estudio[]>([]);
  const [, setSaldoMedico] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [procesandoId, setProcesandoId] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const cargarEstudios = useCallback(async (mostrarCarga = true) => {
    if (mostrarCarga) setCargando(true);
    try {
      const disponibles = await getEstudiosDisponibles();
      setEstudios((actuales) => {
        const persistentes = actuales.filter((e) => e.estado !== 'DISPONIBLE');
        const idsPersistentes = new Set(persistentes.map((e) => e.id));
        const publicados = disponibles.filter((e) => !idsPersistentes.has(e.id)).map((e) => ({ ...e, origen: e.origen || 'Centro Radiológico Asociado' }));
        return [...persistentes, ...publicados];
      });
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Ocurrió un error inesperado.');
    } finally {
      if (mostrarCarga) setCargando(false);
    }
  }, []);

  useEffect(() => { if (usuario) void cargarEstudios(); }, [cargarEstudios, usuario]);
  useEffect(() => {
    if (usuario?.rol !== 'ADMIN') return;
    void getEstudiosExternos().then((externos) => {
      setEstudios((actuales) => {
        const ids = new Set(actuales.map((estudio) => estudio.id));
        return [...actuales, ...externos.filter((estudio) => !ids.has(estudio.id))];
      });
    }).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'No fue posible cargar los estudios de la VM.'));
  }, [usuario]);
  useEffect(() => {
    if (!usuario) return undefined;
    const intervalo = window.setInterval(() => { void cargarEstudios(false); }, 15_000);
    return () => window.clearInterval(intervalo);
  }, [cargarEstudios, usuario]);
  const mostrarExito = (texto: string) => { setMensaje(texto); setError(null); };

  async function handleTomar(estudio: Estudio) {
    setProcesandoId(estudio.id); setMensaje(null);
    try {
      const response = await tomarEstudio(estudio.id);
      setEstudios((actuales) => actuales.map((item) => item.id === estudio.id ? { ...item, estado: 'EN_PROGRESO', medicoAsignado: usuario?.nombre ?? 'Profesional médico', asignadoEn: new Date().toISOString(), visorUrl: response.enlaceAlVisor ?? item.visorUrl } : item));
      mostrarExito('El estudio fue asignado correctamente. Ya está en Mis trabajos.');
      setPestana('MIS_TRABAJOS');
      await cargarEstudios(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No fue posible tomar el estudio.'); }
    finally { setProcesandoId(null); }
  }

  async function handleEnviarInforme(estudio: Estudio, informe: string, archivo?: Estudio['archivoAdjunto']) {
    setProcesandoId(estudio.id); setMensaje(null);
    try {
      await enviarInforme(estudio.id, informe);
      setEstudios((actuales) => actuales.map((item) => item.id === estudio.id ? { ...item, estado: 'VERIFICACION_PENDIENTE', informe, ...(archivo ? { archivoAdjunto: archivo } : {}) } : item));
      mostrarExito('Informe enviado con éxito. Pendiente de aprobación por administración para liberación de honorarios.');
      await cargarEstudios(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No fue posible enviar el informe.'); }
    finally { setProcesandoId(null); }
  }

  function handleAprobarPago(estudio: Estudio, montoFinal: number) {
    setEstudios((actuales) => actuales.map((item) => item.id === estudio.id ? { ...item, estado: 'APROBADO', montoPagado: montoFinal } : item));
    setSaldoMedico((actual) => actual + montoFinal);
    mostrarExito(`Informe aprobado y pago de $${montoFinal.toFixed(2)} liberado.`);
  }

  function handleSolicitarCorreccion(estudio: Estudio, nota: string) {
    setEstudios((actuales) => actuales.map((item) => item.id === estudio.id ? { ...item, estado: 'EN_PROGRESO', notaCorreccion: nota } : item));
    mostrarExito('La solicitud de corrección fue enviada al médico.');
  }

  function handleLiberarAsignacion(estudio: Estudio) {
    setEstudios((actuales) => actuales.map((item) => {
      if (item.id !== estudio.id) return item;
      const { medicoAsignado: _medico, informe: _informe, notaCorreccion: _nota, asignadoEn: _asignadoEn, ...estudioLiberado } = item;
      return { ...estudioLiberado, estado: 'DISPONIBLE' };
    }));
    mostrarExito('La asignación fue cancelada y el estudio volvió a estar disponible.');
  }

  async function handleCrearEncargo(encargo: { tipo: string; paciente: string; monto: number; origen: string }) {
    setCreando(true); setMensaje(null);
    try {
      const response = await crearNuevoEncargo(encargo.tipo, encargo.monto);
      setEstudios((actuales) => [...actuales.filter((item) => item.id !== response.estudio.id), { ...response.estudio, paciente: encargo.paciente, origen: encargo.origen, estado: 'PENDIENTE_PUBLICACION' }]);
      mostrarExito('Estudio recibido y agregado a la Bandeja de Entrada.');
      await cargarEstudios(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'No fue posible crear el encargo.'); }
    finally { setCreando(false); }
  }

  function handlePublicarEstudio(estudio: Estudio) {
    setEstudios((actuales) => actuales.some((item) => item.id === estudio.id)
      ? actuales.map((item) => item.id === estudio.id ? { ...item, estado: 'DISPONIBLE' } : item)
      : [...actuales, { ...estudio, estado: 'DISPONIBLE' }]);
    mostrarExito('Estudio publicado en el Marketplace. Notificación enviada a la red de radiólogos.');
  }

  function handleArchivarEstudio(estudio: Estudio) {
    setEstudios((actuales) => actuales.filter((item) => item.id !== estudio.id));
    mostrarExito('Estudio descartado y archivado.');
  }

  const disponibles = estudios.filter((e) => e.estado === 'DISPONIBLE');
  const misTrabajos = estudios.filter((e) => e.estado !== 'DISPONIBLE' && e.medicoAsignado === usuario?.nombre);

  if (!usuario) return <LoginView onAutenticar={(identidad) => { setUsuario(identidad); setError(null); setMensaje(null); }} />;

  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <Navbar onCerrarSesion={() => { setUsuario(null); setPestana('DISPONIBLES'); setMensaje(null); setError(null); }} usuario={usuario} />
    <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      {error && <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800"><span>{error}</span><button className="shrink-0 font-bold underline" onClick={() => void cargarEstudios()} type="button">Reintentar</button></div>}
      {mensaje && <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">{mensaje}</div>}
      {usuario.rol === 'ADMIN' ? <AdminPanel creando={creando} estudios={estudios} onAprobarPago={handleAprobarPago} onArchivarEstudio={handleArchivarEstudio} onCrearEncargo={handleCrearEncargo} onLiberarAsignacion={handleLiberarAsignacion} onPublicarEstudio={handlePublicarEstudio} onSolicitarCorreccion={handleSolicitarCorreccion} /> : <>
        <section className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="mb-2 text-sm font-bold text-cyan-700">PANEL DE TRABAJO</p><h1 className="text-3xl font-black tracking-tight sm:text-4xl">Estudios radiológicos</h1><p className="mt-3 max-w-2xl text-slate-600">Selecciona un estudio, revisa sus imágenes y entrega el diagnóstico.</p></div><div className="rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm"><span className="text-2xl font-black">{disponibles.length}</span><span className="ml-2 text-sm font-medium text-slate-500">disponibles</span></div></section>
        <nav className="mb-7 flex w-fit gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm" aria-label="Secciones del médico">
          <button className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold ${pestana === 'DISPONIBLES' ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-100'}`} onClick={() => setPestana('DISPONIBLES')} type="button"><LayoutGrid size={16} /> Disponibles</button>
          <button className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold ${pestana === 'MIS_TRABAJOS' ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-100'}`} onClick={() => setPestana('MIS_TRABAJOS')} type="button"><BriefcaseMedical size={16} /> Mis trabajos <span className="rounded-full bg-white/20 px-1.5 text-xs">{misTrabajos.length}</span></button>
        </nav>
        {cargando ? <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((item) => <div className="h-80 animate-pulse rounded-3xl border border-slate-200 bg-white" key={item} />)}</div>
          : pestana === 'MIS_TRABAJOS' ? <MisTrabajosMedico estudios={misTrabajos} onEnviarInforme={handleEnviarInforme} procesandoId={procesandoId} />
          : disponibles.length > 0 ? <div className="grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">{disponibles.map((estudio) => <EstudioCard estudio={estudio} key={estudio.id} onEnviarInforme={handleEnviarInforme} onTomar={handleTomar} procesando={procesandoId === estudio.id} />)}</div>
          : !error && <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center"><p className="text-xl font-bold text-slate-800">No hay estudios disponibles</p><p className="mt-2 text-sm text-slate-500">Los nuevos encargos aparecerán aquí.</p></div>}
      </>}
    </main>
  </div>;
}
