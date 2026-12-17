import React, { useEffect, useState } from 'react';
import { AIProviderId, CommonViewProps } from '../types';
import {
  PROVIDERS,
  PROVIDER_IDS,
  complete,
  getActiveProviderId,
  getModel,
  getProviderKey,
  hasStoredKey,
  isProviderReady,
  setActiveProviderId,
  setModel,
  setProviderKey,
} from '../services/providers';
import { ArrowLeft, Check, ExternalLink, KeyRound, Loader2, ShieldCheck, Trash2 } from 'lucide-react';

const Settings: React.FC<CommonViewProps> = ({ onBack, language }) => {
  const [activeId, setActiveId] = useState<AIProviderId>(getActiveProviderId());
  const [keys, setKeys] = useState<Record<AIProviderId, string>>({
    gemini: '',
    openrouter: '',
    nvidia: '',
  });
  const [models, setModels] = useState<Record<AIProviderId, string>>({
    gemini: getModel('gemini'),
    openrouter: getModel('openrouter'),
    nvidia: getModel('nvidia'),
  });
  const [stored, setStored] = useState<Record<AIProviderId, boolean>>({
    gemini: hasStoredKey('gemini'),
    openrouter: hasStoredKey('openrouter'),
    nvidia: hasStoredKey('nvidia'),
  });
  const [saved, setSaved] = useState<AIProviderId | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const t = {
    title: language === 'en' ? 'AI Providers' : 'Proveedores de IA',
    intro:
      language === 'en'
        ? 'Bring your own key. Keys stay in this browser and go only to the provider you pick.'
        : 'Use su propia clave. Las claves se guardan en este navegador y solo se envían al proveedor que elija.',
    active: language === 'en' ? 'Active provider' : 'Proveedor activo',
    key: language === 'en' ? 'API key' : 'Clave API',
    model: language === 'en' ? 'Model' : 'Modelo',
    save: language === 'en' ? 'Save' : 'Guardar',
    saved: language === 'en' ? 'Saved' : 'Guardado',
    remove: language === 'en' ? 'Remove key' : 'Borrar clave',
    getKey: language === 'en' ? 'Get a key' : 'Obtener clave',
    test: language === 'en' ? 'Test connection' : 'Probar conexión',
    testing: language === 'en' ? 'Testing...' : 'Probando...',
    storedNote: language === 'en' ? 'Key stored in this browser' : 'Clave guardada en este navegador',
    envNote: language === 'en' ? 'Key from build environment' : 'Clave del entorno de compilación',
    noKey: language === 'en' ? 'No key yet' : 'Sin clave',
    use: language === 'en' ? 'Use this provider' : 'Usar este proveedor',
    inUse: language === 'en' ? 'In use' : 'En uso',
  };

  useEffect(() => {
    if (getProviderKey(activeId)) setTestResult(null);
  }, [activeId]);

  const handleSave = (id: AIProviderId) => {
    if (keys[id].trim()) setProviderKey(id, keys[id]);
    setModel(id, models[id]);
    setStored((prev) => ({ ...prev, [id]: hasStoredKey(id) }));
    setKeys((prev) => ({ ...prev, [id]: '' }));
    setSaved(id);
    setTimeout(() => setSaved(null), 2000);
  };

  const handleRemove = (id: AIProviderId) => {
    setProviderKey(id, '');
    setStored((prev) => ({ ...prev, [id]: false }));
    setTestResult(null);
  };

  const handleActivate = (id: AIProviderId) => {
    setActiveProviderId(id);
    setActiveId(id);
    setTestResult(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const text = await complete({
        system: 'You are a connection test. Reply with the single word OK.',
        turns: [{ role: 'user', text: 'Connection test.' }],
        temperature: 0,
        maxTokens: 64,
      });
      setTestResult({ ok: true, message: text.trim().slice(0, 120) || 'OK' });
    } catch (error) {
      setTestResult({ ok: false, message: error instanceof Error ? error.message : 'Request failed' });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-darkbg">
      <div className="p-4 bg-cardbg border-b border-slate-700 flex items-center space-x-3">
        {onBack && (
          <button onClick={onBack} className="text-slate-300 hover:text-white">
            <ArrowLeft size={24} />
          </button>
        )}
        <h2 className="text-lg font-bold text-white">{t.title}</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 flex items-start space-x-2">
          <ShieldCheck size={16} className="text-blue-400 mt-0.5 shrink-0" />
          <p className="text-xs text-blue-200">{t.intro}</p>
        </div>

        {PROVIDER_IDS.map((id) => {
          const provider = PROVIDERS[id];
          const ready = isProviderReady(id);
          const isActive = activeId === id;
          return (
            <div
              key={id}
              className={`rounded-xl border p-4 space-y-3 ${
                isActive ? 'bg-blue-600/10 border-blue-500/60' : 'bg-cardbg border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-white font-bold">{provider.name}</h3>
                  <p className="text-slate-400 text-xs">{provider.tagline}</p>
                </div>
                {isActive ? (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300 bg-blue-500/20 px-2 py-1 rounded-full">
                    {t.inUse}
                  </span>
                ) : (
                  <button
                    onClick={() => handleActivate(id)}
                    className="text-[10px] font-bold uppercase tracking-wider text-slate-300 bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded-full"
                  >
                    {t.use}
                  </button>
                )}
              </div>

              <p className="text-slate-500 text-xs">{provider.description}</p>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide flex items-center justify-between">
                  <span>{t.key}</span>
                  <span className={`normal-case font-normal ${ready ? 'text-green-400' : 'text-slate-500'}`}>
                    {stored[id] ? t.storedNote : ready ? t.envNote : t.noKey}
                  </span>
                </label>
                <div className="flex items-center space-x-2">
                  <div className="flex-1 flex items-center bg-slate-900 border border-slate-700 rounded-lg px-3">
                    <KeyRound size={14} className="text-slate-500 mr-2" />
                    <input
                      type="password"
                      value={keys[id]}
                      onChange={(e) => setKeys((prev) => ({ ...prev, [id]: e.target.value }))}
                      placeholder={ready && !stored[id] ? '********' : provider.keyPlaceholder}
                      className="flex-1 bg-transparent py-2 text-sm text-white focus:outline-none"
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </div>
                  <button
                    onClick={() => handleRemove(id)}
                    className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-red-400 border border-slate-700"
                    title={t.remove}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <a
                    href={provider.keyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 inline-flex items-center space-x-1 hover:text-blue-300"
                  >
                    <span>{t.getKey}</span>
                    <ExternalLink size={12} />
                  </a>
                  <span className="text-slate-500 font-mono">{provider.envVar}</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{t.model}</label>
                <select
                  value={models[id]}
                  onChange={(e) => setModels((prev) => ({ ...prev, [id]: e.target.value }))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  {provider.models.map((model) => (
                    <option key={model} value={model}>
                      {model}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => handleSave(id)}
                className="w-full py-2 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 inline-flex items-center justify-center space-x-2"
              >
                {saved === id ? <Check size={16} /> : <KeyRound size={16} />}
                <span>{saved === id ? t.saved : t.save}</span>
              </button>
            </div>
          );
        })}

        <button
          onClick={handleTest}
          disabled={testing}
          className="w-full py-3 rounded-lg font-bold border border-slate-600 text-slate-200 hover:bg-slate-800 inline-flex items-center justify-center space-x-2 disabled:opacity-50"
        >
          {testing ? <Loader2 size={18} className="animate-spin" /> : <ShieldCheck size={18} />}
          <span>{testing ? t.testing : t.test}</span>
        </button>

        {testResult && (
          <div
            className={`rounded-lg p-3 text-xs border ${
              testResult.ok
                ? 'bg-green-500/10 border-green-500/30 text-green-300'
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
          >
            {testResult.ok ? 'OK: ' : 'Error: '}
            {testResult.message}
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
