import { useEffect, useRef } from 'react';
import { supabase } from '../../supabaseClient';

export type Color = 'verde' | 'amarillo' | 'rojo';

export type Tarjeta = {
  id: string;
  tipo: 'evento' | 'empresa' | 'asociacion';
  empresaVinculada?: string | null;
  empresa: string;
  evento: string;
  responsable: string | null;
  fechaEvento: string | null;
  estado: 'activo' | 'cancelado' | 'inactivo' | 'directorio';
  paso?: number;
  nombrePaso?: string;
  etapa?: number;
  espera?: string;
  siguiente?: string;
  liga?: string | null;
  dias?: number;
  color?: Color;
  texto?: string;
};

export type Tablero = {
  actualizado: string;
  etapas: { n: string; pasos: string }[];
  pasos: ({ n: number; nombre: string; etapa: number } | null)[];
  resumen?: { directorio: number; sinRespuesta: number };
  tarjetas: Tarjeta[];
};

export class SinSesion extends Error {}

export async function pedirPanel<T>(params: Record<string, string>): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new SinSesion();
  const r = await fetch('/api/panel?' + new URLSearchParams(params), {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await r.json().catch(() => ({}));
  if (r.status === 401) throw new SinSesion(body.message);
  if (!r.ok) throw new Error(body.message || 'No se pudo cargar el panel.');
  return body as T;
}

export const COLORES: Record<Color, { fondo: string; texto: string; punto: string }> = {
  verde: { fondo: '#E3F4EA', texto: '#1F6B42', punto: '#2E9B5F' },
  amarillo: { fondo: '#FFF4D6', texto: '#7A5500', punto: '#E0A800' },
  rojo: { fondo: '#FDE3DD', texto: '#9E2A10', punto: '#E8401C' },
};

export function fechaCorta(iso: string | null | undefined) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Vuelve a cargar cada minuto mientras la pestaña está a la vista, y al regresar a ella.
// Pausado con la pestaña oculta para no gastar consultas a Airtable.
export const AUTO_MS = 60 * 1000;
export function useAutoActualizar(cargar: () => void) {
  const ref = useRef(cargar);
  ref.current = cargar;
  useEffect(() => {
    let ultima = Date.now();
    const tocar = () => { ultima = Date.now(); ref.current(); };
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') tocar();
    }, AUTO_MS);
    const alVolver = () => {
      if (document.visibilityState === 'visible' && Date.now() - ultima >= AUTO_MS) tocar();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', alVolver); };
  }, []);
}
