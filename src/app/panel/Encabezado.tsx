import { NavLink } from 'react-router-dom';
import { LogOut, RefreshCw } from 'lucide-react';
import { supabase } from '../../supabaseClient';

const SECCIONES = [
  { to: '/panel/empresas', texto: 'Empresas' },
  { to: '/panel/asociaciones', texto: 'Asociaciones' },
  { to: '/panel/calendario', texto: 'Calendario' },
  { to: '/panel/cobranza', texto: 'Cobranza' },
  { to: '/panel/impacto', texto: 'Impacto' },
];

export function Encabezado({ titulo, cargando, onActualizar }: { titulo: string; cargando: boolean; onActualizar: () => void }) {
  return (
    <header className="bg-white border-b border-[#DCE1EE]">
      <div className="max-w-[1500px] mx-auto px-4 py-4 flex flex-wrap items-center gap-3 justify-between">
        <div>
          <p className="text-sm font-bold tracking-widest uppercase text-[#E8401C]">EZER · Voluntariado</p>
          <h1 className="text-3xl font-extrabold text-[#1A2E6C]">{titulo}</h1>
        </div>
        <nav className="flex flex-wrap gap-2" aria-label="Secciones del panel">
          {SECCIONES.map((x) => (
            <NavLink key={x.to} to={x.to}
              className={({ isActive }) => `rounded-full px-5 py-2 font-bold border-2 border-[#1A2E6C] ${isActive ? 'bg-[#1A2E6C] text-white' : 'bg-white text-[#1A2E6C]'}`}>
              {x.texto}
            </NavLink>
          ))}
        </nav>
        <div className="flex gap-2">
          <button onClick={onActualizar} className="flex items-center gap-2 border border-[#BFC6D9] rounded-lg px-4 py-2 bg-white">
            <RefreshCw size={20} className={cargando ? 'animate-spin' : ''} /> Actualizar
          </button>
          <button onClick={() => supabase.auth.signOut()} className="flex items-center gap-2 border border-[#BFC6D9] rounded-lg px-4 py-2 bg-white">
            <LogOut size={20} /> Salir
          </button>
        </div>
      </div>
    </header>
  );
}
