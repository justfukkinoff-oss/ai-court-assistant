import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { AIProviderId, CommonViewProps } from '../types';
import {
  PROVIDERS,
  PROVIDER_IDS,
  complete,
  fetchModels,
  getActiveProviderId,
  getModel,
  getProviderKey,
  hasStoredKey,
  isProviderReady,
  setActiveProviderId,
  setModel,
  setProviderKey,
} from '../services/providers';
import { ArrowLeft, Check, ChevronDown, ChevronUp, ExternalLink, KeyRound, Loader2, RefreshCw, Search, ShieldCheck, Trash2 } from 'lucide-react';

type TestResult = { ok: boolean; message: string } | null;

const Settings: React.FC<CommonViewProps> = ({ onBack, language }) => {
  const isNative = Capacitor.isNativePlatform();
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
  const [modelOptions, setModelOptions] = useState<Record<AIProviderId, string[]>>({
    gemini: PROVIDERS.gemini.models,
    openrouter: PROVIDERS.openrouter.models,
    nvidia: PROVIDERS.nvidia.models,
  });
  const [modelsLoading, setModelsLoading] = useState<Record<AIProviderId, boolean>>({
    gemini: false,
    openrouter: false,
    nvidia: false,
  });
  const [modelsError, setModelsError] = useState<Record<AIProviderId, string>>({
    gemini: '',
    openrouter: '',
    nvidia: '',
  });
  const [modelsFetched, setModelsFetched] = useState<Record<AIProviderId, boolean>>({
    gemini: false,
    openrouter: false,
    nvidia: false,
  });
  const [browseOpen, setBrowseOpen] = useState<Record<AIProviderId, boolean>>({
    gemini: false,
    openrouter: false,
    nvidia: false,
  });
  const [modelQuery, setModelQuery] = useState<Record<AIProviderId, string>>({
    gemini: '',
    openrouter: '',
    nvidia: '',
  });
  const [saved, setSaved] = useState<AIProviderId | null>(null);
  const [testing, setTesting] = useState<Record<AIProviderId, boolean>>({
    gemini: false,
    openrouter: false,
    nvidia: false,
  });
  const [testResult, setTestResult] = useState<Record<AIProviderId, TestResult>>({
    gemini: null,
    openrouter: null,
    nvidia: null,
  });

  const t = {
    title: language === 'en' ? 'AI Providers' : 'Proveedores de IA',
    intro:
      language === 'en'
        ? 'Bring your own key. Keys stay in this browser and go only to the provider you pick.'
        : 'Use su propia clave. Las claves se guardan en este navegador y solo se envían al proveedor que elija.',
    active: language === 'en' ? 'Active provider' : 'Proveedor activo',
    key: language === 'en' ? 'API key' : 'Clave API',
    model: language === 'en' ? 'Model' : 'Modelo',
    modelHint: language === 'en' ? 'Type any model ID, or pick from the fetched list.' : 'Escriba cualquier ID de modelo o elija de la lista.',
    fetchModels: language === 'en' ? 'Fetch models' : 'Cargar modelos',
    fetching: language === 'en' ? 'Fetching...' : 'Cargando...',
    browse: language === 'en' ? 'Browse models' : 'Ver modelos',
    hide: language === 'en' ? 'Hide list' : 'Ocultar lista',
    searchModels: language === 'en' ? 'Search models...' : 'Buscar modelos...',
    modelsFetched: (n: number) => (language === 'en' ? `${n} live models loaded` : `${n} modelos cargados`),
    presetNote: language === 'en' ? 'Preset list. Fetch models to get the live list from the provider.' : 'Lista predefinida. Cargue modelos para obtener la lista real del proveedor.',
    noMatches: language === 'en' ? 'No matching models.' : 'Ningún modelo coincide.',
    noKeyYet: language === 'en' ? 'Add a key first, then fetch models.' : 'Añada una clave y luego cargue los modelos.',
    save: language === 'en' ? 'Save' : 'Guardar',
    saved: language === 'en' ? 'Saved' : 'Guardado',
    remove: language === 'en' ? 'Remove key' : 'Borrar clave',
    getKey: language === 'en' ? 'Get a key' : 'Obtener clave',
    test: language === 'en' ? 'Test this provider' : 'Probar este proveedor',
    testing: language === 'en' ? 'Testing...' : 'Probando...',
    storedNote: language === 'en' ? 'Key stored in this browser' : 'Clave guardada en este navegador',
    envNote: language === 'en' ? 'Key from build environment' : 'Clave del entorno de compilación',
    noKey: language === 'en' ? 'No key yet' : 'Sin clave',
    use: language === 'en' ? 'Use this provider' : 'Usar este proveedor',
    inUse: language === 'en' ? 'In use' : 'En uso',
    nvidiaBrowserNote:
      language === 'en'
        ? 'NVIDIA blocks requests from browser pages. In a browser, NVIDIA cannot be called directly. Use the Android app, or use Gemini or OpenRouter in the browser.'
        : 'NVIDIA bloquea las solicitudes desde páginas web. En un navegador no se puede usar NVIDIA directamente. Use la app de Android o use Gemini u OpenRouter en el navegador.',
  };

  const loadModels = async (id: AIProviderId) => {
    const typedKey = keys[id].trim();
    const key = typedKey || getProviderKey(id);
    if (id === 'gemini' && !key) {
      setModelsError((prev) => ({ ...prev, [id]: t.noKeyYet }));
      return;
    }
    setModelsLoading((prev) => ({ ...prev, [id]: true }));
    setModelsError((prev) => ({ ...prev, [id]: '' }));
    try {
      const list = await fetchModels(id, key);
      if (list.length === 0) {
        setModelsError((prev) => ({ ...prev, [id]: 'The provider returned an empty model list.' }));
      } else {
        setModelOptions((prev) => ({ ...prev, [id]: list }));
        setModelsFetched((prev) => ({ ...prev, [id]: true }));
      }
    } catch (error) {
      setModelsError((prev) => ({
        ...prev,
        [id]: error instanceof Error ? error.message : 'Could not fetch models.',
      }));
    } finally {
      setModelsLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  useEffect(() => {
    // Auto-fetch the live list on open: OpenRouter needs no key, others use a saved key.
    PROVIDER_IDS.forEach((id) => {
      if (id === 'openrouter' || getProviderKey(id)) {
        loadModels(id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = (id: AIProviderId) => {
    const typedKey = keys[id].trim();
    if (typedKey) setProviderKey(id, typedKey);
    const chosen = models[id].trim() || PROVIDERS[id].defaultModel;
    setModels((prev) => ({ ...prev, [id]: chosen }));
    setModel(id, chosen);
    setStored((prev) => ({ ...prev, [id]: hasStoredKey(id) }));
    setKeys((prev) => ({ ...prev, [id]: '' }));
    setSaved(id);
    setTimeout(() => setSaved(null), 2000);
    if (typedKey) loadModels(id);
  };

  const handleRemove = (id: AIProviderId) => {
    setProviderKey(id, '');
    setStored((prev) => ({ ...prev, [id]: false }));
    setTestResult((prev) => ({ ...prev, [id]: null }));
  };

  const handleActivate = (id: AIProviderId) => {
    setActiveProviderId(id);
    setActiveId(id);
    setTestResult((prev) => ({ ...prev, [id]: null }));
  };

  const handleTest = async (id: AIProviderId) => {
    const key = keys[id].trim() || getProviderKey(id);
    if (!key) {
      setTestResult((prev) => ({ ...prev, [id]: { ok: false, message: t.noKeyYet } }));
      return;
    }
    const model = models[id].trim() || PROVIDERS[id].defaultModel;
    setTesting((prev) => ({ ...prev, [id]: true }));
    setTestResult((prev) => ({ ...prev, [id]: null }));
    try {
      const text = await complete(
        {
          system: 'You are a connection test. Reply with the single word OK.',
          turns: [{ role: 'user', text: 'Connection test.' }],
          temperature: 0,
          maxTokens: 64,
        },
        { providerId: id, key, model }
      );
      setTestResult((prev) => ({ ...prev, [id]: { ok: true, message: text.trim().slice(0, 120) || 'OK' } }));
    } catch (error) {
      setTestResult((prev) => ({
        ...prev,
        [id]: { ok: false, message: error instanceof Error ? error.message : 'Request failed' },
      }));
    } finally {
      setTesting((prev) => ({ ...prev, [id]: false }));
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
          const options = modelOptions[id];
          const query = modelQuery[id].trim().toLowerCase();
          const filtered = (query ? options.filter((m) => m.toLowerCase().includes(query)) : options).slice(0, 150);
          const typedModel = models[id].trim();
          const result = testResult[id];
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

              {id === 'nvidia' && !isNative && (
                <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-2 text-[11px] text-yellow-200">
                  {t.nvidiaBrowserNote}
                </div>
              )}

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
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={models[id]}
                    onChange={(e) => setModels((prev) => ({ ...prev, [id]: e.target.value }))}
                    placeholder={provider.defaultModel}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <button
                    onClick={() => loadModels(id)}
                    disabled={modelsLoading[id]}
                    title={t.fetchModels}
                    className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 disabled:opacity-50 inline-flex items-center"
                  >
                    {modelsLoading[id] ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">{t.modelHint}</p>

                <div className="flex items-center justify-between text-[11px]">
                  <span className={modelsError[id] ? 'text-red-300' : 'text-slate-400'}>
                    {modelsError[id]
                      ? modelsError[id]
                      : modelsLoading[id]
                        ? t.fetching
                        : modelsFetched[id]
                          ? t.modelsFetched(options.length)
                          : t.presetNote}
                  </span>
                  <button
                    onClick={() => setBrowseOpen((prev) => ({ ...prev, [id]: !prev[id] }))}
                    className="text-blue-400 hover:text-blue-300 inline-flex items-center space-x-1 shrink-0 ml-2"
                  >
                    <span>{browseOpen[id] ? t.hide : t.browse}</span>
                    {browseOpen[id] ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>
                </div>

                {browseOpen[id] && (
                  <div className="rounded-lg border border-slate-700 bg-slate-900 p-2 space-y-2">
                    <div className="flex items-center bg-slate-950 border border-slate-700 rounded-md px-2">
                      <Search size={12} className="text-slate-500 mr-2" />
                      <input
                        value={modelQuery[id]}
                        onChange={(e) => setModelQuery((prev) => ({ ...prev, [id]: e.target.value }))}
                        placeholder={t.searchModels}
                        className="flex-1 bg-transparent py-1.5 text-xs text-white focus:outline-none"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </div>
                    <div className="max-h-48 overflow-y-auto space-y-1">
                      {filtered.length === 0 ? (
                        <p className="text-[11px] text-slate-500 p-1">{t.noMatches}</p>
                      ) : (
                        filtered.map((model) => (
                          <button
                            key={model}
                            onClick={() => {
                              setModels((prev) => ({ ...prev, [id]: model }));
                              setBrowseOpen((prev) => ({ ...prev, [id]: false }));
                            }}
                            className={`w-full text-left text-[11px] font-mono px-2 py-1 rounded ${
                              typedModel === model
                                ? 'bg-blue-600/30 text-blue-200'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            {model}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => handleSave(id)}
                className="w-full py-2 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 inline-flex items-center justify-center space-x-2"
              >
                {saved === id ? <Check size={16} /> : <KeyRound size={16} />}
                <span>{saved === id ? t.saved : t.save}</span>
              </button>

              <button
                onClick={() => handleTest(id)}
                disabled={testing[id]}
                className="w-full py-2 rounded-lg text-xs font-bold border border-slate-600 text-slate-200 hover:bg-slate-800 inline-flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {testing[id] ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
                <span>{testing[id] ? t.testing : t.test}</span>
              </button>

              {result && (
                <div
                  className={`rounded-lg p-2 text-[11px] border break-words ${
                    result.ok
                      ? 'bg-green-500/10 border-green-500/30 text-green-300'
                      : 'bg-red-500/10 border-red-500/30 text-red-300'
                  }`}
                >
                  {result.ok ? 'OK: ' : 'Error: '}
                  {result.message}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Settings;
