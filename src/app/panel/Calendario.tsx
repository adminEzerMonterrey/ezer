import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { pedirPanel, SinSesion, useAutoActualizar } from './api';
import { Encabezado } from './Encabezado';
import { BarraFiltros, Interruptor, Opciones } from './Filtros';

type Item = {
  eventoId: string;
  tipo: 'evento' | 'curso' | 'reunion';
  dia: string;
  hora: string | null;
  empresa: string;
  evento: string;
  responsable: string | null;
  cancelado: boolean;
  nombre?: string;
  confirmado?: boolean;
  lugar?: string | null;
  asociacion?: string | null;
  acompanante?: string | null;
};
type Respuesta = { actualizado: string; mes: string; items: Item[] };

// Cada tipo lleva color y palabra: nunca solo color.
const TIPOS: Record<Item['tipo'], { texto: string; plural: string; fondo: string; borde: string; letra: string }> = {
  evento: { texto: 'Evento', plural: 'Eventos', fondo: '#E3F4EA', borde: '#2E9B5F', letra: '#1F6B42' },
  curso: { texto: 'Curso', plural: 'Cursos', fondo: '#EEE8FB', borde: '#7B5CC4', letra: '#4B3390' },
  reunion: { texto: 'Reunión', plural: 'Reuniones', fondo: '#E4ECFB', borde: '#1A2E6C', letra: '#1A2E6C' },
};
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const hoyMty = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Monterrey' });
function moverMes(mes: string, delta: number) {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
const nombreMes = (mes: string) => {
  const t = new Date(mes + '-01T12:00:00').toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const nombreDia = (dia: string) =>
  new Date(dia + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });

// Semanas del mes (lunes a domingo); null = día fuera del mes.
function semanasDe(mes: string): (string | null)[][] {
  const [a, m] = mes.split('-').map(Number);
  const total = new Date(a, m, 0).getDate();
  const inicio = (new Date(a, m - 1, 1).getDay() + 6) % 7;
  const celdas: (string | null)[] = Array(inicio).fill(null);
  for (let d = 1; d <= total; d++) celdas.push(`${mes}-${String(d).padStart(2, '0')}`);
  while (celdas.length % 7) celdas.push(null);
  const semanas = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
}

export function Calendario() {
  const [params, setParams] = useSearchParams();
  const hoy = hoyMty();
  const mes = /^\d{4}-\d{2}$/.test(params.get('mes') || '') ? params.get('mes')! : hoy.slice(0, 7);
  const pruebas = params.get('pruebas') === '1';
  const cancelados = params.get('cancelados') === '1';
  const tipo = params.get('tipo') as Item['tipo'] | null;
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
      setDatos(await pedirPanel<Respuesta>({ vista: 'calendario', ...(fresco ? { fresco: '1' } : {}), mes,
        ...(pruebas ? { pruebas: '1' } : {}), ...(cancelados ? { cancelados: '1' } : {}) }));
    } catch (e) {
      if (e instanceof SinSesion) await supabase.auth.signOut();
      else setError(e instanceof Error ? e.message : 'No se pudo cargar el calendario.');
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => { cargar(); }, [mes, pruebas, cancelados]); // eslint-disable-line react-hooks/exhaustive-deps
  useAutoActualizar(() => cargar());

  const porDia = useMemo(() => {
    const m = new Map<string, Item[]>();
    (datos?.mes === mes ? datos.items : []).filter((i) => !tipo || i.tipo === tipo).forEach((i) => {
      m.set(i.dia, [...(m.get(i.dia) || []), i]);
    });
    return m;
  }, [datos, mes, tipo]);
  const diasConAlgo = [...porDia.keys()].sort();

  return (
    <main className="min-h-screen text-[#16244F] text-[18px] leading-relaxed">
      <Encabezado titulo="Calendario" cargando={cargando} onActualizar={() => cargar(true)} />

      <div className="max-w-[1500px] mx-auto px-4 lg:px-8 py-5 flex flex-col gap-4">
        {/* Mes */}
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => cambiar('mes', moverMes(mes, -1))} aria-label="Mes anterior"
            className="flex items-center border border-[#D1D5DB] rounded-full px-3 py-2 bg-white hover:border-[#1A2E6C] transition"><ChevronLeft size={22} /></button>
          <h2 className="text-2xl font-extrabold min-w-[230px] text-center">{nombreMes(mes)}</h2>
          <button onClick={() => cambiar('mes', moverMes(mes, 1))} aria-label="Mes siguiente"
            className="flex items-center border border-[#D1D5DB] rounded-full px-3 py-2 bg-white hover:border-[#1A2E6C] transition"><ChevronRight size={22} /></button>
          {mes !== hoy.slice(0, 7) && (
            <button onClick={() => cambiar('mes', null)} className="border-2 border-[#1A2E6C] text-[#1A2E6C] font-bold rounded-full px-4 py-2 bg-white">
              Ir a este mes
            </button>
          )}
        </div>

        {/* El botón de cada tipo también es la leyenda de colores */}
        <BarraFiltros
          activos={[tipo, cancelados, pruebas].filter(Boolean).length}
          onLimpiar={() => { const p = new URLSearchParams(); if (params.get('mes')) p.set('mes', params.get('mes')!); setParams(p, { replace: true }); }}
          extras={<>
            <Interruptor activo={cancelados} onCambio={(v) => cambiar('cancelados', v ? '1' : null)} texto="Cancelados" />
            <Interruptor activo={pruebas} onCambio={(v) => cambiar('pruebas', v ? '1' : null)} texto="Registros de prueba" />
          </>}>
          <Opciones etiqueta="Ver" valor={tipo} onCambio={(v) => cambiar('tipo', v)}
            opciones={[{ valor: null, texto: 'Todo' }, ...(Object.keys(TIPOS) as Item['tipo'][]).map((k) => ({ valor: k, texto: TIPOS[k].plural, color: TIPOS[k].borde }))]} />
        </BarraFiltros>

        {error && <p role="alert" className="bg-[#FDE3DD] text-[#9E2A10] rounded-2xl px-4 py-3">{error}</p>}
        {cargando && !datos && <p className="text-[#6B7280]">Cargando…</p>}

        {datos && (
          <>
            {/* Computadora: cuadrícula del mes */}
            <div className="hidden lg:block bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="grid grid-cols-7 bg-[#1A2E6C] text-white font-bold text-base">
                {DIAS.map((d) => <div key={d} className="px-3 py-2">{d}</div>)}
              </div>
              {semanasDe(mes).map((sem, i) => (
                <div key={i} className="grid grid-cols-7 border-t border-[#E5E7EB]">
                  {sem.map((dia, j) => (
                    <div key={j} className={`min-h-[130px] p-2 flex flex-col gap-1.5 ${j ? 'border-l border-[#E5E7EB]' : ''} ${dia ? '' : 'bg-[#F6F7FB]'}`}>
                      {dia && (
                        <>
                          <span className={`text-base font-bold w-8 h-8 flex items-center justify-center rounded-full ${dia === hoy ? 'bg-[#E8401C] text-white' : 'text-[#6B7280]'}`}>
                            {Number(dia.slice(8))}
                          </span>
                          {(porDia.get(dia) || []).map((it, k) => <Chip key={k} it={it} />)}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* Celular (y lista de detalle): día por día */}
            <div className="flex flex-col gap-5 lg:hidden">
              {diasConAlgo.length === 0 && <p className="text-[#6B7280]">No hay nada agendado este mes.</p>}
              {diasConAlgo.map((dia) => (
                <section key={dia}>
                  <h3 className={`text-xl font-extrabold mb-2 first-letter:uppercase ${dia === hoy ? 'text-[#E8401C]' : ''}`}>
                    {nombreDia(dia)}{dia === hoy ? ' · Hoy' : ''}
                  </h3>
                  <div className="flex flex-col gap-3">
                    {(porDia.get(dia) || []).map((it, k) => <Detalle key={k} it={it} />)}
                  </div>
                </section>
              ))}
            </div>

            <p className="text-sm text-[#6B7280]">
              Datos de Airtable; se actualizan solos cada minuto. Última vez: {new Date(datos.actualizado).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })} ·
              Los eventos “por confirmar” usan la fecha estimada.
            </p>
          </>
        )}
      </div>
    </main>
  );
}

function titulo(it: Item) {
  return it.tipo === 'reunion' ? it.nombre : it.tipo === 'curso' ? 'Curso de sensibilización' : it.evento || 'Evento';
}

// Renglón corto dentro de la cuadrícula.
function Chip({ it }: { it: Item }) {
  const t = TIPOS[it.tipo];
  const porConfirmar = it.tipo === 'evento' && !it.confirmado;
  return (
    <Link to={`/panel/empresas/${it.eventoId}`} title={`${titulo(it)} · ${it.empresa}`}
      className={`block rounded-md px-2 py-1 text-sm leading-snug no-underline border-l-4 hover:-translate-y-0.5 hover:shadow-lg transition ${it.cancelado ? 'line-through opacity-60' : ''}`}
      style={{ background: t.fondo, borderLeftColor: t.borde, color: t.letra, borderStyle: porConfirmar ? 'dashed' : 'solid' }}>
      <span className="font-bold">{it.hora ? `${it.hora.split(' a ')[0]} ` : ''}{t.texto}</span>
      <span className="block text-[#16244F] font-semibold truncate">{it.empresa}</span>
      {porConfirmar && <span className="block text-xs">Por confirmar</span>}
    </Link>
  );
}

// Tarjeta completa para la lista por día.
function Detalle({ it }: { it: Item }) {
  const t = TIPOS[it.tipo];
  const porConfirmar = it.tipo === 'evento' && !it.confirmado;
  return (
    <Link to={`/panel/empresas/${it.eventoId}`}
      className={`bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] border-l-[6px] p-4 flex flex-col gap-1 no-underline text-inherit hover:-translate-y-0.5 hover:shadow-lg transition ${it.cancelado ? 'opacity-60' : ''}`}
      style={{ borderLeftColor: t.borde }}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full px-3 py-0.5 text-sm font-bold" style={{ background: t.fondo, color: t.letra }}>{t.texto}</span>
        {porConfirmar && <span className="rounded-full px-3 py-0.5 text-sm font-bold bg-[#FFF4D6] text-[#7A5500]">Por confirmar</span>}
        {it.cancelado && <span className="rounded-full px-3 py-0.5 text-sm font-bold bg-[#FDE3DD] text-[#9E2A10]">Cancelado</span>}
        {it.hora && <span className="font-bold">{it.hora}</span>}
      </div>
      <p className="font-extrabold text-[19px] leading-snug">{it.empresa}</p>
      <p className="text-base text-[#6B7280]">{titulo(it)}{it.tipo !== 'evento' && it.evento ? ` · ${it.evento}` : ''}</p>
      {it.asociacion && <p className="text-base">Con: <b>{it.asociacion}</b></p>}
      {it.lugar && <p className="text-base">Lugar: {it.lugar}</p>}
      {(it.acompanante || it.responsable) && (
        <p className="text-sm text-[#6B7280]">
          {[it.acompanante && `Acompaña: ${it.acompanante}`, it.responsable && `Responsable: ${it.responsable}`].filter(Boolean).join(' · ')}
        </p>
      )}
    </Link>
  );
}
