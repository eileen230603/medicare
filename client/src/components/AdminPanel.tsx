import {
  Activity,
  Archive,
  BadgeCheck,
  Ban,
  BarChart3,
  CircleDollarSign,
  ClipboardPlus,
  Download,
  ExternalLink,
  FileClock,
  FileSearch,
  FileText,
  History,
  Inbox,
  LayoutDashboard,
  RotateCcw,
  Send,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import type { Estudio, MetricasAdmin } from "../types";

interface NuevoEncargo {
  tipo: string;
  paciente: string;
  monto: number;
  origen: string;
}
interface MedicoDirectorio {
  id: string;
  nombre: string;
  email: string;
  especialidad: string;
  licencia: string;
  estado: "APROBADO" | "PENDIENTE_VALIDACION";
}
type PestanaAdmin = "BANDEJA" | "MONITOREO" | "MEDICOS" | "FINANZAS";

interface AdminPanelProps {
  estudios: Estudio[];
  creando: boolean;
  onCrearEncargo: (encargo: NuevoEncargo) => Promise<void>;
  onAprobarPago: (estudio: Estudio, montoFinal: number) => void;
  onSolicitarCorreccion: (estudio: Estudio, nota: string) => void;
  onLiberarAsignacion: (estudio: Estudio) => void;
  onPublicarEstudio: (estudio: Estudio) => void;
  onArchivarEstudio: (estudio: Estudio) => void;
}

const money = new Intl.NumberFormat("es-BO", {
  style: "currency",
  currency: "USD",
});
const medicosIniciales: MedicoDirectorio[] = [
  {
    id: "medico-001",
    nombre: "Elena Vargas",
    email: "elena.vargas@medicos.demo",
    especialidad: "Radiología",
    licencia: "RM-4821",
    estado: "APROBADO",
  },
  {
    id: "medico-002",
    nombre: "Mateo Salazar",
    email: "mateo.salazar@medicos.demo",
    especialidad: "Neurorradiología",
    licencia: "RM-7304",
    estado: "PENDIENTE_VALIDACION",
  },
  {
    id: "medico-003",
    nombre: "Lucía Andrade",
    email: "lucia.andrade@medicos.demo",
    especialidad: "Imagen musculoesquelética",
    licencia: "RM-6159",
    estado: "APROBADO",
  },
];

export function AdminPanel({
  estudios: todosEstudios,
  creando,
  onCrearEncargo,
  onAprobarPago,
  onSolicitarCorreccion,
  onLiberarAsignacion,
  onPublicarEstudio,
  onArchivarEstudio,
}: AdminPanelProps) {
  const estudios = todosEstudios.filter(
    (e) => e.estado !== "PENDIENTE_PUBLICACION",
  );
  const [pestana, setPestana] = useState<PestanaAdmin>("BANDEJA");
  const [form, setForm] = useState<NuevoEncargo>({
    tipo: "",
    paciente: "",
    monto: 25,
    origen: "",
  });
  const [medicos, setMedicos] = useState(medicosIniciales);
  const [estudioRevision, setEstudioRevision] = useState<Estudio | null>(null);
  const [estudioVisor, setEstudioVisor] = useState<Estudio | null>(null);
  const [montoFinal, setMontoFinal] = useState(0);
  const [mostrarRechazo, setMostrarRechazo] = useState(false);
  const [notaCorreccion, setNotaCorreccion] = useState("");

  const metricas = useMemo<MetricasAdmin>(() => {
    const ingresosTotales = estudios.reduce(
      (total, estudio) => total + (estudio.montoPagado ?? 0),
      0,
    );
    return {
      totalEstudios: estudios.filter(
        (e) =>
          e.estado === "EN_PROGRESO" || e.estado === "VERIFICACION_PENDIENTE",
      ).length,
      ingresosTotales,
      comisionesPlataforma: ingresosTotales * 0.15,
      medicosActivos: medicos.filter((m) => m.estado === "APROBADO").length,
    };
  }, [estudios, medicos]);

  const transacciones = estudios
    .filter((e) => e.estado === "APROBADO" && e.montoPagado !== undefined)
    .map((e, index) => ({
      ...e,
      fecha: new Date(Date.now() - index * 86_400_000),
      comision: (e.montoPagado ?? 0) * 0.15,
    }));

  function tiempoTranscurrido(fecha?: string) {
    if (!fecha) return "Tiempo no registrado";
    const minutos = Math.max(
      0,
      Math.floor((Date.now() - new Date(fecha).getTime()) / 60_000),
    );
    if (minutos < 60) return `${minutos} min transcurridos`;
    const horas = Math.floor(minutos / 60);
    return `${horas} h ${minutos % 60} min transcurridos`;
  }

  async function crear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onCrearEncargo(form);
    setForm({ tipo: "", paciente: "", monto: 25, origen: "" });
  }

  function abrirRevision(estudio: Estudio) {
    setEstudioRevision(estudio);
    setMontoFinal(0);
    setNotaCorreccion("");
    setMostrarRechazo(false);
  }
  function cerrarRevision() {
    setEstudioRevision(null);
    setMostrarRechazo(false);
    setNotaCorreccion("");
  }
  function aprobar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!estudioRevision || montoFinal <= 0) return;
    onAprobarPago(estudioRevision, montoFinal);
    cerrarRevision();
  }
  function rechazar() {
    if (!estudioRevision || !notaCorreccion.trim()) return;
    onSolicitarCorreccion(estudioRevision, notaCorreccion.trim());
    cerrarRevision();
  }
  function alternarEstado(id: string) {
    setMedicos((actuales) =>
      actuales.map((m) =>
        m.id === id
          ? {
              ...m,
              estado:
                m.estado === "APROBADO" ? "PENDIENTE_VALIDACION" : "APROBADO",
            }
          : m,
      ),
    );
  }

  const tabs = [
    { id: "BANDEJA" as const, label: "Bandeja de Entrada", icon: Inbox },
    {
      id: "MONITOREO" as const,
      label: "Monitoreo en Vivo",
      icon: LayoutDashboard,
    },
    { id: "MEDICOS" as const, label: "Directorio de Médicos", icon: Users },
    { id: "FINANZAS" as const, label: "Historial Financiero", icon: History },
  ];
  const recibidos = todosEstudios.filter(
    (e) => e.estado === "PENDIENTE_PUBLICACION",
  );

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-bold text-cyan-700">CONTROL GLOBAL</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
          Suite administrativa
        </h1>
        <p className="mt-3 text-slate-600">
          Supervisa operaciones, especialistas y liquidaciones desde un solo
          lugar.
        </p>
      </header>

      <nav
        className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm"
        aria-label="Módulos administrativos"
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${pestana === id ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"}`}
            key={id}
            onClick={() => setPestana(id)}
            type="button"
          >
            <Icon size={16} />
            {label}
            {id === "BANDEJA" && recibidos.length > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 text-[10px] text-slate-950">
                {recibidos.length}
              </span>
            )}
          </button>
        ))}
      </nav>

      {pestana === "BANDEJA" && (
        <section className="space-y-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-black text-slate-950">
                Bandeja de Entrada / Estudios Recibidos
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Valida los estudios enviados por hospitales antes de publicarlos
                en la red.
              </p>
            </div>
            <span className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">
              {recibidos.length} pendientes
            </span>
          </div>
          {recibidos.length > 0 ? (
            <div className="grid gap-5 lg:grid-cols-2">
              {recibidos.map((e) => (
                <article
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  key={e.id}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-cyan-700">
                        {e.origen}
                      </p>
                      <h3 className="mt-2 text-lg font-black text-slate-900">
                        {e.tipo}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        Paciente: {e.paciente ?? "Paciente simulado"} · {e.id}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-700">
                      PENDIENTE PUBLICACIÓN
                    </span>
                  </div>
                  <button
                    className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                    disabled={!e.visorUrl}
                    onClick={() => setEstudioVisor(e)}
                    type="button"
                  >
                    Ver Estudio <ExternalLink size={15} />
                  </button>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <button
                      className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-3 text-sm font-bold text-white hover:bg-cyan-700"
                      onClick={() => {
                        onPublicarEstudio(e);
                        setPestana("MONITOREO");
                      }}
                      type="button"
                    >
                      <Send size={16} /> Publicar en Marketplace
                    </button>
                    <button
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                      onClick={() => onArchivarEstudio(e)}
                      type="button"
                    >
                      <Archive size={16} /> Descartar / Archivar
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <Inbox className="mx-auto text-slate-300" size={38} />
              <p className="mt-3 font-bold text-slate-700">
                No hay estudios pendientes
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Los envíos de hospitales aparecerán aquí.
              </p>
            </div>
          )}
        </section>
      )}

      {pestana === "MONITOREO" && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total liquidado",
                value: money.format(metricas.ingresosTotales),
                icon: CircleDollarSign,
                color: "text-emerald-600 bg-emerald-50",
              },
              {
                label: "Comisiones acumuladas",
                value: money.format(metricas.comisionesPlataforma),
                icon: Activity,
                color: "text-cyan-600 bg-cyan-50",
              },
              {
                label: "Estudios en proceso",
                value: String(metricas.totalEstudios),
                icon: FileClock,
                color: "text-amber-600 bg-amber-50",
              },
              {
                label: "Médicos aprobados",
                value: String(metricas.medicosActivos),
                icon: UserCheck,
                color: "text-violet-600 bg-violet-50",
              },
            ].map(({ label, value, icon: Icon, color }) => (
              <article
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                key={label}
              >
                <div
                  className={`mb-4 grid size-10 place-items-center rounded-xl ${color}`}
                >
                  <Icon size={20} />
                </div>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-black text-slate-950">
                  {value}
                </p>
              </article>
            ))}
          </section>

          <section className="grid gap-6 xl:grid-cols-[0.72fr_1.6fr]">
            <form
              className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              onSubmit={crear}
            >
              <div className="mb-6 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-cyan-50 text-cyan-700">
                  <ClipboardPlus size={20} />
                </div>
                <div>
                  <h2 className="font-bold">Crear nuevo encargo</h2>
                  <p className="text-xs text-slate-500">
                    Publica un estudio en la red
                  </p>
                </div>
              </div>
              <div className="space-y-4">
                <label className="block text-sm font-semibold text-slate-700">
                  Tipo de estudio
                  <input
                    className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-cyan-600 focus:ring-4 focus:ring-cyan-100"
                    onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                    placeholder="Tomografía de tórax"
                    required
                    value={form.tipo}
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Paciente simulado
                  <input
                    className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-cyan-600 focus:ring-4 focus:ring-cyan-100"
                    onChange={(e) =>
                      setForm({ ...form, paciente: e.target.value })
                    }
                    placeholder="Nombre o código"
                    required
                    value={form.paciente}
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Hospital de origen
                  <input
                    className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-cyan-600 focus:ring-4 focus:ring-cyan-100"
                    onChange={(e) =>
                      setForm({ ...form, origen: e.target.value })
                    }
                    placeholder="Hospital Central"
                    required
                    value={form.origen}
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Honorario referencial por asignar
                  <input
                    className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-cyan-600 focus:ring-4 focus:ring-cyan-100"
                    min="1"
                    onChange={(e) =>
                      setForm({ ...form, monto: Number(e.target.value) })
                    }
                    required
                    step="0.01"
                    type="number"
                    value={form.monto}
                  />
                </label>
              </div>
              <button
                className="mt-6 w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-cyan-700 disabled:opacity-60"
                disabled={creando}
                type="submit"
              >
                {creando ? "Recibiendo…" : "Agregar a bandeja"}
              </button>
            </form>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 p-6">
                <div>
                  <h2 className="font-bold">Monitoreo de estudios</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Asignaciones e informes en tiempo real
                  </p>
                </div>
                <span className="flex items-center gap-2 text-xs font-bold text-emerald-600">
                  <span className="size-2 animate-pulse rounded-full bg-emerald-500" />{" "}
                  EN VIVO
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Estudio</th>
                      <th className="px-5 py-3">Asignación</th>
                      <th className="px-5 py-3">Estado</th>
                      <th className="px-5 py-3">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {estudios.map((e) => (
                      <tr className="hover:bg-slate-50" key={e.id}>
                        <td className="px-5 py-4">
                          <p className="font-bold text-slate-800">{e.tipo}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            {e.id} · {e.paciente ?? "Paciente simulado"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          {e.estado === "DISPONIBLE" ? (
                            <span className="text-sm text-slate-500">
                              Ningún médico asignado
                            </span>
                          ) : (
                            <div>
                              <span className="flex items-center gap-2 font-semibold text-slate-700">
                                <Stethoscope size={14} />
                                Dr(a).{" "}
                                {e.medicoAsignado ?? "Profesional médico"}
                              </span>
                              {e.estado === "EN_PROGRESO" && (
                                <p className="mt-1 text-xs font-medium text-cyan-700">
                                  {tiempoTranscurrido(e.asignadoEn)}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          {e.estado === "DISPONIBLE" ? (
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                              Sin asignar / Disponible
                            </span>
                          ) : e.estado === "EN_PROGRESO" ? (
                            <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-xs font-bold text-cyan-700">
                              En Progreso por Dr(a). {e.medicoAsignado}
                            </span>
                          ) : e.estado === "VERIFICACION_PENDIENTE" ? (
                            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
                              Verificación Pendiente
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700">
                              Aprobado
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          {e.estado === "VERIFICACION_PENDIENTE" ? (
                            <button
                              className="flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600"
                              onClick={() => abrirRevision(e)}
                              type="button"
                            >
                              <FileSearch size={14} /> Revisar y Asignar Monto
                            </button>
                          ) : e.estado === "EN_PROGRESO" ? (
                            <button
                              className="flex items-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
                              onClick={() => onLiberarAsignacion(e)}
                              type="button"
                            >
                              <RotateCcw size={14} /> Liberar Encargo
                            </button>
                          ) : e.estado === "DISPONIBLE" ? (
                            <button
                              className="cursor-default rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-500"
                              disabled
                              type="button"
                            >
                              Esperando Médico
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-emerald-600">
                              Honorario acreditado
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {estudios.length === 0 && (
                  <p className="p-10 text-center text-sm text-slate-500">
                    No hay estudios para monitorear.
                  </p>
                )}
              </div>
            </div>
          </section>
        </>
      )}

      {pestana === "MEDICOS" && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-6">
            <h2 className="text-lg font-bold">Directorio de médicos</h2>
            <p className="mt-1 text-sm text-slate-500">
              Valida y administra el acceso de profesionales registrados.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Profesional</th>
                  <th className="px-6 py-3">Especialidad</th>
                  <th className="px-6 py-3">N° Licencia</th>
                  <th className="px-6 py-3">Estado</th>
                  <th className="px-6 py-3 text-right">Validación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medicos.map((m) => (
                  <tr key={m.id}>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-800">
                        Dr(a). {m.nombre}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{m.email}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {m.especialidad}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-600">
                      {m.licencia}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${m.estado === "APROBADO" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                      >
                        {m.estado.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        aria-label={`Cambiar estado de ${m.nombre}`}
                        className={`relative h-6 w-11 rounded-full transition ${m.estado === "APROBADO" ? "bg-emerald-500" : "bg-slate-300"}`}
                        onClick={() => alternarEstado(m.id)}
                        type="button"
                      >
                        <span
                          className={`absolute top-1 size-4 rounded-full bg-white shadow transition ${m.estado === "APROBADO" ? "left-6" : "left-1"}`}
                        />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {pestana === "FINANZAS" && (
        <div className="space-y-6">
          <section className="grid gap-4 md:grid-cols-3">
            {[
              {
                label: "Honorarios liquidados",
                value: money.format(metricas.ingresosTotales),
                icon: BadgeCheck,
              },
              {
                label: "Comisión retenida",
                value: money.format(metricas.comisionesPlataforma),
                icon: BarChart3,
              },
              {
                label: "Liquidaciones",
                value: String(transacciones.length),
                icon: History,
              },
            ].map(({ label, value, icon: Icon }) => (
              <article
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                key={label}
              >
                <Icon className="mb-5 text-cyan-700" size={22} />
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-black">{value}</p>
              </article>
            ))}
          </section>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-6">
              <h2 className="text-lg font-bold">Historial de liquidaciones</h2>
              <p className="mt-1 text-sm text-slate-500">
                Pagos aprobados y comisiones de plataforma.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Fecha</th>
                    <th className="px-6 py-3">Estudio ID</th>
                    <th className="px-6 py-3">Médico</th>
                    <th className="px-6 py-3">Honorario pagado</th>
                    <th className="px-6 py-3">Comisión retenida</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transacciones.map((t) => (
                    <tr key={t.id}>
                      <td className="px-6 py-4 text-slate-600">
                        {t.fecha.toLocaleDateString("es-BO")}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs">{t.id}</td>
                      <td className="px-6 py-4">
                        {t.medicoAsignado ?? "Profesional médico"}
                      </td>
                      <td className="px-6 py-4 font-bold text-emerald-700">
                        {money.format(t.montoPagado ?? 0)}
                      </td>
                      <td className="px-6 py-4 font-bold text-cyan-700">
                        {money.format(t.comision)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {transacciones.length === 0 && (
                <div className="p-14 text-center">
                  <CircleDollarSign
                    className="mx-auto text-slate-300"
                    size={36}
                  />
                  <p className="mt-3 font-semibold text-slate-700">
                    Aún no hay liquidaciones
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Los informes aprobados aparecerán aquí.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {estudioVisor && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-visor-dicom"
        >
          <div className="mx-auto flex h-full w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-cyan-700">
                  {estudioVisor.origen}
                </p>
                <h2 className="truncate text-lg font-black text-slate-900" id="titulo-visor-dicom">
                  {estudioVisor.tipo} · {estudioVisor.id}
                </h2>
              </div>
              <button
                aria-label="Cerrar visor DICOM"
                className="shrink-0 rounded-xl p-2 text-slate-500 hover:bg-slate-100"
                onClick={() => setEstudioVisor(null)}
                type="button"
              >
                <X size={21} />
              </button>
            </div>
            <iframe
              className="min-h-0 flex-1 bg-slate-100"
              referrerPolicy="no-referrer"
              src={estudioVisor.visorUrl}
              title={`Visor DICOM de ${estudioVisor.tipo}`}
            />
          </div>
        </div>
      )}

      {estudioRevision && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-auditoria"
        >
          <form
            className="my-6 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
            onSubmit={aprobar}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex gap-3">
                <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">
                  <ShieldCheck size={21} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-violet-700">
                    Verificación y asignación de monto
                  </p>
                  <h2
                    className="mt-1 text-2xl font-black"
                    id="titulo-auditoria"
                  >
                    {estudioRevision.tipo}
                  </h2>
                </div>
              </div>
              <button
                aria-label="Cerrar auditoría"
                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
                onClick={cerrarRevision}
                type="button"
              >
                <X size={20} />
              </button>
            </div>
            <div className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-400">
                  Estudio
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {estudioRevision.id}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-400">
                  Paciente
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {estudioRevision.paciente ?? "Paciente simulado"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-400">
                  Médico
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {estudioRevision.medicoAsignado ?? "Profesional médico"}
                </p>
              </div>
            </div>
            <div className="my-6 space-y-4">
              {estudioRevision.archivoAdjunto && (
                <div>
                  <p className="mb-2 text-sm font-bold text-slate-700">
                    Documento adjunto
                  </p>
                  <a
                    className="flex items-center gap-3 rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-cyan-800 transition hover:border-cyan-300 hover:bg-cyan-100"
                    download={estudioRevision.archivoAdjunto.nombre}
                    href={estudioRevision.archivoAdjunto.url}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white">
                      <FileText size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-medium text-cyan-700">
                        Descargar / Ver Adjunto
                      </span>
                      <span className="block truncate text-sm font-bold">
                        {estudioRevision.archivoAdjunto.nombre}
                      </span>
                    </span>
                    <Download className="shrink-0" size={18} />
                  </a>
                </div>
              )}
              <div>
                <p className="mb-2 text-sm font-bold text-slate-700">
                  {estudioRevision.archivoAdjunto
                    ? "Observaciones redactadas"
                    : "Diagnóstico entregado"}
                </p>
                <div className="max-h-60 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 p-4 text-sm leading-7 text-slate-700">
                  {estudioRevision.informe ||
                    (estudioRevision.archivoAdjunto
                      ? "El médico no agregó observaciones adicionales."
                      : "El informe no contiene texto.")}
                </div>
              </div>
            </div>
            {!mostrarRechazo ? (
              <>
                <label className="block text-sm font-bold text-slate-700">
                  Asignar Honorario Final ($ USD)
                  <input
                    autoFocus
                    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-lg font-bold outline-none focus:border-cyan-600 focus:ring-4 focus:ring-cyan-100"
                    min="0.01"
                    onChange={(e) => setMontoFinal(Number(e.target.value))}
                    placeholder="0.00"
                    required
                    step="0.01"
                    type="number"
                    value={montoFinal || ""}
                  />
                </label>
                <p className="mt-2 text-xs text-slate-500">
                  Al aprobar, el honorario se acreditará al médico y la comisión
                  del marketplace se registrará automáticamente.
                </p>
                <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    className="flex items-center justify-center gap-2 rounded-xl border border-rose-200 px-5 py-3 text-sm font-bold text-rose-700 hover:bg-rose-50"
                    onClick={() => setMostrarRechazo(true)}
                    type="button"
                  >
                    <Ban size={16} /> Rechazar / Solicitar Corrección
                  </button>
                  <button
                    className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    disabled={montoFinal <= 0}
                    type="submit"
                  >
                    Aprobar y Asignar Monto
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                <label className="block text-sm font-bold text-rose-900">
                  Nota de corrección para el médico
                  <textarea
                    autoFocus
                    className="mt-2 min-h-28 w-full rounded-xl border border-rose-200 bg-white p-3 text-sm outline-none focus:ring-2 focus:ring-rose-400"
                    onChange={(e) => setNotaCorreccion(e.target.value)}
                    placeholder="Describe claramente qué debe corregirse…"
                    required
                    value={notaCorreccion}
                  />
                </label>
                <div className="mt-4 flex justify-end gap-3">
                  <button
                    className="px-4 py-2 text-sm font-bold text-slate-600"
                    onClick={() => setMostrarRechazo(false)}
                    type="button"
                  >
                    Volver
                  </button>
                  <button
                    className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                    disabled={!notaCorreccion.trim()}
                    onClick={rechazar}
                    type="button"
                  >
                    Enviar solicitud de corrección
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
