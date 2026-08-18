import axios from 'axios';

const ODOO_JSONRPC_URL = 'http://192.168.0.20:8069/jsonrpc';

async function listarBasesDeDatos() {
  try {
    const response = await axios.post(
      ODOO_JSONRPC_URL,
      {
        jsonrpc: '2.0',
        method: 'call',
        params: {
          service: 'db',
          method: 'list',
          args: [],
        },
        id: Date.now(),
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10_000,
      },
    );

    if (response.data?.error) {
      throw new Error(response.data.error.message ?? 'Odoo devolvió un error JSON-RPC.');
    }

    const bases = response.data?.result;
    if (!Array.isArray(bases) || bases.length === 0) {
      console.log('Odoo respondió correctamente, pero no publicó bases de datos.');
      return;
    }

    console.log(`Base(s) de datos Odoo encontrada(s): ${bases.join(', ')}`);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const detalle = error.response
        ? `HTTP ${error.response.status}`
        : error.code ?? error.message;
      console.error(`No se pudo consultar Odoo: ${detalle}`);
    } else {
      console.error(`Error al procesar la respuesta de Odoo: ${error instanceof Error ? error.message : String(error)}`);
    }
    process.exitCode = 1;
  }
}

await listarBasesDeDatos();
