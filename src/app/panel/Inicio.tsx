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

function TarjetaInicio({ to, icono: Icono, titulo, descripcion, numero, detalle, aviso, externo }: {
  to: string; icono: typeof Building2; titulo: string; descripcion: string;
  numero?: number | null; detalle?: string; aviso?: string | null; externo?: boolean;
}) {
  const cuerpo = (
    <>
      <div className="flex items-center gap-3">
        <span className="rounded-xl bg-[#E4ECFB] text-[#1A2E6C] p-3"><Icono size={28} /></span>
        <h2 className="text-2xl font-extrabold text-[#1A2E6C]">{titulo}</h2>
      </div>
      <p className="text-[#5B6584]">{descripcion}</p>
      {numero != null && (
        <p className="flex items-baseline gap-2">
          <span className="text-4xl font-extrabold text-[#16244F]">{numero}</span>
          <span className="text-[#5B6584]">{detalle}</span>
        </p>
      )}
      {aviso && <p className="rounded-lg bg-[#FDE3DD] text-[#9E2A10] px-3 py-2 font-semibold">{aviso}</p>}
      <span className="mt-auto flex items-center gap-2 font-bold text-[#E8401C]">Abrir <ArrowRight size={20} /></span>
    </>
  );
  const clase = 'flex flex-col gap-3 bg-white rounded-2xl border border-[#DCE1EE] p-6 hover:border-[#1A2E6C] hover:shadow-md transition';
  return externo ? <a href={to} className={clase}>{cuerpo}</a> : <Link to={to} className={clase}>{cuerpo}</Link>;
}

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
    <main className="min-h-screen bg-[#F6F7FB] text-[#16244F] text-[18px] leading-relaxed">
      <Encabezado titulo="Inicio" cargando={cargando} onActualizar={() => cargar(true)} />
      <div className="max-w-[1500px] mx-auto px-4 py-6 flex flex-col gap-6">
        <p className="text-xl text-[#5B6584]">¿Qué quieres revisar hoy? Da clic en una tarjeta.</p>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <TarjetaInicio to="/panel/empresas" icono={Building2} titulo="Empresas"
            descripcion="En qué paso va cada empresa y su evento."
            numero={conteo(datos.empresas, activos)} detalle="en proceso"
            aviso={tocaEmp ? `${tocaEmp} esperan algo del equipo` : null} />
          <TarjetaInicio to="/panel/asociaciones" icono={HeartHandshake} titulo="Asociaciones"
            descripcion="En qué paso va cada asociación."
            numero={conteo(datos.asociaciones, activos)} detalle="en proceso"
            aviso={tocaAso ? `${tocaAso} esperan algo del equipo` : null} />
          <TarjetaInicio to="/panel/calendario" icono={CalendarDays} titulo="Calendario"
            descripcion="Eventos, cursos y reuniones del mes."
            numero={proximos} detalle="en los próximos 7 días" />
          <TarjetaInicio to="/panel/impacto" icono={BarChart3} titulo="Impacto"
            descripcion="Voluntarios, horas y calificaciones por mes, empresa y asociación." />
          {puedeCobranza && (
            <TarjetaInicio to="/panel/cobranza" icono={HandCoins} titulo="Cobranza"
              descripcion="Cotizaciones, pagos pendientes y pagos por verificar." />
          )}
          <TarjetaInicio to="/panel/eventos" icono={Globe} titulo="Eventos del sitio"
            descripcion="Catálogo de eventos de la página web: subir, editar y exportar interesados." />
        </div>
      </div>
    </main>
  );
}
