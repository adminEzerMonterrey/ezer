import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BarChart3, Building2, CalendarDays, Globe, HandCoins, HeartHandshake, Home, LineChart, LogOut, Menu, Settings, Users, X } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { pedirPanel } from './api';

// Se pregunta una vez por sesión del navegador si esta cuenta ve la cobranza (solo admin).
let permisos: Promise<{ cobranza: boolean }> | null = null;
supabase.auth.onAuthStateChange(() => { permisos = null; });
export function usePuedeCobranza() {
  const [puede, setPuede] = useState(false);
  useEffect(() => {
    permisos ??= pedirPanel<{ cobranza: boolean }>({ vista: 'permisos' }).catch(() => ({ cobranza: false }));
    let vivo = true;
    permisos.then((p) => vivo && setPuede(p.cobranza));
    return () => { vivo = false; };
  }, []);
  return puede;
}

type Opcion = { to: string; texto: string; icono: typeof Home; soloAdmin?: boolean; fin?: boolean; externo?: boolean };
const GRUPOS: { titulo: string | null; opciones: Opcion[] }[] = [
  { titulo: null, opciones: [{ to: '/panel/inicio', texto: 'Inicio', icono: Home, fin: true }] },
  {
    titulo: 'Seguimiento', opciones: [
      { to: '/panel/empresas', texto: 'Empresas', icono: Building2 },
      { to: '/panel/asociaciones', texto: 'Asociaciones', icono: HeartHandshake },
      { to: '/panel/calendario', texto: 'Calendario', icono: CalendarDays },
    ],
  },
  {
    titulo: 'Resultados', opciones: [
      { to: '/panel/impacto', texto: 'Impacto', icono: BarChart3 },
      { to: '/panel/cobranza', texto: 'Cobranza', icono: HandCoins, soloAdmin: true },
    ],
  },
  {
    titulo: 'Sitio web', opciones: [
      { to: '/panel/eventos', texto: 'Eventos', icono: Globe },
      { to: '/panel/aliados', texto: 'Empresas aliadas', icono: Users },
      { to: '/panel/estadisticas', texto: 'Estadísticas', icono: LineChart },
    ],
  },
  { titulo: 'Ajustes', opciones: [{ to: '/panel/configuracion', texto: 'Configuración', icono: Settings }] },
];

export function MenuLateral() {
  const puedeCobranza = usePuedeCobranza();
  const [abierto, setAbierto] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setAbierto(false), [pathname]);

  const clase = ({ isActive }: { isActive: boolean }) =>
    `relative flex items-center gap-3 rounded-xl px-4 py-2.5 font-semibold text-[17px] transition-colors ${isActive
      ? 'bg-[#EEF2FF] text-[#1A2E6C] font-bold before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-full before:bg-[#E8401C]'
      : 'text-[#4B5563] hover:bg-[#F8FAFC] hover:text-[#1A2E6C]'}`;

  return (
    <>
      {/* Barra superior en celular y tableta chica */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-white/95 backdrop-blur border-b border-[#E5E7EB] px-4 py-2">
        <img src="/logo-ezer-sin-fondo.png" alt="EZER" className="h-10 w-auto" />
        <button onClick={() => setAbierto(!abierto)} aria-expanded={abierto} aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
          className="flex items-center gap-2 rounded-full bg-[#1A2E6C] text-white px-4 py-2 font-bold">
          {abierto ? <X size={20} /> : <Menu size={20} />} Menú
        </button>
      </div>

      <aside className={`${abierto ? 'block' : 'hidden'} lg:block bg-white border-r border-[#E5E7EB] lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto`}>
        <nav aria-label="Secciones del panel" className="flex flex-col gap-5 p-4 lg:min-h-full">
          <div className="hidden lg:flex flex-col items-start gap-1 px-2 pt-2 pb-3 border-b border-[#F1F5F9]">
            <img src="/logo-ezer-sin-fondo.png" alt="EZER" className="h-12 w-auto" />
            <p className="text-sm font-bold text-[#6B7280]">Panel de voluntariado</p>
          </div>
          {GRUPOS.map((g) => {
            const opciones = g.opciones.filter((o) => !o.soloAdmin || puedeCobranza);
            if (!opciones.length) return null;
            return (
              <div key={g.titulo ?? 'inicio'} className="flex flex-col gap-1">
                {g.titulo && <p className="px-4 pb-1 text-xs font-bold tracking-widest uppercase text-[#9CA3AF]">{g.titulo}</p>}
                {opciones.map((o) => o.externo ? (
                  <a key={o.to} href={o.to} className={clase({ isActive: false })}>
                    <o.icono size={20} /> {o.texto}
                  </a>
                ) : (
                  <NavLink key={o.to} to={o.to} end={o.fin} className={clase}>
                    <o.icono size={20} /> {o.texto}
                  </NavLink>
                ))}
              </div>
            );
          })}
          <button onClick={() => supabase.auth.signOut()}
            className="lg:mt-auto flex items-center gap-3 rounded-xl px-4 py-2.5 font-semibold text-[17px] text-[#991B1B] hover:bg-[#FEF2F2] transition-colors">
            <LogOut size={20} /> Salir
          </button>
        </nav>
      </aside>
    </>
  );
}
