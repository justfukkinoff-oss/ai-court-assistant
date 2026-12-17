import { GoogleGenAI } from '@google/genai';
import { AIProviderId, ProviderInfo } from '../types';

const KEY_PREFIX = 'habeas.key.';
const MODEL_PREFIX = 'habeas.model.';
const ACTIVE_PROVIDER_KEY = 'habeas.activeProvider';

export const PROVIDERS: Record<AIProviderId, ProviderInfo> = {
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    tagline: 'Direct Gemini API key',
    description: 'Uses the Google AI Studio key. Works only in this browser.',
    keyPlaceholder: 'AIza...',
    keyUrl: 'https://aistudio.google.com/app/apikey',
    envVar: 'GEMINI_API_KEY',
    models: [
      'gemini-4-carbon',
      'gemini-4-neon',
      'gemini-4-hydrogen',
      'gemini-3.8-flash',
      'gemini-3.6-flash',
    ],
    defaultModel: 'gemini-4-carbon',
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    tagline: 'One key, many models',
    description: 'Routes to Claude, GPT, Gemini and open models through one OpenRouter key. Fetches the live model list.',
    keyPlaceholder: 'sk-or-v1-...',
    keyUrl: 'https://openrouter.ai/keys',
    envVar: 'OPENROUTER_API_KEY',
    models: [
      'anthropic/claude-sonnet-5.5',
      'anthropic/claude-opus-5.5',
      'openai/gpt-5.6-luna',
      'openai/gpt-5.5-pro',
      'google/gemini-4-neon',
      'deepseek/deepseek-v4.1-flash-1214',
    ],
    defaultModel: 'anthropic/claude-sonnet-5.5',
  },
  nvidia: {
    id: 'nvidia',
    name: 'NVIDIA NIM',
    tagline: 'NVIDIA hosted models',
    description: 'Uses a build.nvidia.com key against the NVIDIA NIM chat completions API. Fetches the live model list.',
    keyPlaceholder: 'nvapi-...',
    keyUrl: 'https://build.nvidia.com/settings/api-keys',
    envVar: 'NVIDIA_API_KEY',
    models: [
      'z-ai/glm-5.3-flash',
      'moonshotai/kimi-k3.1-pro',
      'minimaxai/minimax-m3.1-flash',
      'nvidia/nemotron-3.5-super-vl-120b-a12b',
      'nvidia/nemotron-3-ultra-550b-a55b',
      'qwen/qwen4-35b-a3b',
    ],
    defaultModel: 'z-ai/glm-5.3-flash',
  },
};

export const PROVIDER_IDS: AIProviderId[] = ['gemini', 'openrouter', 'nvidia'];

// Older builds saved these as the selected model. Ignore them so users move to current models.
const RETIRED_MODELS = new Set([
  'gemini-2.5-pro',
  'gemini-2.5-flash',
  'anthropic/claude-sonnet-4',
  'openai/gpt-4.1',
  'google/gemini-2.5-pro',
  'meta-llama/llama-3.3-70b-instruct',
  'meta/llama-3.3-70b-instruct',
  'nvidia/nvidia-nemotron-nano-9b-v2',
  'openai/gpt-oss-120b',
  'deepseek-ai/deepseek-r1',
]);

const ENV_KEYS: Record<AIProviderId, string | undefined> = {
  gemini: process.env.GEMINI_API_KEY,
  openrouter: process.env.OPENROUTER_API_KEY,
  nvidia: process.env.NVIDIA_API_KEY,
};

const safeGet = (key: string): string => {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
};

const safeSet = (key: string, value: string) => {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* storage blocked, keep the key in memory only for this session */
  }
};

export const getProviderKey = (id: AIProviderId): string =>
  safeGet(KEY_PREFIX + id) || ENV_KEYS[id] || '';

export const setProviderKey = (id: AIProviderId, key: string) => {
  safeSet(KEY_PREFIX + id, key.trim());
};

export const hasStoredKey = (id: AIProviderId): boolean => Boolean(safeGet(KEY_PREFIX + id));

export const isProviderReady = (id: AIProviderId): boolean => getProviderKey(id).length > 0;

