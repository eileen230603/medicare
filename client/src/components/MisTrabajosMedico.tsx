import { ClipboardList, ExternalLink } from 'lucide-react';

import type { Estudio } from '../types';
import { EstudioCard } from './EstudioCard';

interface MisTrabajosMedicoProps {
  estudios: Estudio[];
  procesandoId: string | null;
  onEnviarInforme: (estudio: Estudio, informe: string, archivo?: Estudio['archivoAdjunto']) => Promise<void>;
}

export function MisTrabajosMedico({ estudios, procesandoId, onEnviarInforme }: MisTrabajosMedicoProps) {
  if (estudios.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <ClipboardList className="mx-auto mb-4 text-slate-400" size={38} />
        <p className="text-lg font-bold text-slate-800">Todavía no tienes trabajos asignados</p>
        <p className="mt-2 text-sm text-slate-500">Toma un estudio disponible para comenzar.</p>
      </div>
    );
  }

  return (
    <div className="grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">
      {estudios.map((estudio) => estudio.estado === 'APROBADO' || estudio.estado === 'VERIFICACION_PENDIENTE' ? (
        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm" key={estudio.id}>
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-wider text-cyan-700">{estudio.id}</p><h3 className="mt-2 text-lg font-bold">{estudio.tipo}</h3><p className="mt-1 text-xs text-slate-500">Hospital de origen: {estudio.origen}</p></div>
            <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${estudio.estado === 'VERIFICACION_PENDIENTE' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{estudio.estado === 'VERIFICACION_PENDIENTE' ? 'VERIFICACIÓN PENDIENTE' : 'APROBADO'}</span>
          </div>
          <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">{estudio.informe}</p>
          {estudio.estado === 'VERIFICACION_PENDIENTE' && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-medium leading-5 text-amber-800">Informe enviado con éxito. Pendiente de verificación administrativa y asignación de honorarios.</p>}
          {estudio.estado === 'APROBADO' && estudio.montoPagado !== undefined && <p className="mt-3 text-sm font-bold text-emerald-700">Honorarios acreditados: {new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'USD' }).format(estudio.montoPagado)}</p>}
          <a className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-cyan-600 px-4 py-3 text-sm font-bold text-cyan-700 hover:bg-cyan-50" href={estudio.visorUrl} rel="noopener noreferrer" target="_blank">Abrir Visor DICOM <ExternalLink size={15} /></a>
        </article>
      ) : <EstudioCard estudio={estudio} key={estudio.id} onEnviarInforme={onEnviarInforme} onTomar={async () => undefined} procesando={procesandoId === estudio.id} />)}
    </div>
  );
}
