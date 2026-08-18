import { Router } from 'express';
import type { Request, Response } from 'express';

import { estudiosSimulados } from '../mockData.js';
import { consultarEstudiosExternos } from '../services/conexionVisor.js';

const router = Router();

router.get('/externos-vm', async (_req: Request, res: Response) => {
  const estudios = await consultarEstudiosExternos();
  res.json({ OK: true, estudios });
});

// 1. Endpoint para ver qué estudios hay disponibles
router.get('/disponibles', (req: Request, res: Response) => {
  const disponibles = estudiosSimulados.filter(e => e.estado === 'DISPONIBLE');
  res.json({ OK: true, estudios: disponibles });
});

// 2. Endpoint que SIMULA la llegada de una nueva tomografía desde la otra plataforma
router.post('/simular-nuevo-estudio', (req: Request, res: Response) => {
  const { tipo, monto } = req.body;
  
  const nuevoEstudio = {
    id: `estudio-${Date.now()}`,
    tipo: tipo || "Radiografía General",
    monto: monto || 25.0,
    estado: 'DISPONIBLE' as const,
    visorUrl: `https://ejemplo-visor.com/view?token=token_${Date.now()}`
  };

  estudiosSimulados.push(nuevoEstudio);

  // AQUÍ ES DONDE LUEGO SE CONECTARÁ WHATSAPP O TELEGRAM
  console.log(`\n📢 [SIMULACIÓN ALERTA MÓVIL]: ¡Nuevo estudio! ${nuevoEstudio.tipo} - Paga: $${nuevoEstudio.monto}`);

  res.json({ mensaje: "Estudio recibido con éxito y alerta enviada (simulada)", estudio: nuevoEstudio });
});

// 3. Endpoint que SIMULA cuando un médico presiona "Tomar Trabajo"
router.post('/tomar/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const estudio = estudiosSimulados.find(e => e.id === id);

  if (!estudio) {
    return res.status(404).json({ error: "Estudio no encontrado" });
  }

  if (estudio.estado !== 'DISPONIBLE') {
    return res.status(400).json({ error: "Este estudio ya fue tomado por otro médico" });
  }

  estudio.estado = 'ASIGNADO';
  
  res.json({
    mensaje: "¡Trabajo asignado con éxito!",
    enlaceAlVisor: estudio.visorUrl
  });
});

export default router;
