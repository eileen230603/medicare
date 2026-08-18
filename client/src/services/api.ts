import type { Estudio } from '../types';

const API_URL = 'http://localhost:3000/api/estudios';

interface ListaEstudiosResponse {
  OK: boolean;
  estudios: Estudio[];
}

interface EstudioResponse {
  mensaje: string;
  estudio?: Estudio;
  enlaceAlVisor?: string;
}

interface EstudioExternoApi {
  id: string | number;
  tipo: string;
  origen: string;
  visorUrl: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Verifica que la API esté activa.');
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `La solicitud falló (${response.status}).`;
    throw new Error(message);
  }

  return data as T;
}

export async function getEstudiosDisponibles(): Promise<Estudio[]> {
  const response = await request<ListaEstudiosResponse>('/disponibles');
  return response.estudios;
}

export async function getEstudiosExternos(): Promise<Estudio[]> {
  const response = await request<{ OK: boolean; estudios: EstudioExternoApi[] }>('/externos-vm');
  return response.estudios.map((estudio) => ({
    id: `vm-${estudio.id}`,
    tipo: estudio.tipo,
    origen: estudio.origen,
    visorUrl: estudio.visorUrl,
    monto: 0,
    estado: 'PENDIENTE_PUBLICACION',
    paciente: 'Paciente externo',
  }));
}

export function tomarEstudio(id: string): Promise<EstudioResponse> {
  return request<EstudioResponse>(`/tomar/${encodeURIComponent(id)}`, { method: 'POST' });
}

export function enviarInforme(id: string, textoInforme: string): Promise<EstudioResponse> {
  return request<EstudioResponse>(`/informe/${encodeURIComponent(id)}`, {
    method: 'POST',
    body: JSON.stringify({ informe: textoInforme }),
  });
}

export function crearNuevoEncargo(tipo: string, monto: number): Promise<{ mensaje: string; estudio: Estudio }> {
  return request<{ mensaje: string; estudio: Estudio }>('/simular-nuevo-estudio', {
    method: 'POST',
    body: JSON.stringify({ tipo, monto }),
  });
}
