import React, { useState } from 'react';
import { auth, googleProvider, signInWithPopup } from '../firebase';
import { Scale, Loader2, Globe } from 'lucide-react';
import { Language } from '../types';

interface LoginProps {
  language: Language;
  toggleLanguage: () => void;
}

const Login: React.FC<LoginProps> = ({ language, toggleLanguage }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const t = {
    title: language === 'en' ? 'Habeas Copilot' : 'Habeas Copilot',
    subtitle: language === 'en' ? 'U.S. Criminal & Habeas Assistant' : 'Asistente penal y de hábeas corpus de EE. UU.',
    welcome: language === 'en' ? 'Welcome Back' : 'Bienvenido de nuevo',
    desc: language === 'en'
      ? 'Sign in to use your legal tools and saved drafts. Bring your own AI key from Settings.'
      : 'Inicie sesión para usar sus herramientas legales y borradores guardados. Use su propia clave de IA en Ajustes.',
    googleBtn: language === 'en' ? 'Sign in with Google' : 'Iniciar sesión con Google',
    disclaimer: language === 'en'
      ? 'By signing in, you agree to our terms and conditions.'
      : 'Al iniciar sesión, acepta nuestros términos y condiciones.',
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error("Login Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-darkbg items-center justify-center p-6 relative overflow-hidden">
      {/* Background Accents */}
      <div className="absolute top-[-10%] right-[-10%] w-64 h-64 bg-blue-600/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl"></div>

      <div className="absolute top-4 right-4">
        <button
            onClick={toggleLanguage}
            className="flex items-center space-x-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border border-slate-600"
        >
            <Globe size={14} />
            <span>{language === 'en' ? 'Español' : 'English'}</span>
        </button>
      </div>

      <div className="w-full max-w-sm space-y-8 z-10 text-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="bg-blue-600 p-4 rounded-2xl shadow-xl shadow-blue-900/20">
            <Scale size={48} className="text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">{t.title}</h1>
            <p className="text-blue-400 font-medium">{t.subtitle}</p>
          </div>
        </div>

        <div className="bg-cardbg p-8 rounded-3xl border border-slate-700 shadow-2xl space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-white">{t.welcome}</h2>
            <p className="text-slate-400 text-sm leading-relaxed">{t.desc}</p>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 p-3 rounded-xl text-red-400 text-xs text-left">
              {error}
            </div>
          )}

          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full bg-white text-slate-900 py-3.5 rounded-xl font-bold flex items-center justify-center space-x-3 hover:bg-slate-100 transition-all active:scale-[0.98] disabled:opacity-70"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
            )}
            <span>{t.googleBtn}</span>
          </button>

          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
            {t.disclaimer}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
