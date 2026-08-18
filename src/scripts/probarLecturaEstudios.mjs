import 'dotenv/config';
import axios from 'axios';

const { VISOR_API_URL, VISOR_DB_NAME, VISOR_USER, VISOR_PASSWORD } = process.env;
const endpoint = `${VISOR_API_URL?.replace(/\/$/, '')}/jsonrpc`;

async function rpc(service, method, args) {
  const { data } = await axios.post(endpoint, { jsonrpc: '2.0', method: 'call', params: { service, method, args }, id: Date.now() }, { headers: { 'Content-Type': 'application/json' }, timeout: 10_000 });
  if (data.error) throw new Error(data.error.data?.message ?? data.error.message ?? 'Error JSON-RPC');
  return data.result;
}

async function searchRead(uid, modelo, dominio, fields, limit = 20) {
  return rpc('object', 'execute_kw', [VISOR_DB_NAME, uid, VISOR_PASSWORD, modelo, 'search_read', [dominio], { fields, limit }]);
}

async function probarLectura() {
  if (!VISOR_API_URL || !VISOR_DB_NAME || !VISOR_USER || !VISOR_PASSWORD) throw new Error('Faltan variables VISOR_* en .env.');
  let uid = await rpc('common', 'authenticate', [VISOR_DB_NAME, VISOR_USER, VISOR_PASSWORD, {}]);
  if (!uid) {
    console.log('authenticate no fue aceptado; probando compatibilidad con common.login…');
    uid = await rpc('common', 'login', [VISOR_DB_NAME, VISOR_USER, VISOR_PASSWORD]);
  }
  if (!uid) throw new Error('Odoo rechazó las credenciales.');
  console.log(`Autenticación exitosa en ${VISOR_DB_NAME} (UID ${uid}).`);

  let modelo = 'res.partner';
  try {
    const modelos = await searchRead(uid, 'ir.model', ['|', '|', '|', ['name', 'ilike', 'estudio'], ['name', 'ilike', 'paciente'], ['model', 'ilike', 'radiolog'], ['model', 'ilike', 'patient']], ['name', 'model'], 20);
    if (modelos.length) { console.log(`Modelos clínicos candidatos encontrados: ${modelos.map((item) => `${item.name} (${item.model})`).join(', ')}`); modelo = modelos[0].model; }
    else console.log('No se encontraron modelos clínicos identificables; se probará res.partner en modo lectura.');
  } catch { console.log('Sin permiso para consultar ir.model; se probará res.partner en modo lectura.'); }

  const registros = await searchRead(uid, modelo, [], ['id', 'display_name'], 20);
  console.log(`Lectura exitosa: ${registros.length} registro(s) leído(s) del modelo ${modelo}.`);
  if (registros.length > 0) console.table(registros);
}

try { await probarLectura(); }
catch (error) { console.error(`La prueba de lectura falló: ${axios.isAxiosError(error) ? error.code ?? error.message : error instanceof Error ? error.message : String(error)}`); process.exitCode = 1; }
