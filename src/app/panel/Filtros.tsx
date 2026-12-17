import type { ReactNode } from 'react';
import { Search, X } from 'lucide-react';

// Barra de filtros común a todas las vistas del panel: misma forma, mismo orden.
// Izquierda: lo que filtra (buscar, opciones). Derecha, tras una línea: "Mostrar también".

export function BarraFiltros({ children, extras, activos, onLimpiar }: {
  children: ReactNode;
  extras?: ReactNode;
  activos?: number;
  onLimpiar?: () => void;
}) {
  return (
    <section aria-label="Filtros" className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-3 sm:p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:flex-wrap">
      <div className="flex flex-wrap items-center gap-3 flex-1">{children}</div>
      {extras && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 lg:border-l lg:border-[#E5E7EB] lg:pl-5 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#E5E7EB]">
          <span className="text-sm font-bold uppercase tracking-wider text-[#6B7280]">Mostrar también</span>
          {extras}
        </div>
      )}
      {!!activos && onLimpiar && (
        <button onClick={onLimpiar} className="flex items-center gap-1 text-base font-semibold text-[#9E2A10] underline lg:ml-2">
          <X size={18} /> Quitar filtros ({activos})
        </button>
      )}
    </section>
  );
}

export function Buscador({ valor, onCambio, texto }: { valor: string; onCambio: (v: string | null) => void; texto: string }) {
  return (
    <label className="relative flex items-center w-full sm:w-auto">
      <span className="sr-only">{texto}</span>
      <Search size={20} className="absolute left-3 text-[#6B7280] pointer-events-none" />
      <input type="search" placeholder={texto} value={valor} onChange={(e) => onCambio(e.target.value || null)}
        className="w-full sm:w-[300px] border-2 border-[#D1D5DB] focus:border-[#1A2E6C] outline-none rounded-full pl-10 pr-10 py-2 bg-white" />
      {valor && (
        <button type="button" onClick={() => onCambio(null)} aria-label="Borrar búsqueda"
          className="absolute right-2 w-7 h-7 rounded-full flex items-center justify-center text-[#6B7280] hover:bg-[#EEF2FF]">
          <X size={18} />
        </button>
      )}
    </label>
  );
}

// Grupo de botones donde solo uno queda elegido (como pestañas pequeñas).
export function Opciones<T extends string>({ etiqueta, valor, opciones, onCambio }: {
  etiqueta: string;
  valor: T | null;
  opciones: { valor: T | null; texto: string; color?: string }[];
  onCambio: (v: T | null) => void;
}) {
  return (
    <div role="group" aria-label={etiqueta} className="flex items-center gap-2 flex-wrap">
      <span className="text-base font-semibold text-[#6B7280]">{etiqueta}</span>
      <div className="flex flex-wrap rounded-full border-2 border-[#1A2E6C] overflow-hidden">
        {opciones.map((o, i) => {
          const elegido = valor === o.valor;
          return (
            <button key={o.texto} type="button" onClick={() => onCambio(o.valor)} aria-pressed={elegido}
              className={`flex items-center gap-2 px-4 py-1.5 font-bold ${i ? 'border-l-2 border-[#1A2E6C]' : ''} ${elegido ? 'bg-[#1A2E6C] text-white' : 'bg-white text-[#1A2E6C] hover:bg-[#EEF2FF]'}`}>
              {o.color && <span className="w-3 h-3 rounded-full border border-white" style={{ background: o.color }} />}
              {o.texto}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Botón que se prende y se apaga (ej. "Me toca").
export function BotonFiltro({ activo, onCambio, children }: { activo: boolean; onCambio: (v: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" onClick={() => onCambio(!activo)} aria-pressed={activo}
      className={`rounded-full px-4 py-1.5 font-bold border-2 border-[#E8401C] ${activo ? 'bg-[#E8401C] text-white' : 'bg-white text-[#E8401C] hover:bg-[#FDE3DD]'}`}>
      {activo ? '✓ ' : ''}{children}
    </button>
  );
}

// Interruptor para "Mostrar también" (cancelados, pruebas).
export function Interruptor({ activo, onCambio, texto }: { activo: boolean; onCambio: (v: boolean) => void; texto: string }) {
  return (
    <button type="button" role="switch" aria-checked={activo} onClick={() => onCambio(!activo)}
      className="flex items-center gap-2 text-base text-[#16244F]">
      <span className={`relative w-11 h-6 rounded-full transition-colors ${activo ? 'bg-[#1A2E6C]' : 'bg-[#D1D5DB]'}`}>
        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${activo ? 'left-[22px]' : 'left-0.5'}`} />
      </span>
      {texto}
    </button>
  );
}

export function Selector({ etiqueta, valor, opciones, onCambio }: {
  etiqueta: string; valor: string; opciones: string[]; onCambio: (v: string) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-base font-semibold text-[#6B7280]">
      {etiqueta}
      <select value={valor} onChange={(e) => onCambio(e.target.value)}
        className="border-2 border-[#D1D5DB] focus:border-[#1A2E6C] outline-none rounded-xl px-3 py-1.5 bg-white font-bold text-[#16244F] text-[18px]">
        {opciones.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
}
