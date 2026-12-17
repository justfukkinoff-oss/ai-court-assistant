import React, { useEffect, useState } from 'react';
import { View, CommonViewProps } from '../types';
import {
  FileText,
  BookOpen,
  Shield,
  Clock,
  Briefcase,
  ChevronRight,
  Globe,
  Scale,
  LogOut,
  Settings as SettingsIcon,
  AlertTriangle,
  Gavel,
} from 'lucide-react';
import { auth, signOut } from '../firebase';
import { PROVIDERS, getActiveProviderId, isProviderReady } from '../services/providers';

interface HomeProps extends CommonViewProps {}

const Home: React.FC<HomeProps> = ({ setView, language, toggleLanguage }) => {
  const [needsKey, setNeedsKey] = useState(false);

  useEffect(() => {
    const id = getActiveProviderId();
    setNeedsKey(!isProviderReady(id));
  }, []);

  const t = {
    title: language === 'en' ? 'Habeas Copilot' : 'Habeas Copilot',
    subtitle:
      language === 'en'
        ? 'U.S. criminal law and § 2254 habeas assistant'
        : 'Asistente de derecho penal de EE. UU. y hábeas corpus § 2254',
    cardTitle: language === 'en' ? 'Charged, convicted or filing from prison?' : '¿Acusado, condenado o preso?',
    cardDesc:
      language === 'en'
        ? 'Ask about charges, appeals, exhaustion and the § 2254 one-year deadline.'
        : 'Pregunte por cargos, apelaciones, agotamiento de recursos y el plazo de un año del § 2254.',
    askBtn: language === 'en' ? 'Ask AI Now' : 'Preguntar a la IA',
    legalTools: language === 'en' ? 'Legal Tools' : 'Herramientas legales',
    quickFind: language === 'en' ? 'Quick Find' : 'Búsqueda rápida',
    offenceChecker: language === 'en' ? 'Charge Finder' : 'Buscador de cargos',
    offenceDesc:
      language === 'en' ? 'Felony, misdemeanor and the statute' : 'Delito grave, delito menor y el estatuto',
    petition: language === 'en' ? '§ 2254 Petition' : 'Petición § 2254',
    demandLetter: language === 'en' ? 'Demand Letter' : 'Carta de reclamo',
    summary: language === 'en' ? 'Case Summary' : 'Resumen del caso',
    timeline: language === 'en' ? 'Federal Timeline' : 'Cronología federal',
    rights: language === 'en' ? 'Know Your Rights' : 'Conozca sus derechos',
    dictionary: language === 'en' ? 'Legal Dictionary' : 'Diccionario legal',
    caseSim: language === 'en' ? 'Due Process Sim' : 'Simulación procesal',
    settings: language === 'en' ? 'AI Provider Settings' : 'Ajustes del proveedor de IA',
    logout: language === 'en' ? 'Logout' : 'Salir',
    keyBanner:
      language === 'en'
        ? `No API key set for ${PROVIDERS[getActiveProviderId()].name}. Add your own key to use the AI.`
        : `No hay clave API para ${PROVIDERS[getActiveProviderId()].name}. Añada su clave para usar la IA.`,
    keyBannerBtn: language === 'en' ? 'Open Settings' : 'Abrir ajustes',
  };

  const actions = [
    { label: t.petition, view: View.PETITION_GENERATOR, icon: Gavel, color: 'bg-red-500/20 text-red-400' },
    { label: t.demandLetter, view: View.DEMAND_LETTER, icon: FileText, color: 'bg-orange-500/20 text-orange-400' },
    { label: t.summary, view: View.CASE_SUMMARY, icon: Briefcase, color: 'bg-purple-500/20 text-purple-400' },
    { label: t.timeline, view: View.TIMELINE, icon: Clock, color: 'bg-blue-500/20 text-blue-400' },
    { label: t.rights, view: View.RIGHTS, icon: Shield, color: 'bg-green-500/20 text-green-400' },
    { label: t.dictionary, view: View.DICTIONARY, icon: BookOpen, color: 'bg-teal-500/20 text-teal-400' },
    { label: t.caseSim, view: View.CASE_SIM, icon: Scale, color: 'bg-indigo-500/20 text-indigo-400', isNew: true },
    { label: t.settings, view: View.SETTINGS, icon: SettingsIcon, color: 'bg-slate-500/20 text-slate-300' },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6">
      <header className="flex justify-between items-start mb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t.title}</h1>
          <p className="text-slate-400 text-sm">{t.subtitle}</p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={toggleLanguage}
            className="flex items-center space-x-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border border-slate-600"
          >
            <Globe size={14} />
            <span>{language === 'en' ? 'Español' : 'English'}</span>
          </button>
          <button
            onClick={() => setView && setView(View.SETTINGS)}
            className="flex items-center bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg transition-colors border border-slate-600"
            title={t.settings}
          >
            <SettingsIcon size={14} />
          </button>
          <button
            onClick={() => signOut(auth)}
            className="flex items-center bg-red-500/10 hover:bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg transition-colors border border-red-500/30"
            title={t.logout}
          >
            <LogOut size={14} />
          </button>
        </div>
      </header>

      {needsKey && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-3 space-y-2">
          <div className="flex items-start space-x-2">
            <AlertTriangle size={16} className="text-yellow-500 mt-0.5 shrink-0" />
            <p className="text-xs text-yellow-200">{t.keyBanner}</p>
          </div>
          <button
            onClick={() => setView && setView(View.SETTINGS)}
            className="text-xs font-bold text-yellow-300 underline"
          >
            {t.keyBannerBtn}
          </button>
        </div>
      )}

      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-xl p-5 shadow-lg mb-6 text-white relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-lg font-bold mb-2">{t.cardTitle}</h2>
          <p className="text-blue-100 text-sm mb-4">{t.cardDesc}</p>
          <button
            onClick={() => setView && setView(View.CHAT)}
            className="bg-white text-blue-700 px-4 py-2 rounded-lg text-sm font-bold shadow-sm hover:bg-blue-50 transition-colors"
          >
            {t.askBtn}
          </button>
        </div>
        <div className="absolute -right-4 -bottom-4 opacity-20">
          <Shield size={120} />
        </div>
      </div>

      <div>
        <h3 className="text-slate-200 font-semibold mb-3">{t.legalTools}</h3>
        <div className="grid grid-cols-2 gap-3">
          {actions.map((action) => (
            <button
              key={action.view}
              onClick={() => setView && setView(action.view)}
              className="bg-cardbg p-4 rounded-xl shadow-sm border border-slate-700/50 flex flex-col items-start hover:bg-slate-800 transition-colors relative overflow-hidden"
            >
              {action.isNew && (
                <div className="absolute top-0 right-0 bg-blue-500 text-white text-[8px] font-bold px-2 py-0.5 rounded-bl-lg uppercase tracking-tighter">
                  New
                </div>
              )}
              <div className={`p-2 rounded-lg mb-3 ${action.color}`}>
                <action.icon size={20} />
              </div>
              <span className="text-slate-200 font-medium text-sm text-left">{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-cardbg rounded-xl p-4 border border-slate-700/50">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-slate-200 font-semibold">{t.quickFind}</h3>
        </div>
        <button
          onClick={() => setView && setView(View.LAW_FINDER)}
          className="w-full flex items-center justify-between bg-darkbg p-3 rounded-lg border border-slate-700 hover:border-blue-500/50 transition-colors"
        >
          <div className="flex items-center space-x-3">
            <div className="bg-pink-500/20 text-pink-400 p-2 rounded-lg">
              <Shield size={18} />
            </div>
            <div className="text-left">
              <div className="text-slate-200 text-sm font-medium">{t.offenceChecker}</div>
              <div className="text-slate-500 text-xs">{t.offenceDesc}</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-slate-500" />
        </button>
      </div>
    </div>
  );
};

export default Home;
