export type EstadoEstudio = 'PENDIENTE_PUBLICACION' | 'DISPONIBLE' | 'EN_PROGRESO' | 'VERIFICACION_PENDIENTE' | 'APROBADO';
export type Rol = 'MEDICO' | 'ADMIN';

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  especialidad?: string;
  licenciaMedica?: string;
}

export interface Estudio {
  id: string;
  tipo: string;
  monto: number;
  estado: EstadoEstudio;
  visorUrl: string;
  informe?: string;
  paciente?: string;
  medicoAsignado?: string;
  montoPagado?: number;
  notaCorreccion?: string;
  asignadoEn?: string;
  archivoAdjunto?: { nombre: string; url: string; tipo: string };
  origen: string;
}

export interface MetricasAdmin {
  totalEstudios: number;
  ingresosTotales: number;
  comisionesPlataforma: number;
  medicosActivos: number;
}

export interface Medico {
  id: string;
  nombre: string;
  especialidad: string;
  matricula: string;
  saldoAcumulado: number;
}
