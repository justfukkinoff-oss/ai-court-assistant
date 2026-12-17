import React, { useState } from 'react';
import { CommonViewProps } from '../types';
import { runCaseSim, CaseSimResponse } from '../services/ai';
import { ArrowLeft, Loader2, Shield, AlertTriangle, Scale, ChevronRight, Info, Gavel } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const SCENARIOS = [
  {
    id: 'traffic_stop',
    title_en: 'Traffic Stop and Search',
    title_es: 'Control de tráfico y registro',
    desc_en:
      'A deputy stops your car for a broken tail light and asks to search the trunk. A closed backpack in the back seat holds a handgun.',
    desc_es:
      'Un agente detiene su auto por una luz trasera rota y pide registrar el maletero. Una mochila cerrada en el asiento trasero contiene una pistola.',
    icon: Shield,
    color: 'bg-blue-500/20 text-blue-400',
  },
  {
    id: 'miranda',
    title_en: 'Miranda Questioning',
    title_es: 'Interrogatorio Miranda',
    desc_en:
      'Two detectives have you in an interview room and start asking about a burglary. No one has read you your rights.',
    desc_es:
      'Dos detectives lo tienen en una sala de interrogatorio y empiezan a preguntar por un robo. Nadie le ha leído sus derechos.',
    icon: AlertTriangle,
    color: 'bg-orange-500/20 text-orange-400',
  },
  {
    id: 'plea_offer',
    title_en: 'Plea Offer',
    title_es: 'Oferta de declaración',
    desc_en:
      'The prosecutor offers 3 years on a felony and says the offer expires today. If you go to trial, the exposure is 15 years.',
    desc_es:
      'El fiscal ofrece 3 años por un delito grave y dice que la oferta vence hoy. Si va a juicio, la pena posible es de 15 años.',
    icon: Scale,
    color: 'bg-purple-500/20 text-purple-400',
  },
  {
    id: 'sentencing',
    title_en: 'Sentencing Hearing',
    title_es: 'Audiencia de sentencia',
    desc_en:
      'You pleaded guilty and appear for sentencing. The guideline range is 51 to 63 months, and the state asks for the top of the range.',
    desc_es:
      'Se declaró culpable y comparece para la sentencia. El rango de las guías es de 51 a 63 meses y el estado pide el máximo del rango.',
    icon: Gavel,
    color: 'bg-red-500/20 text-red-400',
  },
  {
    id: 'revocation',
    title_en: 'Probation Revocation',
    title_es: 'Revocación de libertad condicional',
    desc_en:
      'Your probation officer filed a violation for one missed drug test. You face a revocation hearing and possible prison time.',
    desc_es:
      'Su oficial de libertad condicional presentó una violación por una prueba de drogas no realizada. Enfrenta una audiencia de revocación y posible prisión.',
    icon: AlertTriangle,
    color: 'bg-yellow-500/20 text-yellow-400',
  },
];

