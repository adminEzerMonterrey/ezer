import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLink, FileText } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { COLORES, fechaCorta, pedirPanel, SinSesion, type Color, useAutoActualizar } from './api';
import { Encabezado } from './Encabezado';
import { BarraFiltros, Buscador, Interruptor, Selector } from './Filtros';

type Cobro = {
  id: string;
  empresa: string;
  evento: string;
  folio: string | null;
  responsable: string | null;
  fechaEvento: string | null;
  monto: number | null;
  columna: 'cotizada' | 'porPagar' | 'porVerificar' | 'pagado';
  cotizadaEl: string;
  pagadoEl: string | null;
  dias: number;
  color: Color;
  texto: string;
  cancelado: boolean;
  cotizacionPdf: string | null;
  liga: string | null;
};
type Respuesta = {
  actualizado: string;
  anio: string;
  columnas: { id: Cobro['columna']; nombre: string; espera: string }[];
  totales: Record<Cobro['columna'], { cuantos: number; monto: number }>;
  tarjetas: Cobro[];
};

const pesos = (n: number | null) =>
  n == null ? 'Sin monto' : n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });

export function Cobranza() {
  const [params, setParams] = useSearchParams();
  const anioActual = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Monterrey' }).slice(0, 4);
  const anio = /^\d{4}$/.test(params.get('anio') || '') ? params.get('anio')! : anioActual;
  const pruebas = params.get('pruebas') === '1';
  const cancelados = params.get('cancelados') === '1';
  const buscar = params.get('q') || '';
  const [datos, setDatos] = useState<Respuesta | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [colMovil, setColMovil] = useState(2);

  const cambiar = (k: string, v: string | null) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    setParams(p, { replace: true });
  };

  const cargar = async (fresco = false) => {
    setCargando(true);
    setError('');
    try {
      setDatos(await pedirPanel<Respuesta>({ vista: 'cobranza', ...(fresco ? { fresco: '1' } : {}), anio,
        ...(pruebas ? { pruebas: '1' } : {}), ...(cancelados ? { cancelados: '1' } : {}) }));
    } catch (e) {
      if (e instanceof SinSesion) await supabase.auth.signOut();
      else setError(e instanceof Error ? e.message : 'No se pudo cargar la cobranza.');
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => { cargar(); }, [anio, pruebas, cancelados]); // eslint-disable-line react-hooks/exhaustive-deps
  useAutoActualizar(() => cargar());

  const visibles = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (datos?.tarjetas || []).filter((t) => !q || `${t.empresa} ${t.evento} ${t.folio ?? ''}`.toLowerCase().includes(q));
  }, [datos, buscar]);

  const porCobrar = datos ? datos.totales.cotizada.monto + datos.totales.porPagar.monto + datos.totales.porVerificar.monto : 0;

  return (
    <main className="min-h-screen text-[#16244F] text-[18px] leading-relaxed">
      <Encabezado titulo="Cobranza" cargando={cargando} onActualizar={() => cargar(true)} />

      <div className="max-w-[1500px] mx-auto px-4 lg:px-8 py-5 flex flex-col gap-4">
        <BarraFiltros
          activos={[buscar, anio !== anioActual, cancelados, pruebas].filter(Boolean).length}
          onLimpiar={() => setParams(new URLSearchParams(), { replace: true })}
          extras={<>
            <Interruptor activo={cancelados} onCambio={(v) => cambiar('cancelados', v ? '1' : null)} texto="Cancelados" />
            <Interruptor activo={pruebas} onCambio={(v) => cambiar('pruebas', v ? '1' : null)} texto="Registros de prueba" />
          </>}>
          <Buscador valor={buscar} onCambio={(v) => cambiar('q', v)} texto="Buscar empresa o folio" />
          <Selector etiqueta="Pagados de" valor={anio} opciones={[0, 1, 2].map((i) => String(Number(anioActual) - i))}
            onCambio={(v) => cambiar('anio', v === anioActual ? null : v)} />
        </BarraFiltros>

        {error && <p role="alert" className="bg-[#FDE3DD] text-[#9E2A10] rounded-2xl px-4 py-3">{error}</p>}
        {cargando && !datos && <p className="text-[#6B7280]">Cargando…</p>}

        {datos && (
          <>
            {/* Resumen */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-4">
                <p className="text-base text-[#6B7280]">Por cobrar (cotizado, por pagar y por verificar)</p>
                <p className="text-3xl font-extrabold">{pesos(porCobrar)}</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-4">
                <p className="text-base text-[#6B7280]">Cobrado en {datos.anio}</p>
                <p className="text-3xl font-extrabold text-[#1F6B42]">{pesos(datos.totales.pagado.monto)}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-base text-[#6B7280]">
              {(['verde', 'amarillo', 'rojo'] as const).map((c) => (
                <span key={c} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ background: COLORES[c].punto }} />
                  {c === 'verde' ? 'A tiempo' : c === 'amarillo' ? 'Revisar (empresa: 7 días; equipo: 1 día)' : 'Atrasado (empresa: 15 días; equipo: 3 días)'}
                </span>
              ))}
            </div>

            {/* Pestañas en celular */}
            <div className="flex gap-2 overflow-x-auto lg:hidden">
              {datos.columnas.map((c, i) => (
                <button key={c.id} onClick={() => setColMovil(i)} aria-pressed={colMovil === i}
                  className={`whitespace-nowrap rounded-full px-4 py-2 border ${colMovil === i ? 'bg-[#1A2E6C] text-white border-[#1A2E6C]' : 'bg-white border-[#D1D5DB]'}`}>
                  {c.nombre} ({visibles.filter((t) => t.columna === c.id).length})
                </button>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-4">
              {datos.columnas.map((col, i) => {
                const lista = visibles.filter((t) => t.columna === col.id)
                  .sort((a, b) => col.id === 'pagado' ? String(b.pagadoEl).localeCompare(String(a.pagadoEl)) : b.dias - a.dias);
                const suma = lista.reduce((a, t) => a + (t.monto || 0), 0);
                return (
                  <section key={col.id} className={`${colMovil === i ? '' : 'hidden'} lg:block bg-white/60 rounded-3xl border border-white p-3`}>
                    <h2 className={`border-t-4 pt-2 mb-3 ${col.id === 'porVerificar' ? 'border-[#E8401C]' : 'border-[#1A2E6C]'}`}>
                      <span className="flex items-baseline justify-between">
                        <span className="text-xl font-extrabold">{col.nombre}</span>
                        <span className="text-base text-[#6B7280]">{lista.length}</span>
                      </span>
                      <span className="block font-bold">{pesos(suma)}</span>
                      <span className="block text-base text-[#6B7280] leading-snug">{col.espera}</span>
                    </h2>
                    <div className="flex flex-col gap-3">
                      {lista.length === 0 && <p className="text-base text-[#6B7280]">Nada aquí.</p>}
                      {lista.map((t) => <TarjetaCobro key={t.id} t={t} />)}
                    </div>
                  </section>
                );
              })}
            </div>

            <p className="text-sm text-[#6B7280]">
              Datos de Airtable; se actualizan solos cada minuto. Última vez: {new Date(datos.actualizado).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })} ·
              El monto es el total de la cotización (incluye el curso si lo lleva). No se muestran datos fiscales.
            </p>
          </>
        )}
      </div>
    </main>
  );
}

