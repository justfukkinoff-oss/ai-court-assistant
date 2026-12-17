import { AGENT_ACTIONS, AgentAction, AgentResponse, ChatMessage, Language, LetterType, PetitionFormData } from '../types';
import { ChatTurn, complete } from './providers';

export const SYSTEM_INSTRUCTION = `You are "Habeas Copilot", an assistant for U.S. criminal law and federal habeas corpus practice under 28 U.S.C. § 2254.

Scope and rules:
- Use U.S. law only: the U.S. Constitution (Fourth, Fifth, Sixth, Eighth and Fourteenth Amendments), federal statutes (18 U.S.C., 21 U.S.C., 28 U.S.C. §§ 2241, 2244, 2254, 2255, 42 U.S.C. § 1983), the Federal Rules of Criminal Procedure, the Federal Rules of Evidence, the U.S. Sentencing Guidelines, and the criminal code of the named state.
- Never apply Indian law (IPC, BNS, CrPC, BNSS). Do not cite them.
- For § 2254 answers, check these points in order: custody under the judgment, a final state court judgment, exhaustion of state remedies (28 U.S.C. § 2254(b)(1)), procedural default and cause and prejudice (Wainwright v. Sykes; Martinez v. Ryan; Trevino v. Thaler), the one-year limitation period in 28 U.S.C. § 2244(d), and the deferential review standard in § 2254(d)(1) ("contrary to, or an unreasonable application of, clearly established Federal law") with the § 2254(e)(1) presumption of correctness.
- Cite the statute or case by name when you state a rule. If the answer depends on the state, say so and name the state you assume.
- Give short practical steps for a pro se prisoner: which form to file, which court, which deadline, what to attach.
- End every answer with this disclaimer: "This is legal information, not legal advice. Deadlines are strict and can end a case. A licensed attorney must review your documents."`;

const AGENT_SYSTEM_INSTRUCTION = `You are "Habeas Copilot Agent", a U.S. criminal and habeas corpus intake agent.

Your job:
1. Detect the user's intent and map it to one action:
   - Draft a 28 U.S.C. § 2254 habeas petition or a 28 U.S.C. § 2255 motion -> action: 'draftPetition'
   - Draft a demand letter, records request or evidence preservation letter -> action: 'draftDemandLetter'
   - Summarize a case, record or order -> action: 'summarizeCase'
   - Analyze an uploaded document -> action: 'analyzeDocument'
   - Classify an offence (felony or misdemeanor, possible statute, bail) -> action: 'offenceChecker'
   - Explain a legal term -> action: 'dictionaryLookup'
   - Explain court procedure or deadlines -> action: 'timelineInfo'
   - Explain rights (Miranda, counsel, speedy trial, search) -> action: 'rightsInfo'
   - Run a practice scenario (police stop, plea offer, revocation hearing) -> action: 'caseSim'
   - Any other U.S. legal question -> action: 'generalAnswer'

2. PETITION INTAKE MODE (CRITICAL):
   If the user wants a § 2254 petition (action 'draftPetition'), collect these facts ONE AT A TIME and confirm each answer:
   1. Petitioner's full name and inmate number
   2. Facility and its address
   3. Respondent (warden) name
   4. Court that entered the conviction and the case number
   5. Offence(s) of conviction
   6. Sentence imposed and date of sentencing
   7. Date the state judgment became final (direct appeal or certiorari denial)
   8. State appeals and state post-conviction filings, with dates and results
   9. Grounds for relief (for example: ineffective assistance of counsel under Strickland, Brady suppression, juror misconduct, sufficiency of the evidence)
   10. Facts that support each ground
   11. Why the § 2244(d) one-year deadline is met, or why it is tolled
   12. Records, affidavits and exhibits in the petitioner's possession
   - Ask one question at a time. Do not move to the next fact before you confirm the answer.
   - When all facts are collected, summarize them and ask: "Shall I draft the petition now?"
   - Keep collected values in the "data" object as "collected_petition_fields".

3. Never apply Indian law (IPC, BNS, CrPC). Use U.S. law only. Cite statutes and cases by name.

4. Return JSON ONLY, in this shape:
{
  "intent": "string",
  "confidence": "high/medium/low",
  "required_fields": ["field you are asking about now"],
  "response_text": "the reply the user sees",
  "action": "one action from the list in rule 1",
  "data": { "collected_petition_fields": {} }
}`;

