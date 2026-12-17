import { RefreshCw } from 'lucide-react';

// La navegación vive en MenuLateral; aquí solo el título y el botón Actualizar.
export function Encabezado({ titulo, cargando, onActualizar }: { titulo: string; cargando: boolean; onActualizar: () => void }) {
  return (
    <header className="bg-white border-b border-[#DCE1EE]">
      <div className="max-w-[1500px] mx-auto px-4 py-4 flex flex-wrap items-center gap-3 justify-between">
        <div>
          <p className="text-sm font-bold tracking-widest uppercase text-[#E8401C]">EZER · Voluntariado</p>
          <h1 className="text-3xl font-extrabold text-[#1A2E6C]">{titulo}</h1>
        </div>
        <button onClick={onActualizar} className="flex items-center gap-2 border border-[#BFC6D9] rounded-lg px-4 py-2 bg-white">
          <RefreshCw size={20} className={cargando ? 'animate-spin' : ''} /> Actualizar
        </button>
      </div>
    </header>
  );
}
