import React, { useState } from 'react';
import { getTimelineResponse } from '../services/ai';
import { ArrowLeft, Loader2, Clock, Globe } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { CommonViewProps } from '../types';

const Timeline: React.FC<CommonViewProps> = ({ onBack, language, toggleLanguage }) => {
  const [caseType, setCaseType] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  const t = {
    title: language === 'en' ? 'Federal Timeline' : 'Cronología federal',
    intro:
      language === 'en'
        ? 'Pick a stage type to see the U.S. federal and state criminal process, the deadline for each step, and the 28 U.S.C. § 2244(d) one-year limit for a § 2254 petition.'
        : 'Elija un tipo de proceso para ver el proceso penal federal y estatal de EE. UU., el plazo de cada paso y el límite de un año del 28 U.S.C. § 2244(d) para una petición del § 2254.',
    btn: language === 'en' ? 'Generate Timeline' : 'Generar cronología',
    checkAnother: language === 'en' ? 'Check Another' : 'Ver otro',
  };

  const caseTypes = [
    { en: 'Federal criminal case', es: 'Caso penal federal' },
    { en: 'State criminal case', es: 'Caso penal estatal' },
    { en: 'Direct appeal', es: 'Apelación directa' },
    { en: 'State post-conviction review', es: 'Revisión post-condena estatal' },
    { en: '§ 2254 habeas petition', es: 'Petición de hábeas corpus § 2254' },
    { en: '§ 2255 motion', es: 'Moción § 2255' },
    { en: 'Probation revocation', es: 'Revocación de libertad condicional' },
  ];

  const handleGenerate = async () => {
    if (!caseType) return;
    setLoading(true);
    try {
      const res = await getTimelineResponse(caseType, language);
      setResult(res);
    } catch (e) {
      setResult(
        language === 'en' ? 'Error generating timeline.' : 'Error al generar la cronología.'
      );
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
        {!result ? (
          <div className="space-y-4">
            <p className="text-slate-400 text-sm">{t.intro}</p>

            <div className="grid grid-cols-2 gap-3">
              {caseTypes.map((type) => (
                <button
                  key={type.en}
                  onClick={() => {
                    setCaseType(type.en);
                  }}
                  className={`p-4 rounded-lg border text-sm font-medium text-left transition-colors ${
                    caseType === type.en
                      ? 'bg-blue-600/20 border-blue-500 text-blue-200'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {language === 'en' ? type.en : type.es}
                </button>
              ))}
            </div>

            <div className="pt-2">
              <button
                onClick={handleGenerate}
                disabled={loading || !caseType}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50 flex justify-center items-center gap-2"
              >
                {loading ? <Loader2 className="animate-spin" /> : <Clock size={20} />}
                <span>{t.btn}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-cardbg rounded-xl p-5 border border-slate-700">
            <div className="prose prose-invert prose-sm max-w-none">
              <ReactMarkdown>{result}</ReactMarkdown>
            </div>
            <button
              onClick={() => setResult('')}
              className="mt-6 w-full border border-slate-600 text-slate-300 py-2 rounded-lg hover:bg-slate-800"
            >
              {t.checkAnother}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Timeline;
