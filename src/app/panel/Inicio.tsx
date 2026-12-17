import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Building2, CalendarDays, Globe, HandCoins, HeartHandshake } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { Encabezado } from './Encabezado';
import { usePuedeCobranza } from './MenuLateral';
import { pedirPanel, SinSesion, type Tablero, type Tarjeta, useAutoActualizar } from './api';

type Calendario = { items: { dia: string; cancelado: boolean }[] };
type Resumen = { empresas: Tablero | null; asociaciones: Tablero | null; calendario: Calendario | null };

const nosToca = (t: Tarjeta) => t.estado === 'activo' && (t.espera === 'equipo' || t.espera === 'admin');
const activos = (t: Tarjeta) => t.estado === 'activo';
const hoyMty = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Monterrey' });
const enDias = (n: number) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Monterrey' });

type Tono = 'azul' | 'naranja' | 'amarillo';
const TONOS: Record<Tono, { fondo: string; icono: string; barra: string }> = {
  azul: { fondo: '#EEF2FF', icono: '#1A2E6C', barra: '#1A2E6C' },
  naranja: { fondo: '#FFF7ED', icono: '#E8401C', barra: '#E8401C' },
  amarillo: { fondo: '#FEFCE8', icono: '#92400E', barra: '#F5C200' },
};

function TarjetaInicio({ to, icono: Icono, titulo, descripcion, numero, detalle, aviso, externo, tono = 'azul' }: {
  to: string; icono: typeof Building2; titulo: string; descripcion: string;
  numero?: number | null; detalle?: string; aviso?: string | null; externo?: boolean; tono?: Tono;
}) {
  const t = TONOS[tono];
  const cuerpo = (
    <>
      <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: t.barra }} aria-hidden />
      <div className="flex items-center gap-4">
        <span className="rounded-2xl p-3.5" style={{ background: t.fondo, color: t.icono }}><Icono size={28} /></span>
        <h2 className="text-2xl font-extrabold text-[#1A2E6C]">{titulo}</h2>
      </div>
      <p className="text-[#6B7280] text-[16px]">{descripcion}</p>
      {numero != null && (
        <p className="flex items-baseline gap-2">
          <span className="text-5xl font-extrabold text-[#1A2E6C]">{numero}</span>
          <span className="text-[#6B7280] text-[16px]">{detalle}</span>
        </p>
      )}
      {aviso && (
        <p className="flex items-center gap-2 rounded-full bg-[#FEF2F2] text-[#991B1B] px-4 py-1.5 text-[16px] font-bold w-fit">
          <span className="h-2 w-2 rounded-full bg-[#E8401C]" aria-hidden /> {aviso}
        </p>
      )}
      <span className="mt-auto pt-2 flex items-center gap-2 font-bold text-[#E8401C] group-hover:gap-3 transition-all">
        Abrir <ArrowRight size={20} />
      </span>
    </>
  );
  const clase = 'group relative overflow-hidden flex flex-col gap-3 bg-white rounded-3xl border border-[#E5E7EB] p-6 pt-7 shadow-[0_2px_12px_rgba(0,0,0,0.05)] hover:-translate-y-1 hover:shadow-xl transition duration-200';
  return externo ? <a href={to} className={clase}>{cuerpo}</a> : <Link to={to} className={clase}>{cuerpo}</Link>;
}

const saludo = () => {
  const h = Number(new Date().toLocaleTimeString('en-US', { timeZone: 'America/Monterrey', hour: 'numeric', hour12: false }));
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
};
const fechaLarga = () => new Date().toLocaleDateString('es-MX', { timeZone: 'America/Monterrey', weekday: 'long', day: 'numeric', month: 'long' });

export function Inicio() {
  const puedeCobranza = usePuedeCobranza();
  const [datos, setDatos] = useState<Resumen>({ empresas: null, asociaciones: null, calendario: null });
  const [cargando, setCargando] = useState(true);

  const cargar = async (fresco = false) => {
    setCargando(true);
    const extra: Record<string, string> = fresco ? { fresco: '1' } : {};
    const pedir = <T,>(p: Record<string, string>) => pedirPanel<T>({ ...p, ...extra }).catch((e) => {
      if (e instanceof SinSesion) supabase.auth.signOut();
      return null;
    });
    const [empresas, asociaciones, calendario] = await Promise.all([
      pedir<Tablero>({ vista: 'tablero' }),
      pedir<Tablero>({ vista: 'asociaciones' }),
      pedir<Calendario>({ vista: 'calendario' }),
    ]);
    setDatos({ empresas, asociaciones, calendario });
    setCargando(false);
  };
  useEffect(() => { cargar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useAutoActualizar(() => cargar());

  const conteo = (t: Tablero | null, f: (x: Tarjeta) => boolean) => (t ? t.tarjetas.filter(f).length : null);
  const hoy = hoyMty();
  const semana = enDias(7);
  const proximos = datos.calendario ? datos.calendario.items.filter((i) => !i.cancelado && i.dia >= hoy && i.dia <= semana).length : null;
  const tocaEmp = conteo(datos.empresas, nosToca);
  const tocaAso = conteo(datos.asociaciones, nosToca);

  return (
    <main className="min-h-screen text-[#16244F] text-[18px] leading-relaxed">
      <Encabezado titulo={`${saludo()} 👋`} cargando={cargando} onActualizar={() => cargar(true)} />
      <div className="max-w-[1500px] mx-auto px-4 lg:px-8 py-6 flex flex-col gap-6">
        <p className="text-xl text-[#6B7280]">
          Hoy es <strong className="text-[#1A2E6C]">{fechaLarga()}</strong>. ¿Qué quieres revisar? Da clic en una tarjeta.
        </p>
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          <TarjetaInicio to="/panel/empresas" icono={Building2} titulo="Empresas"
            descripcion="En qué paso va cada empresa y su evento."
            numero={conteo(datos.empresas, activos)} detalle="en proceso"
            aviso={tocaEmp ? `${tocaEmp} esperan algo del equipo` : null} />
          <TarjetaInicio to="/panel/asociaciones" icono={HeartHandshake} titulo="Asociaciones" tono="naranja"
            descripcion="En qué paso va cada asociación."
            numero={conteo(datos.asociaciones, activos)} detalle="en proceso"
            aviso={tocaAso ? `${tocaAso} esperan algo del equipo` : null} />
          <TarjetaInicio to="/panel/calendario" icono={CalendarDays} titulo="Calendario" tono="amarillo"
            descripcion="Eventos, cursos y reuniones del mes."
            numero={proximos} detalle="en los próximos 7 días" />
          <TarjetaInicio to="/panel/impacto" icono={BarChart3} titulo="Impacto" tono="naranja"
            descripcion="Voluntarios, horas y calificaciones por mes, empresa y asociación." />
          {puedeCobranza && (
            <TarjetaInicio to="/panel/cobranza" icono={HandCoins} titulo="Cobranza" tono="amarillo"
              descripcion="Cotizaciones, pagos pendientes y pagos por verificar." />
          )}
          <TarjetaInicio to="/panel/eventos" icono={Globe} titulo="Eventos del sitio"
            descripcion="Catálogo de eventos de la página web: subir, editar y exportar interesados." />
        </div>
      </div>
    </main>
  );
}
