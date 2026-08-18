import 'dotenv/config';
import axios from 'axios';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const bases = ['Mediglobe2026', 'Mediglobe'];
const usuarios = ['admin', 'administrator', 'symphony', 'admin@mediglobe.com'];
const passwords = ['Medicaresoft203$', 'admin'];
const apiUrl = process.env.VISOR_API_URL ?? 'http://192.168.0.20:8069';
const endpoint = `${apiUrl.replace(/\/$/, '')}/jsonrpc`;

async function login(baseDatos, usuario, password) {
  const { data } = await axios.post(endpoint, {
    jsonrpc: '2.0',
    method: 'call',
    params: { service: 'common', method: 'login', args: [baseDatos, usuario, password] },
    id: Date.now(),
  }, { headers: { 'Content-Type': 'application/json' }, timeout: 10_000 });

  if (data.error) return false;
  return typeof data.result === 'number' && data.result > 0;
}

async function actualizarEnv(baseDatos, usuario, password) {
  const rutaEnv = resolve(process.cwd(), '.env');
  const contenidoActual = await readFile(rutaEnv, 'utf8');
  const valores = { VISOR_DB_NAME: baseDatos, VISOR_USER: usuario, VISOR_PASSWORD: password };
  let contenidoNuevo = contenidoActual;

  for (const [clave, valor] of Object.entries(valores)) {
    const patron = new RegExp(`^${clave}=.*$`, 'm');
    contenidoNuevo = patron.test(contenidoNuevo)
      ? contenidoNuevo.replace(patron, `${clave}=${valor}`)
      : `${contenidoNuevo.trimEnd()}\n${clave}=${valor}\n`;
  }

  await writeFile(rutaEnv, contenidoNuevo, 'utf8');
}

async function probarCredenciales() {
  for (const baseDatos of bases) {
    for (const usuario of usuarios) {
      for (const password of passwords) {
        console.log(`Probando base=${baseDatos}, usuario=${usuario}…`);
        try {
          if (await login(baseDatos, usuario, password)) {
            console.log(`Credenciales aceptadas: base=${baseDatos}, usuario=${usuario}, contraseña=${password}`);
            await actualizarEnv(baseDatos, usuario, password);
            console.log('Archivo .env actualizado con la combinación aceptada.');
            return;
          }
        } catch (error) {
          const detalle = axios.isAxiosError(error) ? error.code ?? error.message : String(error);
          console.error(`Error de conexión durante la prueba: ${detalle}`);
          process.exitCode = 1;
          return;
        }
      }
    }
  }

  console.log('Ninguna de las combinaciones indicadas fue aceptada. El archivo .env no fue modificado.');
  process.exitCode = 1;
}

await probarCredenciales();
