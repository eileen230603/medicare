import { Activity, ArrowRight, BrainCircuit, Lock, Mail, Network, ShieldCheck, Stethoscope, User, UserPlus } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';

import type { Usuario } from '../types';

interface LoginViewProps {
  onAutenticar: (usuario: Usuario) => void;
}

type PestanaAuth = 'LOGIN' | 'REGISTRO';

interface CampoProps {
  children: ReactNode;
  icono: ReactNode;
  label: string;
}

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-transparent focus:ring-2 focus:ring-slate-900';

function Campo({ children, icono, label }: CampoProps) {
  return <label className="block"><span className="mb-2 block text-sm font-medium text-slate-700">{label}</span><span className="relative block"><span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">{icono}</span>{children}</span></label>;
}

export function LoginView({ onAutenticar }: LoginViewProps) {
  const [pestana, setPestana] = useState<PestanaAuth>('LOGIN');
  const [login, setLogin] = useState({ email: '', password: '' });
  const [registro, setRegistro] = useState({ nombre: '', email: '', especialidad: '', licenciaMedica: '' });

  function iniciarSesion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onAutenticar({ id: `medico-${Date.now()}`, nombre: 'Elena Vargas', email: login.email, rol: 'MEDICO', especialidad: 'Radiología', licenciaMedica: 'RM-4821' });
  }

  function registrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onAutenticar({ id: `medico-${Date.now()}`, nombre: registro.nombre.trim(), email: registro.email.trim(), rol: 'MEDICO', especialidad: registro.especialidad.trim(), licenciaMedica: registro.licenciaMedica.trim() });
  }

  const accesoAdmin = () => onAutenticar({ id: 'admin-demo', nombre: 'Administración Global', email: 'admin@marketplace-medico.demo', rol: 'ADMIN' });

  return (
    <main className="grid min-h-screen bg-white font-sans md:grid-cols-2">
      <section className="relative hidden min-h-screen overflow-hidden bg-slate-950 p-10 text-white md:flex md:flex-col lg:p-14">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900" />
        <div className="absolute -left-40 top-1/4 size-[32rem] rounded-full bg-cyan-500/10 blur-[110px]" />
        <div className="absolute -right-40 bottom-0 size-[30rem] rounded-full bg-blue-600/10 blur-[100px]" />
        <div className="absolute inset-0 opacity-[0.035]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.8) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />

        <div className="relative z-10 flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-2xl border border-white/10 bg-white/10 backdrop-blur-md"><Stethoscope size={22} /></div>
          <div><p className="font-semibold tracking-tight">Marketplace Radiológico</p><p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Medical Network</p></div>
        </div>

        <div className="relative z-10 my-auto max-w-xl py-12">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.24em] text-cyan-400">Tecnología para decisiones clínicas</p>
          <h1 className="text-4xl font-semibold leading-[1.12] tracking-tight lg:text-5xl xl:text-6xl">Plataforma de Diagnóstico Radiológico de Alta Precisión</h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-400">Conectamos estudios médicos con especialistas acreditados mediante un flujo seguro, ágil y cuidadosamente supervisado.</p>

          <div className="mt-10 grid gap-3 lg:grid-cols-3">
            {[{ icon: Network, title: 'Red médica', text: 'Especialistas verificados' }, { icon: BrainCircuit, title: 'Precisión', text: 'Diagnóstico experto' }, { icon: Activity, title: 'Monitoreo', text: 'Flujo en tiempo real' }].map(({ icon: Icon, title, text }) => <article className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md transition duration-300 hover:bg-white/[0.08]" key={title}><Icon className="mb-5 text-cyan-400" size={20} strokeWidth={1.7} /><p className="text-sm font-medium text-white">{title}</p><p className="mt-1 text-xs leading-5 text-slate-400">{text}</p></article>)}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">Entorno profesional de uso clínico · Acceso protegido</p>
      </section>

      <section className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10 sm:px-10 md:px-12 lg:px-20">
        <div className="w-full max-w-md">
          <div className="mb-9 md:hidden"><div className="mb-5 grid size-11 place-items-center rounded-2xl bg-slate-900 text-white"><Stethoscope size={22} /></div><p className="text-lg font-semibold text-slate-950">Marketplace Radiológico</p></div>

          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">Portal profesional</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{pestana === 'LOGIN' ? 'Bienvenido de nuevo' : 'Crea tu perfil médico'}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">{pestana === 'LOGIN' ? 'Ingresa tus credenciales para acceder a tus estudios.' : 'Registra tus datos profesionales para formar parte de la red.'}</p>
          </div>

          <div className="mb-7 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button className={`rounded-lg px-3 py-2.5 text-xs font-medium transition-all duration-200 ${pestana === 'LOGIN' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`} onClick={() => setPestana('LOGIN')} type="button">Iniciar sesión</button>
            <button className={`rounded-lg px-3 py-2.5 text-xs font-medium transition-all duration-200 ${pestana === 'REGISTRO' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`} onClick={() => setPestana('REGISTRO')} type="button">Registrarse como médico</button>
          </div>

          {pestana === 'LOGIN' ? <form className="space-y-5" onSubmit={iniciarSesion}>
            <Campo icono={<Mail size={17} />} label="Correo electrónico"><input autoComplete="email" className={inputClass} onChange={(e) => setLogin({ ...login, email: e.target.value })} placeholder="medico@correo.com" required type="email" value={login.email} /></Campo>
            <Campo icono={<Lock size={17} />} label="Contraseña"><input autoComplete="current-password" className={inputClass} minLength={6} onChange={(e) => setLogin({ ...login, password: e.target.value })} placeholder="••••••••" required type="password" value={login.password} /></Campo>
            <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 font-medium text-white shadow-md shadow-slate-900/10 transition-all duration-200 hover:-translate-y-px hover:bg-slate-800 hover:shadow-lg" type="submit">Iniciar sesión <ArrowRight size={17} /></button>
          </form> : <form className="space-y-4" onSubmit={registrar}>
            <Campo icono={<User size={17} />} label="Nombre completo"><input className={inputClass} onChange={(e) => setRegistro({ ...registro, nombre: e.target.value })} placeholder="Elena Vargas" required value={registro.nombre} /></Campo>
            <Campo icono={<Mail size={17} />} label="Correo electrónico"><input autoComplete="email" className={inputClass} onChange={(e) => setRegistro({ ...registro, email: e.target.value })} placeholder="medico@correo.com" required type="email" value={registro.email} /></Campo>
            <Campo icono={<Stethoscope size={17} />} label="Especialidad"><input className={inputClass} onChange={(e) => setRegistro({ ...registro, especialidad: e.target.value })} placeholder="Radiología / Neurorradiología" required value={registro.especialidad} /></Campo>
            <Campo icono={<ShieldCheck size={17} />} label="Licencia o número de colegiado"><input className={inputClass} onChange={(e) => setRegistro({ ...registro, licenciaMedica: e.target.value })} placeholder="RM-4821" required value={registro.licenciaMedica} /></Campo>
            <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 font-medium text-white shadow-md shadow-slate-900/10 transition-all duration-200 hover:-translate-y-px hover:bg-slate-800 hover:shadow-lg" type="submit"><UserPlus size={17} /> Crear cuenta médica</button>
          </form>}

          <div className="my-7 flex items-center gap-3"><div className="h-px flex-1 bg-slate-200" /><span className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">Administración</span><div className="h-px flex-1 bg-slate-200" /></div>
          <button className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-sm font-medium text-slate-700 transition-all duration-200 hover:border-slate-300 hover:bg-slate-50" onClick={accesoAdmin} type="button"><ShieldCheck size={17} /> Acceso Administrativo (Demo)</button>
          <p className="mt-7 text-center text-xs leading-5 text-slate-400">Al continuar confirmas que eres un profesional autorizado para utilizar esta plataforma.</p>
        </div>
      </section>
    </main>
  );
}
