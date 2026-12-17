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
    models: ['gemini-2.5-pro', 'gemini-2.5-flash'],
    defaultModel: 'gemini-2.5-pro',
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    tagline: 'One key, many models',
    description: 'Routes to Claude, GPT, Gemini and open models through one OpenRouter key.',
    keyPlaceholder: 'sk-or-v1-...',
    keyUrl: 'https://openrouter.ai/keys',
    envVar: 'OPENROUTER_API_KEY',
    models: [
      'anthropic/claude-sonnet-4',
      'openai/gpt-4.1',
      'google/gemini-2.5-pro',
      'meta-llama/llama-3.3-70b-instruct',
    ],
    defaultModel: 'anthropic/claude-sonnet-4',
  },
  nvidia: {
    id: 'nvidia',
    name: 'NVIDIA NIM',
    tagline: 'NVIDIA hosted models',
    description: 'Uses a build.nvidia.com key against the NVIDIA NIM chat completions API.',
    keyPlaceholder: 'nvapi-...',
    keyUrl: 'https://build.nvidia.com/settings/api-keys',
    envVar: 'NVIDIA_API_KEY',
    models: [
      'meta/llama-3.3-70b-instruct',
      'nvidia/nvidia-nemotron-nano-9b-v2',
      'openai/gpt-oss-120b',
      'deepseek-ai/deepseek-r1',
    ],
    defaultModel: 'meta/llama-3.3-70b-instruct',
  },
};

export const PROVIDER_IDS: AIProviderId[] = ['gemini', 'openrouter', 'nvidia'];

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
  const stored = safeGet(MODEL_PREFIX + id);
  return PROVIDERS[id].models.includes(stored) ? stored : PROVIDERS[id].defaultModel;
};

export const setModel = (id: AIProviderId, model: string) => {
  safeSet(MODEL_PREFIX + id, model);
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

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const NVIDIA_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';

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
  return detail.slice(0, 300);
};

const runGemini = async (request: CompleteRequest, key: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: key });
  const contents = request.turns.map((turn) => ({
    role: turn.role === 'assistant' ? 'model' : 'user',
    parts: [
      { text: turn.text },
      ...(turn.image ? [{ inlineData: { mimeType: turn.image.mimeType, data: turn.image.data } }] : []),
    ],
  }));
  const response = await ai.models.generateContent({
    model: getModel('gemini'),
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

export const complete = async (request: CompleteRequest): Promise<string> => {
  const providerId = getActiveProviderId();
  const key = getProviderKey(providerId);
  if (!key) {
    throw new Error(`No API key for ${PROVIDERS[providerId].name}. Open Settings and add your key.`);
  }

  switch (providerId) {
    case 'gemini':
      return runGemini(request, key);
    case 'openrouter':
      return runOpenAICompatible(OPENROUTER_URL, key, request, getModel('openrouter'), {
        'HTTP-Referer': 'https://github.com/justfukkinoff-oss/ai-court-assistant',
        'X-Title': 'Habeas Copilot',
      });
    case 'nvidia':
      return runOpenAICompatible(NVIDIA_URL, key, request, getModel('nvidia'));
    default:
      throw new Error('Unknown AI provider');
  }
};

