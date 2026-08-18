import { FileText, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';

import type { Estudio } from '../types';

interface EstudioCardProps {
  estudio: Estudio;
  procesando: boolean;
  onTomar: (estudio: Estudio) => Promise<void>;
  onEnviarInforme: (estudio: Estudio, informe: string, archivo?: Estudio['archivoAdjunto']) => Promise<void>;
}

export function EstudioCard({ estudio, procesando, onTomar, onEnviarInforme }: EstudioCardProps) {
  const [informe, setInforme] = useState(estudio.informe ?? '');
  const [archivo, setArchivo] = useState<File | null>(null);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const inputArchivo = useRef<HTMLInputElement>(null);
  const asignado = estudio.estado === 'EN_PROGRESO';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const texto = informe.trim();
    if (!texto && !archivo) return;
    const adjunto = archivo ? { nombre: archivo.name, url: URL.createObjectURL(archivo), tipo: archivo.type || archivo.name.split('.').pop() || 'documento' } : undefined;
    await onEnviarInforme(estudio, texto, adjunto);
  }

  function seleccionarArchivo(nuevoArchivo?: File) {
    if (!nuevoArchivo) return;
    const extensionValida = /\.(pdf|docx?|DOCX?|PDF)$/.test(nuevoArchivo.name);
    if (!extensionValida) { setErrorArchivo('Solo se permiten archivos PDF, DOCX o DOC.'); return; }
    setArchivo(nuevoArchivo); setErrorArchivo(null);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) { seleccionarArchivo(event.target.files?.[0]); }
  function handleDrop(event: DragEvent<HTMLDivElement>) { event.preventDefault(); seleccionarArchivo(event.dataTransfer.files[0]); }
  function eliminarArchivo() { setArchivo(null); setErrorArchivo(null); if (inputArchivo.current) inputArchivo.current.value = ''; }
  const tamanoArchivo = archivo ? archivo.size < 1_048_576 ? `${(archivo.size / 1024).toFixed(1)} KB` : `${(archivo.size / 1_048_576).toFixed(1)} MB` : '';

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-200/60">
      <div className="h-1.5 bg-gradient-to-r from-cyan-500 to-blue-600" />
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-cyan-700">{estudio.id}</p>
            <h2 className="text-xl font-bold leading-tight text-slate-950">{estudio.tipo}</h2>
            <p className="mt-2 text-xs font-medium text-slate-500">Hospital de origen: {estudio.origen}</p>
          </div>
          <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${asignado ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
            {estudio.estado}
          </span>
        </div>

        <div className="my-6 rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Honorario por asignar</p>
          <p className="mt-1 text-sm font-semibold text-slate-700">El monto se libera después de la revisión administrativa.</p>
        </div>

        {estudio.estado === 'DISPONIBLE' && (
          <button className="mt-auto rounded-xl bg-slate-950 px-4 py-3 text-sm font-bold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60" disabled={procesando} onClick={() => void onTomar(estudio)} type="button">
            {procesando ? 'Asignando…' : 'Tomar trabajo'}
          </button>
        )}

        {asignado && (
          <div className="mt-auto space-y-4">
            {estudio.notaCorreccion && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-800"><strong className="block">Corrección solicitada por administración</strong>{estudio.notaCorreccion}</div>}
            <a className="flex items-center justify-center rounded-xl border border-cyan-600 px-4 py-3 text-sm font-bold text-cyan-700 transition hover:bg-cyan-50" href={estudio.visorUrl} rel="noopener noreferrer" target="_blank">
              Abrir Visor DICOM ↗
            </a>
            <form className="space-y-3" onSubmit={handleSubmit}>
              <label className="block text-sm font-bold text-slate-800" htmlFor={`informe-${estudio.id}`}>Informe médico</label>
              <textarea className="min-h-32 w-full resize-y rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-4 focus:ring-cyan-100" disabled={procesando} id={`informe-${estudio.id}`} onChange={(event) => setInforme(event.target.value)} placeholder="Redacta los hallazgos o adjunta un informe…" required={!archivo} value={informe} />
              {!archivo ? <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-5 text-center transition hover:border-cyan-300 hover:bg-cyan-50/40" onDragOver={(event) => event.preventDefault()} onDrop={handleDrop}>
                <UploadCloud className="mx-auto text-cyan-600" size={25} /><p className="mt-2 text-sm font-semibold text-slate-700">Arrastra tu informe aquí</p><p className="mt-1 text-xs text-slate-500">PDF, DOCX o DOC</p><button className="mt-3 text-xs font-bold text-cyan-700 underline underline-offset-2" onClick={() => inputArchivo.current?.click()} type="button">Seleccionar archivo</button><input accept=".pdf,.docx,.doc" className="hidden" onChange={handleFileChange} ref={inputArchivo} type="file" />
              </div> : <div className="flex items-center gap-3 rounded-xl border border-cyan-200 bg-cyan-50 p-3"><div className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-cyan-700"><FileText size={20} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-800">{archivo.name}</p><p className="text-xs text-slate-500">{tamanoArchivo}</p></div><button aria-label="Eliminar archivo" className="rounded-lg p-2 text-slate-500 hover:bg-rose-100 hover:text-rose-700" onClick={eliminarArchivo} type="button"><Trash2 size={17} /></button></div>}
              {errorArchivo && <p className="text-xs font-medium text-rose-600">{errorArchivo}</p>}
              <button className="w-full rounded-xl bg-cyan-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60" disabled={procesando || (!informe.trim() && !archivo)} type="submit">
                {procesando ? 'Enviando…' : 'Enviar informe final'}
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
