import { useEffect, useState, type ReactNode, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { supabase } from '../../supabaseClient';
import { MenuLateral } from './MenuLateral';

// Pide iniciar sesión (misma cuenta que /admin) antes de mostrar el panel.
export function PanelGuard({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<'cargando' | 'fuera' | 'dentro'>('cargando');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ver, setVer] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setEstado(data.session ? 'dentro' : 'fuera'));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setEstado(s ? 'dentro' : 'fuera'));
    return () => data.subscription.unsubscribe();
  }, []);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setEnviando(false);
    if (error) setError('El correo o la contraseña no son correctos.');
  };

  // Manda la recuperación al correo escrito; el enlace abre /admin, que lleva a /panel/configuracion para poner la nueva.
  const recuperar = async () => {
    setError('');
    setAviso('');
    const correo = email.trim();
    if (!correo) {
      setError('Escribe tu correo arriba y vuelve a dar clic en "¿Olvidaste tu contraseña?".');
      return;
    }
    setEnviando(true);
    const { error } = await supabase.auth.resetPasswordForEmail(correo, { redirectTo: window.location.origin + '/admin' });
    setEnviando(false);
    if (error) setError('No se pudo mandar el correo. Intenta en unos minutos.');
    else setAviso(`Si ${correo} tiene cuenta, le llegará un correo con los pasos. Revisa también spam.`);
  };

  if (estado === 'cargando') return <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #EEF2FF 0%, #F8FAFC 50%, #FFF7ED 100%)', fontFamily: "'Plus Jakarta Sans', sans-serif" }} />;
  if (estado === 'dentro') return (
    <div className="lg:flex min-h-screen" style={{ background: 'linear-gradient(135deg, #EEF2FF 0%, #F8FAFC 50%, #FFF7ED 100%)', fontFamily: "'Plus Jakarta Sans', sans-serif", backgroundAttachment: 'fixed' }}>
      <MenuLateral />
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );

  return (
    <main className="min-h-screen flex items-center justify-center p-4 text-[18px]" style={{ background: 'linear-gradient(135deg, #EEF2FF 0%, #F8FAFC 50%, #FFF7ED 100%)', fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      <form onSubmit={entrar} className="w-full max-w-[440px] bg-white rounded-3xl border border-[#E5E7EB] shadow-xl p-8 flex flex-col gap-5">
        <div>
          <img src="/logo-ezer-sin-fondo.png" alt="EZER" className="h-14 w-auto mb-4" />
          <p className="text-sm font-bold tracking-widest uppercase text-[#E8401C]">EZER · Voluntariado</p>
          <h1 className="text-3xl font-extrabold text-[#1A2E6C] mt-1">Panel de Voluntariado</h1>
          <p className="text-[#5B6584] mt-2">Entra con tu correo y contraseña de EZER.</p>
        </div>
        <label className="flex flex-col gap-1 font-semibold text-[#16244F]">
          Correo
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="border border-[#E5E7EB] rounded-xl px-4 py-3 focus:outline-none focus:border-[#1A2E6C] focus:ring-2 focus:ring-[#EEF2FF] font-normal" />
        </label>
        <label className="flex flex-col gap-1 font-semibold text-[#16244F]">
          Contraseña
          <span className="relative">
            <input type={ver ? 'text' : 'password'} required autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#E5E7EB] rounded-xl px-4 py-3 focus:outline-none focus:border-[#1A2E6C] focus:ring-2 focus:ring-[#EEF2FF] pr-12 font-normal" />
            <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar contraseña' : 'Ver contraseña'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5B6584]">
              {ver ? <EyeOff size={22} /> : <Eye size={22} />}
            </button>
          </span>
        </label>
        {error && <p role="alert" className="text-[#9E2A10] bg-[#FDE3DD] rounded-lg px-4 py-3">{error}</p>}
        <button disabled={enviando} className="bg-[#1A2E6C] hover:bg-[#E8401C] transition-colors text-white rounded-full py-3 font-bold disabled:opacity-60">
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
        {aviso && <p role="status" className="text-[#1F6B42] bg-[#E3F4EA] rounded-lg px-4 py-3 text-base">{aviso}</p>}
        <button type="button" onClick={recuperar} disabled={enviando}
          className="text-base text-[#1A2E6C] underline font-semibold w-fit">
          ¿Olvidaste tu contraseña?
        </button>
      </form>
    </main>
  );
}
