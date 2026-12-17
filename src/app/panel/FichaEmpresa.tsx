import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, FileText, Check } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { COLORES, fechaCorta, pedirPanel, SinSesion, type Tarjeta } from './api';

type Ficha = Tarjeta & {
  folio: string | null;
  asociacion: string | null;
  monto: number | null;
  pagoConfirmado: string | null;
  horario: string | null;
  lugar: string | null;
  acompanante: string | null;
  contacto: string | null;
  telefono: string | null;
  motivoCancelacion: string | null;
  impacto: { voluntarios: number | null; horas: number | null; calificacion: number | null };
  documentos: { nombre: string; url: string }[];
  linea: { n: number; nombre: string; etapa: number; estado: 'hecho' | 'actual' | 'pendiente'; fecha: string | null }[];
  otros: { id: string; evento: string; estado: string; paso?: number; nombrePaso?: string }[];
};

const ETAPAS = ['Captación', 'Cotización y pago', 'Asociación y logística', 'El evento', 'Cierre'];
const pesos = (n: number) => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });

export function FichaEmpresa() {
  const { id = '' } = useParams();
  const [f, setF] = useState<Ficha | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setF(null);
    setError('');
    pedirPanel<Ficha>({ vista: 'ficha', id })
      .then(setF)
      .catch(async (e) => {
        if (e instanceof SinSesion) await supabase.auth.signOut();
        else setError(e.message);
      });
  }, [id]);

  const c = COLORES[f?.color ?? 'verde'];
  const datos: [string, string | null][] = f ? [
    ['Folio', f.folio],
    ['Asociación', f.asociacion],
    ['Monto', f.monto != null ? pesos(f.monto) : null],
    ['Pago confirmado', f.pagoConfirmado ? fechaCorta(f.pagoConfirmado) : 'Todavía no'],
    ['Fecha del evento', f.fechaEvento ? fechaCorta(f.fechaEvento) : null],
    ['Horario', f.horario],
    ['Lugar', f.lugar],
    ['Acompaña', f.acompanante],
    ['Responsable', f.responsable],
    ['Contacto de la empresa', [f.contacto, f.telefono].filter(Boolean).join(' · ') || null],
  ] : [];

  return (
    <main className="min-h-screen text-[#16244F] text-[18px] leading-relaxed">
      <div className="max-w-[1100px] mx-auto px-4 lg:px-8 py-6 lg:py-8 flex flex-col gap-5">
        <Link to="/panel/empresas" className="flex items-center gap-2 text-[#1A2E6C] font-semibold w-fit">
          <ArrowLeft size={22} /> Volver al tablero
        </Link>

        {error && <p role="alert" className="bg-[#FDE3DD] text-[#9E2A10] rounded-2xl px-4 py-3">{error}</p>}
        {!f && !error && <p className="text-[#6B7280]">Cargando…</p>}

        {f && (
          <>
            {/* Encabezado */}
            <header className="bg-white rounded-3xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-6 flex flex-col gap-2">
              <p className="text-sm font-bold tracking-widest uppercase text-[#E8401C]">Empresa</p>
              <h1 className="text-3xl font-extrabold text-[#1A2E6C]">{f.empresa}</h1>
              {f.evento && <p className="text-[#6B7280]">{f.evento}</p>}
              {f.estado === 'activo' ? (
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <span className="text-xl font-bold">Paso {f.paso}/20 · {f.nombrePaso}</span>
                  <span className="rounded-full px-3 py-0.5 text-base font-bold" style={{ background: c.fondo, color: c.texto }}>
                    {f.texto} · {f.dias} {f.dias === 1 ? 'día hábil' : 'días hábiles'}
                  </span>
                </div>
              ) : (
                <p className="mt-2 text-xl font-bold text-[#9E2A10]">
                  {f.estado === 'cancelado' ? 'Evento cancelado' : 'Empresa inactiva'}
                  {f.motivoCancelacion ? `: ${f.motivoCancelacion}` : ''}
                </p>
              )}
              {f.estado === 'activo' && (
                <div className="mt-3 bg-[#F6F7FB] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <p><span className="font-bold">Lo que falta:</span> {f.siguiente}</p>
                  {f.liga && (
                    <a href={f.liga} target="_blank" rel="noreferrer"
                      className="flex items-center gap-2 bg-[#E8401C] hover:bg-[#1A2E6C] transition-colors text-white rounded-full px-5 py-2 font-bold">
                      Hacerlo en Airtable <ExternalLink size={18} />
                    </a>
                  )}
                </div>
              )}
            </header>

            <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
              {/* Línea de tiempo */}
              <section className="bg-white rounded-3xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-6">
                <h2 className="text-2xl font-extrabold mb-4">Su camino</h2>
                <ol className="flex flex-col">
                  {f.linea.map((p, i) => (
                    <li key={p.n}>
                      {(i === 0 || f.linea[i - 1].etapa !== p.etapa) && (
                        <p className="text-sm font-bold tracking-widest uppercase text-[#6B7280] mt-3 mb-1">{ETAPAS[p.etapa]}</p>
                      )}
                      <div className={`flex items-center gap-3 rounded-xl px-3 py-2 ${p.estado === 'actual' ? 'bg-[#FFF1EC] border-2 border-[#E8401C]' : ''}`}>
                        <span className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center font-bold text-base
                          ${p.estado === 'hecho' ? 'bg-[#2E9B5F] text-white' : p.estado === 'actual' ? 'bg-[#E8401C] text-white' : 'bg-[#ECEFF5] text-[#8A93AE]'}`}>
                          {p.estado === 'hecho' ? <Check size={20} /> : p.n}
                        </span>
                        <span className={`flex-1 ${p.estado === 'pendiente' ? 'text-[#8A93AE]' : 'font-semibold'}`}>
                          {p.nombre}
                          {p.estado === 'actual' && <span className="ml-2 text-[#E8401C] font-bold">← está aquí</span>}
                        </span>
                        {p.fecha && p.estado !== 'pendiente' && <span className="text-sm text-[#6B7280]">{fechaCorta(p.fecha)}</span>}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              <aside className="flex flex-col gap-5">
                <section className="bg-white rounded-3xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-6">
                  <h2 className="text-2xl font-extrabold mb-3">Datos</h2>
                  <dl className="flex flex-col gap-2">
                    {datos.filter(([, v]) => v).map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-sm text-[#6B7280]">{k}</dt>
                        <dd className="font-semibold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </section>

                {f.documentos.length > 0 && (
                  <section className="bg-white rounded-3xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-6">
                    <h2 className="text-2xl font-extrabold mb-3">Documentos</h2>
                    <ul className="flex flex-col gap-2">
                      {f.documentos.map((d) => (
                        <li key={d.nombre}>
                          <a href={d.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-[#1A2E6C] font-semibold underline">
                            <FileText size={20} /> {d.nombre}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {(f.impacto.voluntarios != null || f.impacto.calificacion != null) && (
                  <section className="bg-white rounded-3xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-6">
                    <h2 className="text-2xl font-extrabold mb-3">Resultado</h2>
                    {f.impacto.voluntarios != null && <p>{f.impacto.voluntarios} voluntarios</p>}
                    {f.impacto.horas != null && <p>{f.impacto.horas} horas de voluntariado</p>}
                    {f.impacto.calificacion != null && <p>Calificación: {Number(f.impacto.calificacion).toFixed(1)} de 5</p>}
                  </section>
                )}

                {f.otros.length > 0 && (
                  <section className="bg-white rounded-3xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-6">
                    <h2 className="text-2xl font-extrabold mb-3">Otros eventos de esta empresa</h2>
                    <ul className="flex flex-col gap-3">
                      {f.otros.map((o) => (
                        <li key={o.id}>
                          <Link to={`/panel/empresas/${o.id}`} className="text-[#1A2E6C] font-semibold underline">{o.evento || 'Evento'}</Link>
                          <p className="text-base text-[#6B7280]">
                            {o.estado === 'activo' ? `Paso ${o.paso}/20 · ${o.nombrePaso}` : o.estado === 'cancelado' ? 'Cancelado' : 'Inactivo'}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </aside>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
