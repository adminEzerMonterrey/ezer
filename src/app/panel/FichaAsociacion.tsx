import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, FileText, Check, X } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { COLORES, fechaCorta, pedirPanel, SinSesion, type Tarjeta } from './api';

type Ficha = Tarjeta & {
  fase: string | null;
  contacto: string | null;
  correo: string | null;
  telefono: string | null;
  direccion: string | null;
  problemaContacto?: boolean;
  convenio: { revisado: boolean; enviado: boolean; firmado: boolean };
  perfil: { llenado: string | null; datos: { nombre: string; valor: string }[] };
  notas: string | null;
  documentos: { nombre: string; url: string }[];
  linea: { n: number; nombre: string; etapa: number; estado: 'hecho' | 'actual' | 'pendiente'; fecha: string | null }[];
  eventos: { id: string; evento: string; empresa: string; estado: string; paso?: number; nombrePaso?: string; fechaEvento: string | null }[];
};

const ETAPAS = ['Llega la asociación', 'Convenio', 'Activa', 'Su evento'];
const caja = 'bg-white rounded-3xl border border-[#E5E7EB] shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-6';

export function FichaAsociacion() {
  const { id = '' } = useParams();
  const [f, setF] = useState<Ficha | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setF(null);
    setError('');
    pedirPanel<Ficha>({ vista: 'fichaAsociacion', id })
      .then(setF)
      .catch(async (e) => {
        if (e instanceof SinSesion) await supabase.auth.signOut();
        else setError(e.message);
      });
  }, [id]);

  const c = COLORES[f?.color ?? 'verde'];

  return (
    <main className="min-h-screen text-[#16244F] text-[18px] leading-relaxed">
      <div className="max-w-[1100px] mx-auto px-4 lg:px-8 py-6 lg:py-8 flex flex-col gap-5">
        <Link to="/panel/asociaciones" className="flex items-center gap-2 text-[#1A2E6C] font-semibold w-fit">
          <ArrowLeft size={22} /> Volver al tablero
        </Link>

        {error && <p role="alert" className="bg-[#FDE3DD] text-[#9E2A10] rounded-2xl px-4 py-3">{error}</p>}
        {!f && !error && <p className="text-[#6B7280]">Cargando…</p>}

        {f && (
          <>
            <header className={`${caja} flex flex-col gap-2`}>
              <p className="text-sm font-bold tracking-widest uppercase text-[#E8401C]">Asociación</p>
              <h1 className="text-3xl font-extrabold text-[#1A2E6C]">{f.empresa}</h1>
              {f.evento && <p className="text-[#6B7280]">{f.evento}</p>}
              {f.estado === 'activo' ? (
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <span className="text-xl font-bold">Paso {f.paso}/8 · {f.nombrePaso}</span>
                  <span className="rounded-full px-3 py-0.5 text-base font-bold" style={{ background: c.fondo, color: c.texto }}>
                    {f.texto} · {f.dias} {f.dias === 1 ? 'día hábil' : 'días hábiles'}
                  </span>
                </div>
              ) : (
                <p className="mt-2 text-xl font-bold text-[#6B7280]">
                  {f.estado === 'directorio' ? 'Del directorio, todavía sin invitar' : 'Sin respuesta (no contestó la invitación)'}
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
              <div className="flex flex-col gap-5">
                <section className={caja}>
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

                <section className={caja}>
                  <h2 className="text-2xl font-extrabold mb-3">Sus eventos</h2>
                  {f.eventos.length === 0 && <p className="text-[#6B7280]">Todavía no tiene eventos con empresas.</p>}
                  <ul className="flex flex-col gap-3">
                    {f.eventos.map((e) => (
                      <li key={e.id}>
                        <Link to={`/panel/empresas/${e.id}`} className="text-[#1A2E6C] font-semibold underline">{e.empresa}</Link>
                        <p className="text-base">{e.evento}</p>
                        <p className="text-base text-[#6B7280]">
                          {e.estado === 'activo' ? `Paso ${e.paso}/20 · ${e.nombrePaso}`
                            : e.estado === 'se bajó' ? 'Se bajó de este evento'
                            : e.estado === 'cancelado' ? 'Evento cancelado' : 'Inactivo'}
                          {e.fechaEvento ? ` · ${fechaCorta(e.fechaEvento)}` : ''}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>

                {f.perfil.datos.length > 0 && (
                  <section className={caja}>
                    <h2 className="text-2xl font-extrabold mb-1">Su perfil</h2>
                    <p className="text-base text-[#6B7280] mb-3">
                      {f.perfil.llenado ? `Lo llenó el ${fechaCorta(f.perfil.llenado)}.` : 'Todavía no llena su perfil; estos datos son de la reunión.'}
                    </p>
                    <dl className="grid gap-3 sm:grid-cols-2">
                      {f.perfil.datos.map((d) => (
                        <div key={d.nombre}>
                          <dt className="text-sm text-[#6B7280]">{d.nombre}</dt>
                          <dd className="font-semibold">{d.valor}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}
              </div>

              <aside className="flex flex-col gap-5">
                <section className={caja}>
                  <h2 className="text-2xl font-extrabold mb-3">Contacto</h2>
                  {f.problemaContacto && (
                    <p className="bg-[#FDE3DD] text-[#9E2A10] rounded-lg px-3 py-2 mb-3 font-semibold">Su correo rebotó o falta el contacto.</p>
                  )}
                  <dl className="flex flex-col gap-2">
                    {([['Persona', f.contacto], ['Correo', f.correo], ['Teléfono', f.telefono], ['Dirección', f.direccion]] as const)
                      .filter(([, v]) => v).map(([k, v]) => (
                        <div key={k}>
                          <dt className="text-sm text-[#6B7280]">{k}</dt>
                          <dd className="font-semibold break-words">{v}</dd>
                        </div>
                      ))}
                  </dl>
                </section>

                <section className={caja}>
                  <h2 className="text-2xl font-extrabold mb-3">Convenio</h2>
                  <ul className="flex flex-col gap-2">
                    {([['Revisado por el equipo', f.convenio.revisado], ['Enviado a la asociación', f.convenio.enviado], ['Firmado', f.convenio.firmado]] as const)
                      .map(([k, ok]) => (
                        <li key={k} className="flex items-center gap-2">
                          {ok ? <Check size={22} className="text-[#2E9B5F]" /> : <X size={22} className="text-[#8A93AE]" />}
                          <span className={ok ? 'font-semibold' : 'text-[#6B7280]'}>{k}</span>
                        </li>
                      ))}
                  </ul>
                </section>

                {f.documentos.length > 0 && (
                  <section className={caja}>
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

                {f.notas && (
                  <section className={caja}>
                    <h2 className="text-2xl font-extrabold mb-3">Notas</h2>
                    <p className="whitespace-pre-line">{f.notas}</p>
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
