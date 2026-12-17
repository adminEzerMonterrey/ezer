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
    `flex items-center gap-3 rounded-xl px-4 py-3 font-bold text-[18px] transition-colors ${isActive ? 'bg-white text-[#1A2E6C]' : 'text-white hover:bg-white/10'}`;

  return (
    <>
      {/* Barra superior en celular y tableta chica */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-[#1A2E6C] text-white px-4 py-3">
        <p className="font-extrabold tracking-wide">EZER · Panel</p>
        <button onClick={() => setAbierto(!abierto)} aria-expanded={abierto} aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
          className="flex items-center gap-2 border border-white/40 rounded-lg px-3 py-2 font-bold">
          {abierto ? <X size={22} /> : <Menu size={22} />} Menú
        </button>
      </div>

      <aside className={`${abierto ? 'block' : 'hidden'} lg:block bg-[#1A2E6C] lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto`}>
        <nav aria-label="Secciones del panel" className="flex flex-col gap-5 p-4 lg:min-h-full">
          <div className="hidden lg:block px-2 pt-2">
            <p className="text-sm font-bold tracking-widest uppercase text-[#FFB4A1]">EZER</p>
            <p className="text-2xl font-extrabold text-white">Voluntariado</p>
          </div>
          {GRUPOS.map((g) => {
            const opciones = g.opciones.filter((o) => !o.soloAdmin || puedeCobranza);
            if (!opciones.length) return null;
            return (
              <div key={g.titulo ?? 'inicio'} className="flex flex-col gap-1">
                {g.titulo && <p className="px-4 text-sm font-bold tracking-widest uppercase text-white/60">{g.titulo}</p>}
                {opciones.map((o) => o.externo ? (
                  <a key={o.to} href={o.to} className={clase({ isActive: false })}>
                    <o.icono size={22} /> {o.texto}
                  </a>
                ) : (
                  <NavLink key={o.to} to={o.to} end={o.fin} className={clase}>
                    <o.icono size={22} /> {o.texto}
                  </NavLink>
                ))}
              </div>
            );
          })}
          <button onClick={() => supabase.auth.signOut()}
            className="lg:mt-auto flex items-center gap-3 rounded-xl px-4 py-3 font-bold text-[18px] text-white border border-white/30 hover:bg-white/10">
            <LogOut size={22} /> Salir
          </button>
        </nav>
      </aside>
    </>
  );
}