function TarjetaCobro({ t }: { t: Cobro }) {
  const c = COLORES[t.color];
  const pagado = t.columna === 'pagado';
  return (
    <article className={`bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] border-l-[6px] p-4 flex flex-col gap-2 ${t.cancelado ? 'opacity-60' : ''}`}
      style={{ borderLeftColor: c.punto }}>
      <Link to={`/panel/empresas/${t.id}`} className="flex flex-col gap-1 no-underline text-inherit hover:-translate-y-0.5 hover:shadow-lg transition">
        <div className="flex items-start justify-between gap-2">
          <p className="font-extrabold text-[19px] leading-snug">{t.empresa}</p>
          <span className="shrink-0 rounded-full px-3 py-0.5 text-sm font-bold" style={{ background: c.fondo, color: c.texto }}>
            {t.cancelado ? 'Cancelado' : t.texto}
          </span>
        </div>
        {t.evento && <p className="text-base text-[#6B7280] leading-snug">{t.evento}</p>}
        <p className="text-xl font-extrabold">{pesos(t.monto)}</p>
        <p className="text-sm text-[#6B7280]">
          {[t.folio, pagado ? `Pagado el ${fechaCorta(t.pagadoEl)}` : `${t.dias} ${t.dias === 1 ? 'día' : 'días'} esperando`,
            t.fechaEvento && `Evento: ${fechaCorta(t.fechaEvento)}`, t.responsable].filter(Boolean).join(' · ')}
        </p>
      </Link>
      <div className="flex flex-wrap gap-2">
        {t.cotizacionPdf && (
          <a href={t.cotizacionPdf} target="_blank" rel="noreferrer"
            className="flex items-center gap-1 text-base text-[#1A2E6C] font-semibold underline">
            <FileText size={18} /> Cotización
          </a>
        )}
      </div>
      {t.liga && (
        <a href={t.liga} target="_blank" rel="noreferrer"
          className="flex items-center justify-center gap-2 bg-[#E8401C] hover:bg-[#1A2E6C] transition-colors text-white rounded-full py-2 font-bold">
          Confirmar pago en Airtable <ExternalLink size={18} />
        </a>
      )}
    </article>
  );
}
