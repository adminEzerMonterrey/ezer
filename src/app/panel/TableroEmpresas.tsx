import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { Encabezado } from './Encabezado';
import { BarraFiltros, BotonFiltro, Buscador, Interruptor } from './Filtros';
import { supabase } from '../../supabaseClient';
import { COLORES, fechaCorta, pedirPanel, SinSesion, type Tablero, type Tarjeta, useAutoActualizar } from './api';

const ESPERA: Record<string, string> = {
  equipo: 'Le toca al equipo',
  admin: 'Le toca a administración',
  empresa: 'Esperando a la empresa',
  'empresa y asociación': 'Esperando a empresa y asociación',
  asociación: 'Esperando a la asociación',
  sistema: 'Sale solo',
};
const nosToca = (t: Tarjeta) => t.espera === 'equipo' || t.espera === 'admin';

type Tipo = 'empresas' | 'asociaciones';
const TOTAL: Record<Tipo, number> = { empresas: 20, asociaciones: 8 };

export function TableroEmpresas() {
  return <TableroPanel tipo="empresas" />;
}
export function TableroAsociaciones() {
  return <TableroPanel tipo="asociaciones" />;
}

function TableroPanel({ tipo }: { tipo: Tipo }) {
  const [params, setParams] = useSearchParams();
  const [datos, setDatos] = useState<Tablero | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [etapaMovil, setEtapaMovil] = useState(0);

  const paso = params.get('paso');
  const etapa = params.get('etapa');
  const meToca = params.get('toca') === '1';
  const buscar = params.get('q') || '';
  const pruebas = params.get('pruebas') === '1';

  const cargar = async (fresco = false) => {
    setCargando(true);
    setError('');
    try {
      setDatos(await pedirPanel<Tablero>({ vista: tipo === 'empresas' ? 'tablero' : 'asociaciones', ...(fresco ? { fresco: '1' } : {}), ...(pruebas ? { pruebas: '1' } : {}) }));
    } catch (e) {
      if (e instanceof SinSesion) await supabase.auth.signOut();
      else setError(e instanceof Error ? e.message : 'No se pudo cargar el panel.');
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => { setDatos(null); cargar(); }, [pruebas, tipo]); // eslint-disable-line react-hooks/exhaustive-deps
  useAutoActualizar(() => cargar());

  const cambiar = (k: string, v: string | null) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    setParams(p, { replace: true });
  };

  const visibles = useMemo(() => {
    if (!datos) return [];
    const q = buscar.trim().toLowerCase();
    return datos.tarjetas.filter((t) =>
      (paso === null || String(t.paso) === paso) &&
      (etapa === null || String(t.etapa) === etapa) &&
      (!meToca || nosToca(t)) &&
      (!q || `${t.empresa} ${t.evento}`.toLowerCase().includes(q)));
  }, [datos, paso, etapa, meToca, buscar]);

  const etapaDePaso = paso !== null && datos ? datos.pasos[Number(paso)]?.etapa : null;
  useEffect(() => {
    if (etapaDePaso != null) setEtapaMovil(etapaDePaso);
    else if (etapa !== null) setEtapaMovil(Number(etapa));
  }, [etapaDePaso, etapa]);

  const filtroTexto = paso !== null && datos
    ? `Paso ${paso}: ${datos.pasos[Number(paso)]?.nombre ?? ''}`
    : etapa !== null && datos ? `Etapa: ${datos.etapas[Number(etapa)]?.n ?? ''}` : '';

  return (
    <main className="min-h-screen text-[#16244F] text-[18px] leading-relaxed">
      <Encabezado titulo={`Panel de ${tipo === 'empresas' ? 'Empresas' : 'Asociaciones'}`} cargando={cargando} onActualizar={() => cargar(true)} />

      <div className="max-w-[1500px] mx-auto px-4 lg:px-8 py-5 flex flex-col gap-4">
        <BarraFiltros
          activos={[meToca, buscar, paso !== null || etapa !== null, pruebas].filter(Boolean).length}
          onLimpiar={() => setParams(new URLSearchParams(), { replace: true })}
          extras={<Interruptor activo={pruebas} onCambio={(v) => cambiar('pruebas', v ? '1' : null)} texto="Registros de prueba" />}>
          <Buscador valor={buscar} onCambio={(v) => cambiar('q', v)} texto={tipo === 'empresas' ? 'Buscar empresa o evento' : 'Buscar asociación'} />
          <BotonFiltro activo={meToca} onCambio={(v) => cambiar('toca', v ? '1' : null)}>👆 Me toca</BotonFiltro>
          {filtroTexto && (
            <span className="flex items-center gap-2 bg-[#1A2E6C] text-white rounded-full pl-4 pr-1 py-1 font-semibold">
              {filtroTexto}
              <button onClick={() => { const p = new URLSearchParams(params); p.delete('paso'); p.delete('etapa'); setParams(p, { replace: true }); }}
                aria-label="Quitar filtro de paso" className="bg-white/20 hover:bg-white/30 rounded-md w-8 h-8">✕</button>
            </span>
          )}
        </BarraFiltros>

        {/* Leyenda */}
        <div className="flex flex-wrap gap-4 text-base text-[#6B7280]">
          {(['verde', 'amarillo', 'rojo'] as const).map((c) => (
            <span key={c} className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ background: COLORES[c].punto }} />
              {c === 'verde' ? 'A tiempo' : c === 'amarillo' ? 'Revisar (5 días o más en el paso)' : 'Atrasado'}
            </span>
          ))}
        </div>

        {error && <p role="alert" className="bg-[#FDE3DD] text-[#9E2A10] rounded-2xl px-4 py-3">{error}</p>}
        {!datos && cargando && <p className="text-[#6B7280]">Cargando…</p>}

        {datos && (
          <>
            {/* Pestañas en celular */}
            <div className="flex gap-2 overflow-x-auto lg:hidden">
              {datos.etapas.map((e, i) => (
                <button key={e.n} onClick={() => setEtapaMovil(i)} aria-pressed={etapaMovil === i}
                  className={`whitespace-nowrap rounded-full px-4 py-2 border ${etapaMovil === i ? 'bg-[#1A2E6C] text-white border-[#1A2E6C]' : 'bg-white border-[#D1D5DB]'}`}>
                  {e.n} ({visibles.filter((t) => t.etapa === i).length})
                </button>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-5">
              {datos.etapas.map((e, i) => {
                const lista = visibles.filter((t) => t.etapa === i)
                  .sort((a, b) => (a.paso ?? 0) - (b.paso ?? 0) || (b.dias ?? 0) - (a.dias ?? 0));
                return (
                  <section key={e.n} className={`${etapaMovil === i ? '' : 'hidden'} lg:block bg-white/60 rounded-3xl border border-white p-3`}>
                    <h2 className="flex items-baseline justify-between border-t-4 pt-2 mb-3 px-1" style={{ borderColor: ['#1A2E6C', '#E8401C', '#F5C200', '#1A2E6C', '#2E9B5F'][i % 5] }}>
                      <span className="text-xl font-extrabold">{e.n}</span>
                      <span className="text-base text-[#6B7280]">pasos {e.pasos} · {lista.length}</span>
                    </h2>
                    <div className="flex flex-col gap-3">
                      {lista.length === 0 && <p className="text-base text-[#6B7280]">Nada aquí.</p>}
                      {lista.map((t) => <TarjetaEvento key={t.id} t={t} total={TOTAL[tipo]} />)}
                    </div>
                  </section>
                );
              })}
            </div>
            {datos.resumen && (
              <p className="text-base text-[#6B7280]">
                Además: <b>{datos.resumen.directorio}</b> del directorio por invitar y <b>{datos.resumen.sinRespuesta}</b> sin respuesta (no aparecen en el tablero).{' '}
                <a href="https://airtable.com/appZA6fc9TRQz2upb/pag06YrND3XbeUgTZ" target="_blank" rel="noreferrer" className="underline text-[#1A2E6C]">Verlas en Airtable</a>
              </p>
            )}
            <p className="text-sm text-[#6B7280]">Datos de Airtable; se actualizan solos cada minuto. Última vez: {new Date(datos.actualizado).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}.</p>
          </>
        )}
      </div>
    </main>
  );
}

function TarjetaEvento({ t, total }: { t: Tarjeta; total: number }) {
  const c = COLORES[t.color ?? 'verde'];
  const contenido = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="font-extrabold text-[19px] leading-snug">{t.empresa}</p>
        <span className="shrink-0 rounded-full px-3 py-0.5 text-sm font-bold" style={{ background: c.fondo, color: c.texto }}>
          {t.texto}
        </span>
      </div>
      {t.evento && <p className="text-base text-[#6B7280] leading-snug">{t.evento}</p>}
      <p className="font-semibold">Paso {t.paso}/{total} · {t.nombrePaso}</p>
      {t.empresaVinculada && <p className="text-base">Con: <b>{t.empresaVinculada}</b></p>}
      <p className="text-base">
        <span className="font-semibold">{ESPERA[t.espera ?? ''] ?? ''}:</span> {t.siguiente}
      </p>
      <p className="text-sm text-[#6B7280]">
        {t.dias ?? 0} {t.dias === 1 ? 'día hábil' : 'días hábiles'} en este paso
        {t.fechaEvento ? ` · Evento: ${fechaCorta(t.fechaEvento)}` : ''}
        {t.responsable ? ` · ${t.responsable}` : ''}
      </p>
    </>
  );
  return (
    <article className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] border-l-[6px] p-4 flex flex-col gap-2" style={{ borderLeftColor: c.punto }}>
      {t.tipo !== 'empresa'
        ? <Link to={t.tipo === 'evento' ? `/panel/empresas/${t.id}` : `/panel/asociaciones/${t.id}`} className="flex flex-col gap-2 no-underline text-inherit hover:-translate-y-0.5 hover:shadow-lg transition">{contenido}</Link>
        : contenido}
      {t.liga && (nosToca(t) || t.tipo === 'asociacion') && (
        <a href={t.liga} target="_blank" rel="noreferrer"
          className="mt-1 flex items-center justify-center gap-2 bg-[#E8401C] hover:bg-[#1A2E6C] transition-colors text-white rounded-full py-2 font-bold">
          Hacerlo en Airtable <ExternalLink size={18} />
        </a>
      )}
    </article>
  );
}
