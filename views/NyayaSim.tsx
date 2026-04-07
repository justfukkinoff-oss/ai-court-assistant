
import React, { useState, useEffect } from 'react';
import { CommonViewProps, View } from '../types';
import { getNyayaSimResponse, NyayaSimResponse } from '../services/gemini';
import { ArrowLeft, Loader2, Shield, AlertTriangle, Scale, ChevronRight, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const SCENARIOS = [
  {
    id: 'police_station',
    title_en: 'Police Interrogation',
    title_hi: 'पुलिस पूछताछ',
    desc_en: 'You have been summoned to the police station for questioning regarding a theft in your neighborhood.',
    desc_hi: 'आपके पड़ोस में हुई चोरी के संबंध में पूछताछ के लिए आपको पुलिस स्टेशन बुलाया गया है।',
    icon: Shield,
    color: 'bg-blue-500/20 text-blue-400',
  },
  {
    id: 'court_hearing',
    title_en: 'Magistrate Court',
    title_hi: 'मजिस्ट्रेट कोर्ट',
    desc_en: 'You are appearing before a Magistrate for a bail hearing in a property dispute case.',
    desc_hi: 'आप संपत्ति विवाद मामले में जमानत की सुनवाई के लिए मजिस्ट्रेट के सामने पेश हो रहे हैं।',
    icon: Scale,
    color: 'bg-purple-500/20 text-purple-400',
  },
  {
    id: 'traffic_stop',
    title_en: 'Traffic Violation',
    title_hi: 'यातायात उल्लंघन',
    desc_en: 'A traffic police officer has stopped your vehicle and is accusing you of dangerous driving.',
    desc_hi: 'एक ट्रैफिक पुलिस अधिकारी ने आपके वाहन को रोका है और आप पर खतरनाक ड्राइविंग का आरोप लगा रहा है।',
    icon: AlertTriangle,
    color: 'bg-orange-500/20 text-orange-400',
  }
];

const NyayaSim: React.FC<CommonViewProps> = ({ onBack, language }) => {
  const [selectedScenario, setSelectedScenario] = useState<string | null>(null);
  const [currentResponse, setCurrentResponse] = useState<NyayaSimResponse | null>(null);
  const [history, setHistory] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const t = {
    title: language === 'en' ? 'Nyaya-Sim' : 'न्याय-सिम',
    subtitle: language === 'en' ? 'Interactive Legal Scenario Engine' : 'इंटरैक्टिव कानूनी परिदृश्य इंजन',
    selectScenario: language === 'en' ? 'Select a Scenario' : 'एक परिदृश्य चुनें',
    startBtn: language === 'en' ? 'Start Simulation' : 'सिमुलेशन शुरू करें',
    status: language === 'en' ? 'Scenario Status' : 'परिदृश्य की स्थिति',
    authority: language === 'en' ? 'The Authority Says' : 'अधिकारी कहता है',
    choices: language === 'en' ? 'Your Choices' : 'आपके विकल्प',
    insight: language === 'en' ? 'Legal Insight' : 'कानूनी अंतर्दृष्टि',
    loading: language === 'en' ? 'Preparing scenario...' : 'परिदृश्य तैयार किया जा रहा है...',
    error: language === 'en' ? 'Failed to load scenario. Please try again.' : 'परिदृश्य लोड करने में विफल। कृपया पुन: प्रयास करें।',
    back: language === 'en' ? 'Back' : 'पीछे',
    reset: language === 'en' ? 'Reset Simulation' : 'सिमुलेशन रीसेट करें',
  };

  const startSimulation = async (scenarioId: string) => {
    const scenario = SCENARIOS.find(s => s.id === scenarioId);
    if (!scenario) return;

    setSelectedScenario(scenarioId);
    setLoading(true);
    setError(null);
    setHistory([]);

    try {
      const scenarioText = language === 'en' ? scenario.desc_en : scenario.desc_hi;
      const response = await getNyayaSimResponse(scenarioText, null, [], language);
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
      { role: 'model' as const, text: currentResponse?.authority_says || '' }
    ];

    try {
      const scenario = SCENARIOS.find(s => s.id === selectedScenario);
      const scenarioText = language === 'en' ? scenario?.desc_en : scenario?.desc_hi;
      const response = await getNyayaSimResponse(scenarioText || '', choice, newHistory, language);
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
                      {language === 'en' ? scenario.title_en : scenario.title_hi}
                    </h4>
                    <p className="text-slate-400 text-sm leading-relaxed">
                      {language === 'en' ? scenario.desc_en : scenario.desc_hi}
                    </p>
                  </div>
                  <ChevronRight size={20} className="text-slate-600 mt-1" />
                </div>
              </button>
            ))}
          </div>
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
        <button 
          onClick={reset}
          className="text-xs font-bold text-blue-400 hover:text-blue-300"
        >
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
              Retry
            </button>
          </div>
        ) : currentResponse && (
          <AnimatePresence mode="wait">
            <motion.div 
              key={currentResponse.authority_says}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Scenario Status */}
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <Info size={14} className="text-blue-400" />
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500">{t.status}</span>
                </div>
                <p className="text-slate-300 text-sm italic">{currentResponse.scenario_status}</p>
              </div>

              {/* Legal Insight (Previous Choice) */}
              {currentResponse.legal_insight && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-green-500/10 border border-green-500/30 rounded-xl p-4"
                >
                  <div className="flex items-center space-x-2 mb-2">
                    <Scale size={14} className="text-green-400" />
                    <span className="text-[10px] uppercase tracking-wider font-bold text-green-500">{t.insight}</span>
                  </div>
                  <p className="text-green-100 text-sm">{currentResponse.legal_insight}</p>
                </motion.div>
              )}

              {/* Authority Figure */}
              <div className="flex flex-col space-y-2">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white font-bold text-xs">
                    A
                  </div>
                  <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500">{t.authority}</span>
                </div>
                <div className="bg-cardbg border border-slate-700 rounded-2xl p-5 rounded-tl-none shadow-lg">
                  <p className="text-white text-lg font-medium leading-relaxed">
                    "{currentResponse.authority_says}"
                  </p>
                </div>
              </div>

              {/* Choices */}
              <div className="space-y-3 pt-4">
                <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 block mb-2">{t.choices}</span>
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
        )}
      </div>
    </div>
  );
};

export default NyayaSim;
