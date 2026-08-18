import { LogOut, ShieldCheck, Stethoscope } from 'lucide-react';

import type { Usuario } from '../types';

interface NavbarProps {
  usuario: Usuario;
  onCerrarSesion: () => void;
}

export function Navbar({ usuario, onCerrarSesion }: NavbarProps) {
  const esAdmin = usuario.rol === 'ADMIN';

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-cyan-600 text-white shadow-lg shadow-cyan-600/20"><Stethoscope aria-hidden="true" size={22} /></div>
          <div className="min-w-0"><p className="truncate text-base font-bold tracking-tight text-slate-950 sm:text-lg">Marketplace Radiológico</p><p className="hidden text-xs font-medium text-slate-500 sm:block">Red profesional de diagnóstico por imágenes</p></div>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          <div className="hidden items-center gap-3 text-right sm:flex">
            <div>{esAdmin ? <><p className="text-sm font-bold text-slate-800">Administración Global</p><p className="text-xs text-slate-500">Control de operaciones</p></> : <><p className="text-sm font-bold text-slate-800">Dr(a). {usuario.nombre}</p><p className="text-xs text-slate-500">{usuario.especialidad ?? 'Profesional médico'}</p></>}</div>
            <div className={`grid size-9 place-items-center rounded-xl ${esAdmin ? 'bg-violet-100 text-violet-700' : 'bg-cyan-100 text-cyan-700'}`}>{esAdmin ? <ShieldCheck size={19} /> : <Stethoscope size={18} />}</div>
          </div>
          <button className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700" onClick={onCerrarSesion} type="button"><LogOut size={16} /><span className="hidden md:inline">Cerrar sesión</span></button>
        </div>
      </div>
    </header>
  );
}
