import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import { fechaCorta, pedirPanel, SinSesion, useAutoActualizar } from './api';
import { Encabezado } from './Encabezado';
import { BarraFiltros, Interruptor, Selector } from './Filtros';

type Grupo = { nombre: string; eventos: number; voluntarios: number; horas: number; calificacion: number | null };
type Respuesta = {
  actualizado: string;
  anio: string;
  totales: { eventos: number; voluntarios: number; horas: number; beneficiarios: number; calificacion: number | null; empresas: number; asociaciones: number };
  meses: { mes: number; eventos: number; voluntarios: number; horas: number }[];
  porEmpresa: Grupo[];
  porAsociacion: Grupo[];
  sinCapturar: { id: string; empresa: string; evento: string; dia: string }[];
};

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MESES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const n = (x: number) => x.toLocaleString('es-MX', { maximumFractionDigits: 1 });
const SERIE = '#1A2E6C'; // una sola serie: el azul de EZER, sin leyenda

export function Impacto() {
  const [params, setParams] = useSearchParams();
  const anioActual = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Monterrey' }).slice(0, 4);
  const anio = /^\d{4}$/.test(params.get('anio') || '') ? params.get('anio')! : anioActual;
  const pruebas = params.get('pruebas') === '1';
  const [datos, setDatos] = useState<Respuesta | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  const cambiar = (k: string, v: string | null) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    setParams(p, { replace: true });
  };

  const cargar = async (fresco = false) => {
    setCargando(true);
    setError('');
    try {
      setDatos(await pedirPanel<Respuesta>({ vista: 'impacto', ...(fresco ? { fresco: '1' } : {}), anio, ...(pruebas ? { pruebas: '1' } : {}) }));
    } catch (e) {
      if (e instanceof SinSesion) await supabase.auth.signOut();
      else setError(e instanceof Error ? e.message : 'No se pudo cargar el impacto.');
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => { cargar(); }, [anio, pruebas]); // eslint-disable-line react-hooks/exhaustive-deps
  useAutoActualizar(() => cargar());

  const t = datos?.totales;

  return (
    <main className="min-h-screen text-[#16244F] text-[18px] leading-relaxed">
      <Encabezado titulo="Impacto" cargando={cargando} onActualizar={() => cargar(true)} />

      <div className="max-w-[1500px] mx-auto px-4 lg:px-8 py-5 flex flex-col gap-5">
        <BarraFiltros
          activos={[anio !== anioActual, pruebas].filter(Boolean).length}
          onLimpiar={() => setParams(new URLSearchParams(), { replace: true })}
          extras={<Interruptor activo={pruebas} onCambio={(v) => cambiar('pruebas', v ? '1' : null)} texto="Registros de prueba" />}>
          <Selector etiqueta="Año" valor={anio} opciones={[0, 1, 2].map((i) => String(Number(anioActual) - i))}
            onCambio={(v) => cambiar('anio', v === anioActual ? null : v)} />
        </BarraFiltros>

        {error && <p role="alert" className="bg-[#FDE3DD] text-[#9E2A10] rounded-2xl px-4 py-3">{error}</p>}
        {cargando && !datos && <p className="text-[#6B7280]">Cargando…</p>}

        {datos && t && (
          <>
            {/* Cifras principales */}
            <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
              <Cifra valor={n(t.horas)} texto="horas de voluntariado" grande />
              <Cifra valor={n(t.voluntarios)} texto="voluntarios asistieron" grande />
              <Cifra valor={n(t.eventos)} texto={t.eventos === 1 ? 'evento realizado' : 'eventos realizados'} grande />
              <Cifra valor={t.calificacion != null ? `${n(t.calificacion)} / 5` : 'Sin datos'} texto="calificación promedio" grande />
              <Cifra valor={n(t.empresas)} texto="empresas participaron" />
              <Cifra valor={n(t.asociaciones)} texto="asociaciones apoyadas" />
              <Cifra valor={t.beneficiarios ? n(t.beneficiarios) : 'Sin datos'} texto="personas atendidas (cuando se capturó)" />
            </div>

            {datos.sinCapturar.length > 0 && (
              <section className="bg-[#FFF4D6] border border-[#E0A800] rounded-xl p-4">
                <h2 className="font-extrabold text-[#7A5500]">
                  ⚠️ {datos.sinCapturar.length} {datos.sinCapturar.length === 1 ? 'evento realizado no tiene' : 'eventos realizados no tienen'} voluntarios u horas capturados
                </h2>
                <p className="text-base text-[#7A5500]">Sin esos datos no cuentan en las cifras ni en el reporte para la empresa.</p>
                <ul className="mt-2 flex flex-col gap-1">
                  {datos.sinCapturar.map((e) => (
                    <li key={e.id}>
                      <Link to={`/panel/empresas/${e.id}`} className="underline text-[#1A2E6C] font-semibold">{e.empresa}</Link>
                      {e.evento ? ` · ${e.evento}` : ''}{e.dia ? ` · ${fechaCorta(e.dia)}` : ''}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <HorasPorMes meses={datos.meses} anio={datos.anio} />

            <div className="grid gap-5 lg:grid-cols-2">
              <TablaGrupo titulo="Por empresa" filas={datos.porEmpresa} />
              <TablaGrupo titulo="Por asociación" filas={datos.porAsociacion} />
            </div>

            <p className="text-sm text-[#6B7280]">
              Cuenta los eventos en fase “Evento realizado” o “Cerrado” con fecha en {datos.anio}. Horas = voluntarios × horas por voluntario.
              La calificación pesa más los eventos con más respuestas. Se actualiza solo cada minuto; última vez: {new Date(datos.actualizado).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}
            </p>
          </>
        )}
      </div>
    </main>
  );
}

function Cifra({ valor, texto, grande }: { valor: string; texto: string; grande?: boolean }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-4">
      <p className={`${grande ? 'text-4xl' : 'text-2xl'} font-extrabold leading-tight`}>{valor}</p>
      <p className="text-base text-[#6B7280]">{texto}</p>
    </div>
  );
}

// Barras de horas por mes: una serie, valor visible encima, detalle al pasar el mouse o con el teclado.
function HorasPorMes({ meses, anio }: { meses: Respuesta['meses']; anio: string }) {
  const [activo, setActivo] = useState<number | null>(null);
  const max = Math.max(...meses.map((m) => m.horas), 1);
  const ALTO = 220;
  return (
    <section className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-4">
      <h2 className="text-xl font-extrabold">Horas de voluntariado por mes</h2>
      <p className="text-base text-[#6B7280] mb-3">{anio}</p>
      <div className="relative">
        <div className="grid grid-cols-12 gap-[2px] items-end border-b border-[#D1D5DB]" style={{ height: ALTO + 28 }}>
          {meses.map((m, i) => {
            const h = m.horas ? Math.max(4, (m.horas / max) * ALTO) : 0;
            return (
              <button key={m.mes} type="button"
                onMouseEnter={() => setActivo(i)} onMouseLeave={() => setActivo(null)} onFocus={() => setActivo(i)} onBlur={() => setActivo(null)}
                aria-label={`${MESES_LARGO[i]}: ${n(m.horas)} horas, ${m.voluntarios} voluntarios, ${m.eventos} eventos`}
                className="h-full flex flex-col justify-end items-center px-[15%] cursor-default focus:outline-none">
                <span className="text-sm font-bold text-[#16244F] mb-1">{m.horas ? n(m.horas) : ''}</span>
                <span className="w-full max-w-[44px] rounded-t-[4px] transition-opacity"
                  style={{ height: h, background: SERIE, opacity: activo === null || activo === i ? 1 : 0.45 }} />
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-12 gap-[2px] text-center text-base text-[#6B7280] mt-1">
          {MESES.map((m) => <span key={m}>{m}</span>)}
        </div>
        {activo !== null && (
          <div role="status" className="absolute top-0 right-0 bg-[#16244F] text-white rounded-lg px-4 py-2 text-base shadow-lg">
            <b className="capitalize">{MESES_LARGO[activo]}</b>: {n(meses[activo].horas)} horas · {meses[activo].voluntarios} voluntarios · {meses[activo].eventos} {meses[activo].eventos === 1 ? 'evento' : 'eventos'}
          </div>
        )}
      </div>
    </section>
  );
}

function TablaGrupo({ titulo, filas }: { titulo: string; filas: Grupo[] }) {
  return (
    <section className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-4 overflow-x-auto">
      <h2 className="text-xl font-extrabold mb-2">{titulo}</h2>
      {filas.length === 0 ? <p className="text-[#6B7280]">Sin eventos realizados.</p> : (
        <table className="w-full text-base">
          <thead>
            <tr className="text-left text-[#6B7280] border-b border-[#E5E7EB]">
              <th className="py-2 pr-2 font-semibold">Nombre</th>
              <th className="py-2 px-2 font-semibold text-right">Eventos</th>
              <th className="py-2 px-2 font-semibold text-right">Voluntarios</th>
              <th className="py-2 px-2 font-semibold text-right">Horas</th>
              <th className="py-2 pl-2 font-semibold text-right">Calificación</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.nombre} className="border-b border-[#EEF2FF] last:border-0">
                <td className="py-2 pr-2 font-semibold">{f.nombre}</td>
                <td className="py-2 px-2 text-right tabular-nums">{f.eventos}</td>
                <td className="py-2 px-2 text-right tabular-nums">{n(f.voluntarios)}</td>
                <td className="py-2 px-2 text-right tabular-nums">{n(f.horas)}</td>
                <td className="py-2 pl-2 text-right tabular-nums">{f.calificacion != null ? `${n(f.calificacion)} / 5` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
