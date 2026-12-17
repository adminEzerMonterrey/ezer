import { RefreshCw } from 'lucide-react';

// La navegación vive en MenuLateral; aquí solo el título y el botón Actualizar.
export function Encabezado({ titulo, cargando, onActualizar }: { titulo: string; cargando: boolean; onActualizar: () => void }) {
  return (
    <header>
      <div className="max-w-[1500px] mx-auto px-4 lg:px-8 pt-6 lg:pt-8 pb-2 flex flex-wrap items-end gap-3 justify-between">
        <div>
          <p className="text-sm font-bold tracking-widest uppercase text-[#E8401C]">EZER · Voluntariado</p>
          <h1 className="text-3xl lg:text-4xl font-extrabold text-[#1A2E6C] leading-tight">{titulo}</h1>
          <span className="block mt-2 h-1 w-14 rounded-full bg-[#F5C200]" aria-hidden />
        </div>
        <button onClick={onActualizar}
          className="flex items-center gap-2 rounded-full px-5 py-2.5 bg-white border border-[#E5E7EB] text-[#1A2E6C] font-bold shadow-sm hover:shadow-md hover:border-[#1A2E6C] transition">
          <RefreshCw size={18} className={cargando ? 'animate-spin' : ''} /> Actualizar
        </button>
      </div>
    </header>
  );
}
