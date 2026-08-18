import axios, { AxiosError, type AxiosInstance } from 'axios';

interface ConfiguracionVisor {
  url: string;
  baseDatos: string;
  usuario: string;
  password: string;
  apiKey?: string;
}

interface RespuestaJsonRpc<T> {
  result?: T;
  error?: { message?: string; data?: { message?: string } };
}

interface RegistroOdoo {
  id?: unknown;
  tipo?: unknown;
  name?: unknown;
  origen?: unknown;
  hospital_origen?: unknown;
  visorUrl?: unknown;
  visor_url?: unknown;
}

export interface EstudioExterno {
  id: string | number;
  tipo: string;
  origen: string;
  visorUrl: string;
}

function obtenerConfiguracion(): ConfiguracionVisor | null {
  const url = process.env.VISOR_API_URL?.trim();
  const baseDatos = process.env.VISOR_DB_NAME?.trim();
  const usuario = process.env.VISOR_USER?.trim();
  const password = process.env.VISOR_PASSWORD;
  const apiKey = process.env.VISOR_API_KEY?.trim();

  if (!url || !baseDatos || !usuario || !password) {
    console.log('[Visor] Configuración HTTP incompleta en las variables VISOR_* del entorno.');
    return null;
  }

  return { url, baseDatos, usuario, password, ...(apiKey ? { apiKey } : {}) };
}

function crearClienteHttp(config: ConfiguracionVisor): AxiosInstance {
  return axios.create({
    baseURL: config.url.replace(/\/$/, ''),
    timeout: 10_000,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}`, 'X-API-Key': config.apiKey } : {}),
    },
  });
}

async function llamadaJsonRpc<T>(cliente: AxiosInstance, service: 'common' | 'object', method: 'authenticate' | 'login' | 'execute_kw', args: unknown[]): Promise<T> {
  const respuesta = await cliente.post<RespuestaJsonRpc<T>>('/jsonrpc', {
    jsonrpc: '2.0',
    method: 'call',
    params: { service, method, args },
    id: Date.now(),
  });

  if (respuesta.data.error) throw new Error(respuesta.data.error.data?.message ?? respuesta.data.error.message ?? 'Error JSON-RPC de Odoo.');
  if (respuesta.data.result === undefined) throw new Error('Odoo respondió sin un resultado JSON válido.');
  return respuesta.data.result;
}

function textoPublico(valor: unknown, fallback: string): string {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : fallback;
}

function mapearEstudioPublico(registro: RegistroOdoo): EstudioExterno | null {
  if (typeof registro.id !== 'number' && typeof registro.id !== 'string') return null;
  return {
    id: registro.id,
    tipo: textoPublico(registro.tipo ?? registro.name, 'Estudio radiológico'),
    origen: textoPublico(registro.origen ?? registro.hospital_origen, 'Origen no informado'),
    visorUrl: textoPublico(registro.visorUrl ?? registro.visor_url, ''),
  };
}

/**
 * Consume exclusivamente la API HTTP de Odoo y ejecuta search_read.
 * No abre conexiones SQL ni expone operaciones de creación, edición o eliminación.
 */
export async function consultarEstudiosExternos(): Promise<EstudioExterno[]> {
  const config = obtenerConfiguracion();
  if (!config) return [];
  const cliente = crearClienteHttp(config);

  try {
    let uid = await llamadaJsonRpc<number | false>(cliente, 'common', 'authenticate', [config.baseDatos, config.usuario, config.password, {}]);
    if (!uid) uid = await llamadaJsonRpc<number | false>(cliente, 'common', 'login', [config.baseDatos, config.usuario, config.password]);
    if (!uid) throw new Error('Credenciales rechazadas por la API de Odoo.');

    const modelo = process.env.VISOR_STUDY_MODEL?.trim() || 'res.partner';
    const registros = await llamadaJsonRpc<RegistroOdoo[]>(cliente, 'object', 'execute_kw', [
      config.baseDatos,
      uid,
      config.password,
      modelo,
      'search_read',
      [[]],
      { fields: ['id', 'name', 'tipo', 'origen', 'hospital_origen', 'visor_url'], limit: 100 },
    ]);

    const estudios = registros.map(mapearEstudioPublico).filter((estudio): estudio is EstudioExterno => estudio !== null);
    console.log(`[Visor] API HTTP disponible: ${estudios.length} estudio(s) público(s) leído(s).`);
    return estudios;
  } catch (error: unknown) {
    const detalle = error instanceof AxiosError
      ? error.response ? `HTTP ${error.response.status}` : error.code ?? error.message
      : error instanceof Error ? error.message : 'error desconocido';
    console.log(`[Visor] Consulta HTTP no disponible (${detalle}). La API local continuará funcionando.`);
    return [];
  }
}
