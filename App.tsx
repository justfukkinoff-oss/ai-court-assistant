import React, { useState, useEffect } from 'react';
import { View, Language, CommonViewProps } from './types';
import BottomNav from './components/BottomNav';
import Home from './views/Home';
import Chat from './views/Chat';
import LawFinder from './views/LawFinder';
import DocumentAnalyzer from './views/DocumentAnalyzer';
import PetitionGenerator from './views/PetitionGenerator';
import DemandLetter from './views/DemandLetter';
import Timeline from './views/Timeline';
import CaseSim from './views/CaseSim';
import Login from './views/Login';
import Settings from './views/Settings';
import { generateLegalResponse } from './services/ai';
import { auth, onAuthStateChanged, User } from './firebase';
import { ArrowLeft, Globe, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

// --- StaticInfoView Wrapper for Rights/Dictionary ---

interface StaticInfoProps extends CommonViewProps {
  titleEn: string;
  titleEs: string;
  promptEn: string;
  promptEs: string;
}

const StaticInfoView: React.FC<StaticInfoProps> = ({
  titleEn,
  titleEs,
  promptEn,
  promptEs,
  onBack,
  language,
  toggleLanguage,
}) => {
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    setLoading(true);
    const prompt = language === 'en' ? promptEn : promptEs;
    generateLegalResponse(prompt, language)
      .then(setContent)
      .finally(() => setLoading(false));
  }, [promptEn, promptEs, language]);

  return (
    <div className="flex flex-col h-full bg-darkbg">
      <div className="p-4 bg-cardbg border-b border-slate-700 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white">
            <ArrowLeft size={24} />
          </button>
          <h2 className="text-lg font-bold text-white">{language === 'en' ? titleEn : titleEs}</h2>
        </div>
        <button
          onClick={toggleLanguage}
          className="flex items-center space-x-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border border-slate-600"
        >
          <Globe size={14} />
          <span>{language === 'en' ? 'Español' : 'English'}</span>
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-4 bg-slate-700 rounded w-3/4"></div>
            <div className="h-4 bg-slate-700 rounded w-full"></div>
            <div className="h-4 bg-slate-700 rounded w-5/6"></div>
          </div>
        ) : (
          <div className="prose prose-invert prose-sm max-w-none">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Case Summary View ---

const CaseSummary: React.FC<CommonViewProps> = ({ onBack, language, toggleLanguage }) => {
  const [text, setText] = useState('');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);

  const t = {
    title: language === 'en' ? 'Case Summary' : 'Resumen del caso',
    placeholder:
      language === 'en'
        ? 'Paste the charging document, plea transcript, state appellate opinion, or § 2254 record...'
        : 'Pegue el documento de cargos, la transcripción de la declaración, la opinión de apelación estatal o el expediente del § 2254...',
    btn: language === 'en' ? 'Generate Summary' : 'Generar resumen',
    btnLoading: language === 'en' ? 'Summarizing...' : 'Resumiendo...',
    newBtn: language === 'en' ? 'New Summary' : 'Nuevo resumen',
  };

  const handleSummarize = async () => {
    if (!text) return;
    setLoading(true);
    const prompt = `Summarize this U.S. criminal or habeas record. Identify the charges, the conviction, the sentence, each ruling and its date, the arguments raised and rejected, the state remedies used, the § 2244(d) deadline, and the strongest grounds for federal habeas relief:\n\n${text}`;
    try {
      const res = await generateLegalResponse(prompt, language);
      setSummary(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-darkbg">
      <div className="p-4 bg-cardbg border-b border-slate-700 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white">
            <ArrowLeft size={24} />
          </button>
          <h2 className="text-lg font-bold text-white">{t.title}</h2>
        </div>
        <button
          onClick={toggleLanguage}
          className="flex items-center space-x-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border border-slate-600"
        >
          <Globe size={14} />
          <span>{language === 'en' ? 'Español' : 'English'}</span>
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {!summary ? (
          <>
            <textarea
              className="w-full h-48 bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-purple-500"
              placeholder={t.placeholder}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button
              onClick={handleSummarize}
              disabled={loading || !text}
              className="w-full bg-purple-600 text-white py-3 rounded-lg font-bold hover:bg-purple-700 disabled:opacity-50"
            >
              {loading ? t.btnLoading : t.btn}
            </button>
          </>
        ) : (
          <div className="bg-cardbg p-4 rounded-xl border border-slate-700">
            <div className="prose prose-invert prose-sm max-w-none">
              <ReactMarkdown>{summary}</ReactMarkdown>
            </div>
            <button
              onClick={() => setSummary('')}
              className="mt-4 w-full border border-slate-600 text-slate-300 py-2 rounded-lg"
            >
              {t.newBtn}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Main App ---

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.HOME);
  const [language, setLanguage] = useState<Language>('en');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'es' : 'en'));
  };

  const commonProps = {
    language,
    toggleLanguage,
    setView: setCurrentView,
  };

  if (authLoading) {
    return (
      <div className="flex flex-col h-full bg-darkbg items-center justify-center space-y-4">
        <Loader2 className="animate-spin text-blue-500" size={48} />
        <p className="text-slate-400 font-medium tracking-widest uppercase text-xs">Habeas Copilot</p>
      </div>
    );
  }

  if (!user) {
    return <Login language={language} toggleLanguage={toggleLanguage} />;
  }

  const renderContent = () => {
    switch (currentView) {
      case View.HOME:
        return <Home setView={setCurrentView} {...commonProps} />;
      case View.CHAT:
        return <Chat {...commonProps} />;
      case View.LAW_FINDER:
        return <LawFinder onBack={() => setCurrentView(View.HOME)} {...commonProps} />;
      case View.DOCUMENT_ANALYZER:
        return <DocumentAnalyzer onBack={() => setCurrentView(View.HOME)} {...commonProps} />;
      case View.PETITION_GENERATOR:
        return <PetitionGenerator onBack={() => setCurrentView(View.HOME)} {...commonProps} />;
      case View.DEMAND_LETTER:
        return <DemandLetter onBack={() => setCurrentView(View.HOME)} {...commonProps} />;
      case View.TIMELINE:
        return <Timeline onBack={() => setCurrentView(View.HOME)} {...commonProps} />;
      case View.CASE_SUMMARY:
        return <CaseSummary onBack={() => setCurrentView(View.HOME)} {...commonProps} />;
      case View.SETTINGS:
        return <Settings onBack={() => setCurrentView(View.HOME)} {...commonProps} />;
      case View.RIGHTS:
        return (
          <StaticInfoView
            titleEn="Know Your Rights"
            titleEs="Conozca sus derechos"
            onBack={() => setCurrentView(View.HOME)}
            promptEn="Explain the U.S. constitutional rights that matter most in a criminal case: Fourth Amendment search and seizure, Fifth Amendment self-incrimination and Miranda warnings, Sixth Amendment counsel and speedy trial, Eighth Amendment bail and punishment, and Fourteenth Amendment due process. Add practical notes for a police stop, an arrest, questioning and a first appearance. Cite the amendment and one key case for each."
            promptEs="Explique los derechos constitucionales de EE. UU. más importantes en un caso penal: Cuarta Enmienda (registros e incautaciones), Quinta Enmienda (no autoincriminación y advertencias Miranda), Sexta Enmienda (abogado y juicio rápido), Octava Enmienda (fianza y penas) y Decimocuarta Enmienda (debido proceso). Añada notas prácticas para una parada policial, un arresto, un interrogatorio y la primera comparecencia. Cite la enmienda y un caso clave para cada una."
            {...commonProps}
          />
        );
      case View.DICTIONARY:
        return (
          <StaticInfoView
            titleEn="Legal Dictionary"
            titleEs="Diccionario legal"
            onBack={() => setCurrentView(View.HOME)}
            promptEn="Give a clear dictionary of 20 essential U.S. criminal and habeas terms: arraignment, indictment, information, preliminary hearing, bail, nolo contendere, direct appeal, post-conviction relief, habeas corpus, exhaustion of state remedies, procedural default, AEDPA one-year deadline, certificate of appealability, evidentiary hearing, ineffective assistance of counsel, Brady material, motion to suppress, plea bargain, sentencing guidelines, supervised release. One short definition and one example for each."
            promptEs="Dé un diccionario claro de 20 términos esenciales del derecho penal de EE. UU. y del hábeas corpus: arraignment, indictment, information, audiencia preliminar, fianza, nolo contendere, apelación directa, revisión post-condena, hábeas corpus, agotamiento de recursos estatales, incumplimiento procesal, plazo de un año de la AEDPA, certificado de apelabilidad, audiencia probatoria, asistencia letrada ineficaz, material Brady, moción de supresión, acuerdo de culpabilidad, guías de sentencia y libertad supervisada. Una definición corta y un ejemplo para cada término."
            {...commonProps}
          />
        );
      case View.CASE_SIM:
        return <CaseSim onBack={() => setCurrentView(View.HOME)} {...commonProps} />;
      default:
        return <Home setView={setCurrentView} {...commonProps} />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-darkbg overflow-hidden relative">
      <main className="flex-1 overflow-hidden flex flex-col relative">{renderContent()}</main>
      <BottomNav currentView={currentView} setView={setCurrentView} language={language} />
    </div>
  );
};

export default App;