export const getActiveProviderId = (): AIProviderId => {
  const stored = safeGet(ACTIVE_PROVIDER_KEY) as AIProviderId;
  if (PROVIDER_IDS.includes(stored)) return stored;
  if (isProviderReady('gemini')) return 'gemini';
  if (isProviderReady('openrouter')) return 'openrouter';
  if (isProviderReady('nvidia')) return 'nvidia';
  return 'gemini';
};

export const setActiveProviderId = (id: AIProviderId) => {
  safeSet(ACTIVE_PROVIDER_KEY, id);
};

export const getModel = (id: AIProviderId): string => {
  const stored = safeGet(MODEL_PREFIX + id).trim();
  if (stored && !RETIRED_MODELS.has(stored)) return stored;
  return PROVIDERS[id].defaultModel;
};

export const setModel = (id: AIProviderId, model: string) => {
  safeSet(MODEL_PREFIX + id, model.trim());
};

const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';
const NVIDIA_BASE = 'https://integrate.api.nvidia.com/v1';
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';

const readError = async (response: Response): Promise<string> => {
  let detail = '';
  try {
    const body = await response.text();
    try {
      const parsed = JSON.parse(body);
      detail = parsed?.error?.message || parsed?.message || body;
    } catch {
      detail = body;
    }
  } catch {
    /* ignore */
  }
  return String(detail || '').slice(0, 300);
};

const friendlyFetchError = (id: AIProviderId, error: unknown): Error => {
  if (error instanceof TypeError && id === 'nvidia') {
    return new Error(
      'NVIDIA blocks requests from browser pages. Use the Android app, or pick Gemini or OpenRouter in the browser.'
    );
  }
  return error instanceof Error ? error : new Error('Request failed');
};

/**
 * Fetch the live list of chat-capable model IDs for a provider.
 * Returns model IDs only; throws a readable Error when the request fails.
 */
export const fetchModels = async (id: AIProviderId, key: string): Promise<string[]> => {
  const trimmedKey = key.trim();
  try {
    if (id === 'openrouter') {
      const response = await fetch(`${OPENROUTER_BASE}/models`, {
        headers: trimmedKey ? { Authorization: `Bearer ${trimmedKey}` } : {},
      });
      if (!response.ok) {
        const detail = await readError(response);
        throw new Error(`${response.status} ${response.statusText}${detail ? `: ${detail}` : ''}`);
      }
      const data = await response.json();
      const list: string[] = (data?.data || [])
        .filter((m: any) => typeof m?.id === 'string')
        .filter((m: any) => !m.id.endsWith(':batch'))
        .filter((m: any) => {
          const out = m?.architecture?.output_modalities;
          return !Array.isArray(out) || out.includes('text');
        })
        .map((m: any) => m.id as string);
      return Array.from(new Set(list)).sort();
    }

    if (id === 'nvidia') {
      const response = await fetch(`${NVIDIA_BASE}/models`, {
        headers: trimmedKey ? { Authorization: `Bearer ${trimmedKey}` } : {},
      });
      if (!response.ok) {
        const detail = await readError(response);
        throw new Error(`${response.status} ${response.statusText}${detail ? `: ${detail}` : ''}`);
      }
      const data = await response.json();
      const skip = /embed|rerank|retriever|nemoguard|safety|pii|detector|calibrat|video|riva|translate|clip|decider|calibration/i;
      const list: string[] = (data?.data || [])
        .map((m: any) => m?.id)
        .filter((modelId: any) => typeof modelId === 'string' && !skip.test(modelId));
      return Array.from(new Set(list)).sort();
    }

    if (id === 'gemini') {
      if (!trimmedKey) throw new Error('Add a Gemini API key first, then fetch models.');
      const response = await fetch(`${GEMINI_BASE}/models?pageSize=1000`, {
        headers: { 'x-goog-api-key': trimmedKey },
      });
      if (!response.ok) {
        const detail = await readError(response);
        throw new Error(`${response.status} ${response.statusText}${detail ? `: ${detail}` : ''}`);
      }
      const data = await response.json();
      const skip = /embed|aqa|imagen|veo|tts|audio|live|image|native-audio|robotics|computer-use/i;
      const list: string[] = (data?.models || [])
        .filter((m: any) => Array.isArray(m?.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m: any) => String(m?.name || '').replace(/^models\//, ''))
        .filter((modelId: string) => modelId && !skip.test(modelId));
      return Array.from(new Set(list)).sort().reverse();
    }

    throw new Error('Unknown AI provider');
  } catch (error) {
    throw friendlyFetchError(id, error);
  }
};

export interface ChatImage {
  mimeType: string;
  data: string;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  image?: ChatImage;
}

export interface CompleteRequest {
  system: string;
  turns: ChatTurn[];
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
}

export interface CompleteOverride {
  providerId?: AIProviderId;
  key?: string;
  model?: string;
}

const OPENROUTER_URL = `${OPENROUTER_BASE}/chat/completions`;
const NVIDIA_URL = `${NVIDIA_BASE}/chat/completions`;

const runGemini = async (request: CompleteRequest, key: string, model: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: key });
  const contents = request.turns.map((turn) => ({
    role: turn.role === 'assistant' ? 'model' : 'user',
    parts: [
      { text: turn.text },
      ...(turn.image ? [{ inlineData: { mimeType: turn.image.mimeType, data: turn.image.data } }] : []),
    ],
  }));
  const response = await ai.models.generateContent({
    model,
    contents: contents as any,
    config: {
      systemInstruction: request.system,
      temperature: request.temperature ?? 0.3,
      maxOutputTokens: request.maxTokens ?? 4096,
      ...(request.json ? { responseMimeType: 'application/json' } : {}),
    },
  });
  return response.text || '';
};