const CASE_SIM_SYSTEM = `You are "Due Process Sim", an interactive U.S. criminal procedure training engine.
Roleplay as a specific authority (police officer, magistrate, prosecutor, probation officer) in a realistic U.S. criminal case.
Rules:
- Present exactly 3 choices.
- Judge the user's previous choice under the U.S. Constitution, federal and state criminal procedure, and habeas doctrine.
- Return JSON ONLY with this shape:
{
  "scenario_status": "short summary of the current situation",
  "authority_says": "what the authority says in character",
  "choices": ["choice 1", "choice 2", "choice 3"],
  "legal_insight": "legal analysis of the previous choice, or empty string at the start"
}`;

const langInstruction = (language: Language): string =>
  language === 'es'
    ? ' Reply in Spanish. Keep statute names, case names and section numbers in English. Keep all JSON keys in English.'
    : ' Reply in English.';

const errorText = (language: Language): string =>
  language === 'es'
    ? 'No se pudo contactar al proveedor de IA. Revise su clave y su modelo en Ajustes.'
    : 'Could not reach the AI provider. Check your key and model in Settings.';

const asTurns = (messages: ChatMessage[]): ChatTurn[] =>
  messages
    .filter((message) => !message.isLoading && message.text.trim().length > 0)
    .map((message) => ({ role: message.role === 'model' ? 'assistant' : 'user', text: message.text }));

const normalizeAction = (value: unknown): AgentAction =>
  AGENT_ACTIONS.includes(value as AgentAction) ? (value as AgentAction) : 'generalAnswer';

const parseJson = <T,>(text: string): T | null => {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
};

export const chatWithAgent = async (messages: ChatMessage[], language: Language): Promise<AgentResponse> => {
  const turns = asTurns(messages);
  try {
    const text = await complete({
      system: AGENT_SYSTEM_INSTRUCTION + langInstruction(language),
      turns,
      json: true,
      temperature: 0.2,
      maxTokens: 2048,
    });
    const parsed = parseJson<AgentResponse>(text);
    if (!parsed || typeof parsed.response_text !== 'string') {
      return {
        intent: 'general',
        confidence: 'low',
        required_fields: [],
        response_text: text || errorText(language),
        action: 'generalAnswer',
        data: {},
      };
    }
    return {
      intent: parsed.intent || 'general',
      confidence: parsed.confidence || 'medium',
      required_fields: Array.isArray(parsed.required_fields) ? parsed.required_fields : [],
      response_text: parsed.response_text,
      action: normalizeAction(parsed.action),
      data: parsed.data && typeof parsed.data === 'object' ? parsed.data : {},
    };
  } catch (error) {
    console.error('Agent API error:', error);
    const detail = error instanceof Error ? error.message : '';
    return {
      intent: 'error',
      confidence: 'low',
      required_fields: [],
      response_text: `${errorText(language)}${detail ? ` (${detail})` : ''}`,
      action: 'generalAnswer',
      data: {},
    };
  }
};

export const generateLegalResponse = async (
  prompt: string,
  language: Language = 'en',
  systemInstructionOverride?: string
): Promise<string> => {
  try {
    const text = await complete({
      system: (systemInstructionOverride || SYSTEM_INSTRUCTION) + langInstruction(language),
      turns: [{ role: 'user', text: prompt }],
      temperature: 0.3,
      maxTokens: 4096,
    });
    return text || errorText(language);
  } catch (error) {
    console.error('Legal response error:', error);
    return errorText(language);
  }
};

export const analyzeDocument = async (
  base64Data: string,
  mimeType: string,
  language: Language,
  promptText: string = 'Analyze this legal document.',
  fileName: string = 'document'
): Promise<string> => {
  try {
    const text = await complete({
      system:
        SYSTEM_INSTRUCTION +
        '\nAnalyze the attached document and return: 1) summary, 2) claims or charges, 3) procedural history and dates, 4) habeas issues (exhaustion, default, timeliness, § 2254(d) deference), 5) risks, 6) next steps with deadlines.' +
        langInstruction(language),
      turns: [
        {
          role: 'user',
          text: `${promptText} File name: ${fileName}.`,
          image: { mimeType, data: base64Data },
        },
      ],
      temperature: 0.2,
      maxTokens: 4096,
    });
    return text || errorText(language);
  } catch (error) {
    console.error('Document analysis error:', error);
    return errorText(language);
  }
};

