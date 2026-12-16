import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { pedirPanel, SinSesion } from './api';
import { Encabezado } from './Encabezado';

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
const TIPOS: Record<Item['tipo'], { texto: string; fondo: string; borde: string; letra: string }> = {
  evento: { texto: 'Evento', fondo: '#E3F4EA', borde: '#2E9B5F', letra: '#1F6B42' },
  curso: { texto: 'Curso', fondo: '#EEE8FB', borde: '#7B5CC4', letra: '#4B3390' },
  reunion: { texto: 'Reunión', fondo: '#E4ECFB', borde: '#1A2E6C', letra: '#1A2E6C' },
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

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      setDatos(await pedirPanel<Respuesta>({ vista: 'calendario', mes,
        ...(pruebas ? { pruebas: '1' } : {}), ...(cancelados ? { cancelados: '1' } : {}) }));
    } catch (e) {
      if (e instanceof SinSesion) await supabase.auth.signOut();
      else setError(e instanceof Error ? e.message : 'No se pudo cargar el calendario.');
    } finally {
      setCargando(false);
    }
  };
  useEffect(() => { cargar(); }, [mes, pruebas, cancelados]); // eslint-disable-line react-hooks/exhaustive-deps

  const porDia = useMemo(() => {
    const m = new Map<string, Item[]>();
    (datos?.mes === mes ? datos.items : []).filter((i) => !tipo || i.tipo === tipo).forEach((i) => {
      m.set(i.dia, [...(m.get(i.dia) || []), i]);
    });
    return m;
  }, [datos, mes, tipo]);
  const diasConAlgo = [...porDia.keys()].sort();

  return (
    <main className="min-h-screen bg-[#F6F7FB] text-[#16244F] text-[18px] leading-relaxed">
      <Encabezado titulo="Calendario" cargando={cargando} onActualizar={cargar} />

      <div className="max-w-[1500px] mx-auto px-4 py-5 flex flex-col gap-4">
        {/* Mes */}
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => cambiar('mes', moverMes(mes, -1))} aria-label="Mes anterior"
            className="flex items-center border border-[#BFC6D9] rounded-lg px-3 py-2 bg-white"><ChevronLeft size={22} /></button>
          <h2 className="text-2xl font-extrabold min-w-[230px] text-center">{nombreMes(mes)}</h2>
          <button onClick={() => cambiar('mes', moverMes(mes, 1))} aria-label="Mes siguiente"
            className="flex items-center border border-[#BFC6D9] rounded-lg px-3 py-2 bg-white"><ChevronRight size={22} /></button>
          {mes !== hoy.slice(0, 7) && (
            <button onClick={() => cambiar('mes', null)} className="border-2 border-[#1A2E6C] text-[#1A2E6C] font-bold rounded-lg px-4 py-2 bg-white">
              Ir a este mes
            </button>
          )}
        </div>

        {/* Filtros: el botón de cada tipo también es la leyenda */}
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => cambiar('tipo', null)} aria-pressed={!tipo}
            className={`rounded-full px-5 py-2 font-bold border-2 border-[#1A2E6C] ${!tipo ? 'bg-[#1A2E6C] text-white' : 'bg-white text-[#1A2E6C]'}`}>
            Todo
          </button>
          {(Object.keys(TIPOS) as Item['tipo'][]).map((k) => (
            <button key={k} onClick={() => cambiar('tipo', tipo === k ? null : k)} aria-pressed={tipo === k}
              className="rounded-full px-5 py-2 font-bold border-2"
              style={tipo === k ? { background: TIPOS[k].borde, borderColor: TIPOS[k].borde, color: '#fff' }
                : { background: TIPOS[k].fondo, borderColor: TIPOS[k].borde, color: TIPOS[k].letra }}>
              {TIPOS[k].texto}s
            </button>
          ))}
          <label className="flex items-center gap-2 text-[#5B6584] text-base">
            <input type="checkbox" checked={cancelados} onChange={(e) => cambiar('cancelados', e.target.checked ? '1' : null)} className="w-5 h-5" />
            Ver cancelados
          </label>
          <label className="flex items-center gap-2 text-[#5B6584] text-base">
            <input type="checkbox" checked={pruebas} onChange={(e) => cambiar('pruebas', e.target.checked ? '1' : null)} className="w-5 h-5" />
            Ver registros de prueba
          </label>
        </div>

        {error && <p role="alert" className="bg-[#FDE3DD] text-[#9E2A10] rounded-lg px-4 py-3">{error}</p>}
        {cargando && !datos && <p className="text-[#5B6584]">Cargando…</p>}

        {datos && (
          <>
            {/* Computadora: cuadrícula del mes */}
            <div className="hidden lg:block bg-white rounded-xl border border-[#DCE1EE] overflow-hidden">
              <div className="grid grid-cols-7 bg-[#1A2E6C] text-white font-bold text-base">
                {DIAS.map((d) => <div key={d} className="px-3 py-2">{d}</div>)}
              </div>
              {semanasDe(mes).map((sem, i) => (
                <div key={i} className="grid grid-cols-7 border-t border-[#DCE1EE]">
                  {sem.map((dia, j) => (
                    <div key={j} className={`min-h-[130px] p-2 flex flex-col gap-1.5 ${j ? 'border-l border-[#DCE1EE]' : ''} ${dia ? '' : 'bg-[#F6F7FB]'}`}>
                      {dia && (
                        <>
                          <span className={`text-base font-bold w-8 h-8 flex items-center justify-center rounded-full ${dia === hoy ? 'bg-[#E8401C] text-white' : 'text-[#5B6584]'}`}>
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
              {diasConAlgo.length === 0 && <p className="text-[#5B6584]">No hay nada agendado este mes.</p>}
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

            <p className="text-sm text-[#5B6584]">
              Datos de Airtable, actualizados {new Date(datos.actualizado).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}.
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
      className={`block rounded-md px-2 py-1 text-sm leading-snug no-underline border-l-4 hover:opacity-80 ${it.cancelado ? 'line-through opacity-60' : ''}`}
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
      className={`bg-white rounded-xl border border-[#DCE1EE] border-l-[6px] p-4 flex flex-col gap-1 no-underline text-inherit hover:opacity-80 ${it.cancelado ? 'opacity-60' : ''}`}
      style={{ borderLeftColor: t.borde }}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full px-3 py-0.5 text-sm font-bold" style={{ background: t.fondo, color: t.letra }}>{t.texto}</span>
        {porConfirmar && <span className="rounded-full px-3 py-0.5 text-sm font-bold bg-[#FFF4D6] text-[#7A5500]">Por confirmar</span>}
        {it.cancelado && <span className="rounded-full px-3 py-0.5 text-sm font-bold bg-[#FDE3DD] text-[#9E2A10]">Cancelado</span>}
        {it.hora && <span className="font-bold">{it.hora}</span>}
      </div>
      <p className="font-extrabold text-[19px] leading-snug">{it.empresa}</p>
      <p className="text-base text-[#5B6584]">{titulo(it)}{it.tipo !== 'evento' && it.evento ? ` · ${it.evento}` : ''}</p>
      {it.asociacion && <p className="text-base">Con: <b>{it.asociacion}</b></p>}
      {it.lugar && <p className="text-base">Lugar: {it.lugar}</p>}
      {(it.acompanante || it.responsable) && (
        <p className="text-sm text-[#5B6584]">
          {[it.acompanante && `Acompaña: ${it.acompanante}`, it.responsable && `Responsable: ${it.responsable}`].filter(Boolean).join(' · ')}
        </p>
      )}
    </Link>
  );
}
