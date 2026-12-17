export enum View {
  HOME = 'HOME',
  CHAT = 'CHAT',
  LAW_FINDER = 'LAW_FINDER',
  DOCUMENT_ANALYZER = 'DOCUMENT_ANALYZER',
  PETITION_GENERATOR = 'PETITION_GENERATOR',
  DEMAND_LETTER = 'DEMAND_LETTER',
  CASE_SUMMARY = 'CASE_SUMMARY',
  TIMELINE = 'TIMELINE',
  RIGHTS = 'RIGHTS',
  DICTIONARY = 'DICTIONARY',
  CASE_SIM = 'CASE_SIM',
  SETTINGS = 'SETTINGS',
}

export type Language = 'en' | 'es';

export type AgentAction =
  | 'draftPetition'
  | 'draftDemandLetter'
  | 'summarizeCase'
  | 'analyzeDocument'
  | 'offenceChecker'
  | 'dictionaryLookup'
  | 'timelineInfo'
  | 'rightsInfo'
  | 'caseSim'
  | 'generalAnswer';

export const AGENT_ACTIONS: AgentAction[] = [
  'draftPetition',
  'draftDemandLetter',
  'summarizeCase',
  'analyzeDocument',
  'offenceChecker',
  'dictionaryLookup',
  'timelineInfo',
  'rightsInfo',
  'caseSim',
  'generalAnswer',
];

export interface AgentResponse {
  intent: string;
  confidence: string;
  required_fields: string[];
  response_text: string;
  action: AgentAction;
  data: Record<string, any>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  action?: AgentAction;
  isLoading?: boolean;
}

export enum OffenceCategory {
  VIOLENT = 'Violent offence (assault, robbery, homicide)',
  PROPERTY = 'Property / theft offence',
  DRUG = 'Drug offence',
  FIREARMS = 'Firearms offence',
  DUI = 'DUI / traffic offence',
  FRAUD = 'Fraud / white-collar offence',
  SEX = 'Sex offence',
  OTHER = 'Other',
}

export interface PetitionFormData {
  petitioner: string;
  respondent: string;
  convictionCourt: string;
  caseNumber: string;
  sentence: string;
  custodyDate: string;
  grounds: string;
  stateRemedies: string;
  timeliness: string;
  evidence: string;
}

export enum LetterType {
  DEMAND = 'Demand for payment',
  PRESERVATION = 'Evidence preservation letter',
  PUBLIC_RECORDS = 'Public records request',
  PRETRIAL = 'Pretrial release / bail letter',
  RECORDS = 'Request for case records',
  OTHER = 'Other',
}

export interface CommonViewProps {
  language: Language;
  toggleLanguage: () => void;
  onBack?: () => void;
  setView?: (view: View) => void;
}

export type AIProviderId = 'gemini' | 'openrouter' | 'nvidia';

export interface ProviderInfo {
  id: AIProviderId;
  name: string;
  tagline: string;
  description: string;
  keyPlaceholder: string;
  keyUrl: string;
  envVar: string;
  models: string[];
  defaultModel: string;
}
