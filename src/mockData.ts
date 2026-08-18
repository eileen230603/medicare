export interface Estudio {
  id: string;
  tipo: string;
  monto: number;
  estado: 'DISPONIBLE' | 'ASIGNADO' | 'COMPLETADO';
  visorUrl: string;
}

export const estudiosSimulados: Estudio[] = [
  {
    id: "estudio-101",
    tipo: "Tomografía de Tórax",
    monto: 35.00,
    estado: "DISPONIBLE",
    visorUrl: "https://ejemplo-visor.com/view?token=simulado123"
  },
  {
    id: "estudio-102",
    tipo: "Radiografía de Cráneo",
    monto: 20.00,
    estado: "DISPONIBLE",
    visorUrl: "https://ejemplo-visor.com/view?token=simulado456"
  }
];