const CaseSim: React.FC<CommonViewProps> = ({ onBack, language }) => {
  const [selectedScenario, setSelectedScenario] = useState<string | null>(null);
  const [currentResponse, setCurrentResponse] = useState<CaseSimResponse | null>(null);
  const [history, setHistory] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const t = {
    title: language === 'en' ? 'Due Process Sim' : 'Simulación procesal',
    subtitle:
      language === 'en'
        ? 'Practice U.S. criminal procedure'
        : 'Practique el procedimiento penal de EE. UU.',
    selectScenario: language === 'en' ? 'Select a Scenario' : 'Elija un escenario',
    status: language === 'en' ? 'Scenario Status' : 'Estado del escenario',
    authority: language === 'en' ? 'The Authority Says' : 'La autoridad dice',
    choices: language === 'en' ? 'Your Choices' : 'Sus opciones',
    insight: language === 'en' ? 'Legal Insight' : 'Análisis legal',
    loading: language === 'en' ? 'Preparing scenario...' : 'Preparando el escenario...',
    error:
      language === 'en'
        ? 'Failed to load the scenario. Check your AI key in Settings and try again.'
        : 'No se pudo cargar el escenario. Revise su clave de IA en Ajustes e intente de nuevo.',
    retry: language === 'en' ? 'Retry' : 'Reintentar',
    reset: language === 'en' ? 'Reset Simulation' : 'Reiniciar simulación',
    disclaimer:
      language === 'en'
        ? 'Training simulation. Not legal advice.'
        : 'Simulación de práctica. No es asesoría legal.',
  };

  const scenarioTextFor = (id: string) => {
    const scenario = SCENARIOS.find((s) => s.id === id);
    if (!scenario) return '';
    return language === 'en' ? scenario.desc_en : scenario.desc_es;
  };

  const startSimulation = async (scenarioId: string) => {
    setSelectedScenario(scenarioId);
    setLoading(true);
    setError(null);
    setHistory([]);

    try {
      const response = await runCaseSim(scenarioTextFor(scenarioId), null, [], language);
      setCurrentResponse(response);
    } catch (err) {
      setError(t.error);
    } finally {
      setLoading(false);
    }
  };

  const handleChoice = async (choice: string) => {
    if (!selectedScenario || loading) return;

    setLoading(true);
    setError(null);

    const newHistory = [
      ...history,
      { role: 'user' as const, text: choice },
      { role: 'model' as const, text: currentResponse?.authority_says || '' },
    ];

    try {
      const response = await runCaseSim(scenarioTextFor(selectedScenario), choice, newHistory, language);
      setCurrentResponse(response);
      setHistory(newHistory);
    } catch (err) {
      setError(t.error);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setSelectedScenario(null);
    setCurrentResponse(null);
    setHistory([]);
    setError(null);
  };

  if (!selectedScenario) {
    return (
      <div className="flex flex-col h-full bg-darkbg">
        <div className="p-4 bg-cardbg border-b border-slate-700 flex items-center space-x-3">
          <button onClick={onBack} className="text-slate-300 hover:text-white">
            <ArrowLeft size={24} />
          </button>
          <div>
            <h2 className="text-lg font-bold text-white">{t.title}</h2>
            <p className="text-xs text-slate-400">{t.subtitle}</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <h3 className="text-slate-200 font-semibold mb-2">{t.selectScenario}</h3>
          <div className="grid gap-4">
            {SCENARIOS.map((scenario) => (
              <button
                key={scenario.id}
                onClick={() => startSimulation(scenario.id)}
                className="bg-cardbg p-5 rounded-xl border border-slate-700 hover:border-blue-500/50 transition-all text-left group"
              >
                <div className="flex items-start space-x-4">
                  <div className={`p-3 rounded-lg ${scenario.color}`}>
                    <scenario.icon size={24} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-white font-bold mb-1 group-hover:text-blue-400 transition-colors">
                      {language === 'en' ? scenario.title_en : scenario.title_es}
                    </h4>
                    <p className="text-slate-400 text-sm leading-relaxed">
                      {language === 'en' ? scenario.desc_en : scenario.desc_es}
                    </p>
                  </div>
                  <ChevronRight size={20} className="text-slate-600 mt-1" />
                </div>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 text-center pt-2">{t.disclaimer}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-darkbg">
      <div className="p-4 bg-cardbg border-b border-slate-700 flex justify-between items-center shadow-sm">
        <div className="flex items-center space-x-3">
          <button onClick={reset} className="text-slate-300 hover:text-white">
            <ArrowLeft size={24} />
          </button>
          <h2 className="text-lg font-bold text-white">{t.title}</h2>
        </div>
        <button onClick={reset} className="text-xs font-bold text-blue-400 hover:text-blue-300">
          {t.reset}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {loading && !currentResponse ? (
          <div className="flex flex-col items-center justify-center h-64 space-y-4">
            <Loader2 className="animate-spin text-blue-500" size={40} />
            <p className="text-slate-400">{t.loading}</p>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/30 p-4 rounded-xl text-center">
            <p className="text-red-400 text-sm mb-4">{error}</p>
            <button
              onClick={() => selectedScenario && startSimulation(selectedScenario)}
              className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-bold"
            >
              {t.retry}
            </button>
          </div>
        ) : (
          currentResponse && (
            <AnimatePresence mode="wait">
              <motion.div
                key={currentResponse.authority_says}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <Info size={14} className="text-blue-400" />
                    <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500">
                      {t.status}
                    </span>
                  </div>
                  <p className="text-slate-300 text-sm italic">{currentResponse.scenario_status}</p>
                </div>

                {currentResponse.legal_insight && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-green-500/10 border border-green-500/30 rounded-xl p-4"
                  >
                    <div className="flex items-center space-x-2 mb-2">
                      <Scale size={14} className="text-green-400" />
                      <span className="text-[10px] uppercase tracking-wider font-bold text-green-500">
                        {t.insight}
                      </span>
                    </div>
                    <p className="text-green-100 text-sm">{currentResponse.legal_insight}</p>
                  </motion.div>
                )}

                <div className="flex flex-col space-y-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white font-bold text-xs">
                      A
                    </div>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500">
                      {t.authority}
                    </span>
                  </div>
                  <div className="bg-cardbg border border-slate-700 rounded-2xl p-5 rounded-tl-none shadow-lg">
                    <p className="text-white text-lg font-medium leading-relaxed">
                      "{currentResponse.authority_says}"
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-4">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 block mb-2">
                    {t.choices}
                  </span>
                  {currentResponse.choices.map((choice, index) => (
                    <button
                      key={index}
                      disabled={loading}
                      onClick={() => handleChoice(choice)}
                      className="w-full bg-slate-800 hover:bg-blue-600 border border-slate-700 hover:border-blue-400 p-4 rounded-xl text-left text-slate-200 hover:text-white transition-all flex items-center justify-between group disabled:opacity-50"
                    >
                      <span className="text-sm font-medium pr-4">{choice}</span>
                      {loading ? (
                        <Loader2 className="animate-spin text-slate-500" size={16} />
                      ) : (
                        <ChevronRight size={18} className="text-slate-600 group-hover:text-white" />
                      )}
                    </button>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          )
        )}
      </div>
    </div>
  );
};

export default CaseSim;