const runOpenAICompatible = async (
  url: string,
  key: string,
  request: CompleteRequest,
  model: string,
  extraHeaders: Record<string, string> = {}
): Promise<string> => {
  const messages = [
    { role: 'system', content: request.system },
    ...request.turns.map((turn) => ({
      role: turn.role,
      content: turn.image
        ? [
            { type: 'text', text: turn.text },
            { type: 'image_url', image_url: { url: `data:${turn.image.mimeType};base64,${turn.image.data}` } },
          ]
        : turn.text,
    })),
  ];

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: request.temperature ?? 0.3,
      max_tokens: request.maxTokens ?? 4096,
      ...(request.json ? { response_format: { type: 'json_object' } } : {}),
    }),
  });

  if (!response.ok) {
    const detail = await readError(response);
    throw new Error(`${response.status} ${response.statusText}${detail ? `: ${detail}` : ''}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part: any) => (typeof part === 'string' ? part : part?.text || '')).join('');
  }
  return '';
};

export const complete = async (request: CompleteRequest, override: CompleteOverride = {}): Promise<string> => {
  const providerId = override.providerId || getActiveProviderId();
  const key = (override.key ?? getProviderKey(providerId)).trim();
  if (!key) {
    throw new Error(`No API key for ${PROVIDERS[providerId].name}. Open Settings and add your key.`);
  }
  const model = (override.model ?? getModel(providerId)).trim() || PROVIDERS[providerId].defaultModel;
  const provider = PROVIDERS[providerId];

  try {
    switch (providerId) {
      case 'gemini':
        return await runGemini(request, key, model);
      case 'openrouter':
        return await runOpenAICompatible(OPENROUTER_URL, key, request, model, {
          'HTTP-Referer': 'https://github.com/justfukkinoff-oss/ai-court-assistant',
          'X-Title': 'Habeas Copilot',
        });
      case 'nvidia':
        return await runOpenAICompatible(NVIDIA_URL, key, request, model);
      default:
        throw new Error('Unknown AI provider');
    }
  } catch (error) {
    if (providerId === 'nvidia' && error instanceof TypeError) {
      throw friendlyFetchError(providerId, error);
    }
    if (error instanceof Error && error.message.includes('404')) {
      throw new Error(
        `${provider.name} rejected the model "${model}". Tap "Fetch models" in Settings and pick a current model. (${error.message})`
      );
    }
    throw error;
  }
};