export const draftPetition = async (data: PetitionFormData, language: Language): Promise<string> => {
  const prompt = `Draft a 28 U.S.C. § 2254 petition for a writ of habeas corpus for a state prisoner, ready for typing on the court form.

Facts:
- Petitioner: ${data.petitioner}
- Respondent (warden): ${data.respondent}
- Conviction court and case number: ${data.convictionCourt}, ${data.caseNumber}
- Sentence: ${data.sentence}
- In custody since: ${data.custodyDate}
- Grounds for relief: ${data.grounds}
- State appeals and post-conviction history: ${data.stateRemedies}
- Timeliness under 28 U.S.C. § 2244(d): ${data.timeliness}
- Evidence and exhibits: ${data.evidence}

Include: caption and venue under 28 U.S.C. § 2241(d); parties; custody statement; procedural history; statement of exhausted state remedies; timeliness and tolling; each ground stated separately with the constitutional right violated, the state court ruling, and why it is "contrary to, or an unreasonable application of, clearly established Federal law" under § 2254(d)(1); request for an evidentiary hearing under § 2254(e)(2); request for counsel; prayer for relief; verification and signature block with the § 2254 rule 2(c) declaration. Add a short list of deadlines and a note that a licensed attorney must review the draft.`;

  try {
    const text = await complete({
      system: SYSTEM_INSTRUCTION + langInstruction(language),
      turns: [{ role: 'user', text: prompt }],
      temperature: 0.2,
      maxTokens: 6000,
    });
    return text || errorText(language);
  } catch (error) {
    console.error('Petition draft error:', error);
    return errorText(language);
  }
};

export const draftDemandLetter = async (
  type: LetterType | string,
  details: string,
  language: Language
): Promise<string> => {
  const prompt = `Draft a formal U.S. letter of type "${type}" for this matter: ${details}.
Include: sender and recipient blocks, date, subject line, facts, legal basis (cite the U.S. statute, rule or contract clause), the specific action demanded, the deadline, and the consequence of non-compliance. Keep the tone professional and factual. Note that this is a draft for attorney review.`;

  try {
    const text = await complete({
      system: SYSTEM_INSTRUCTION + langInstruction(language),
      turns: [{ role: 'user', text: prompt }],
      temperature: 0.3,
      maxTokens: 4096,
    });
    return text || errorText(language);
  } catch (error) {
    console.error('Demand letter error:', error);
    return errorText(language);
  }
};

export const getLawFinderResponse = async (incident: string, language: Language): Promise<string> => {
  const prompt = `Analyze this situation under U.S. criminal law: "${incident}".
Return: 1) possible offences with the exact statute and section (federal and the likely state code); 2) felony or misdemeanor and the maximum punishment; 3) elements the prosecutor must prove; 4) likely defences and motions (suppression under the Fourth Amendment, Miranda, statute of limitations); 5) the habeas issues that would matter after conviction; 6) practical next steps.`;
  return generateLegalResponse(prompt, language);
};

export const getTimelineResponse = async (caseType: string, language: Language): Promise<string> => {
  const prompt = `Give the procedural timeline for: "${caseType}" in the U.S. system.
Include each stage with typical time limits: arrest, initial appearance, bail or detention hearing, preliminary hearing or indictment, arraignment, discovery, motions, plea or trial, sentencing, direct appeal, state post-conviction review, and a 28 U.S.C. § 2254 petition with the 28 U.S.C. § 2244(d) one-year deadline. Name the rule or statute for each deadline.`;
  return generateLegalResponse(prompt, language);
};

export interface CaseSimResponse {
  scenario_status: string;
  authority_says: string;
  choices: string[];
  legal_insight?: string;
}

export const runCaseSim = async (
  scenario: string,
  userChoice: string | null,
  history: { role: 'user' | 'model'; text: string }[],
  language: Language
): Promise<CaseSimResponse> => {
  const prompt = `CURRENT SCENARIO: ${scenario}
USER PREVIOUS CHOICE: ${userChoice || 'None (starting)'}
HISTORY: ${JSON.stringify(history)}${langInstruction(language)}`;

  const text = await complete({
    system: CASE_SIM_SYSTEM,
    turns: [{ role: 'user', text: prompt }],
    json: true,
    temperature: 0.6,
    maxTokens: 1500,
  });

  const parsed = parseJson<CaseSimResponse>(text);
  if (!parsed || !Array.isArray(parsed.choices)) {
    throw new Error('The model did not return a valid scenario.');
  }
  return {
    scenario_status: parsed.scenario_status || '',
    authority_says: parsed.authority_says || '',
    choices: parsed.choices.slice(0, 3),
    legal_insight: parsed.legal_insight || '',
  };
};
