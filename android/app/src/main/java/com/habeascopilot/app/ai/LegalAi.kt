package com.habeascopilot.app.ai

import com.habeascopilot.app.data.AppState
import com.habeascopilot.app.data.PetitionForm
import com.habeascopilot.app.data.ProviderConfig
import com.habeascopilot.app.data.UserPreferences
import com.habeascopilot.app.network.AiClient
import com.habeascopilot.app.network.AiException
import com.habeascopilot.app.network.ChatTurn
import org.json.JSONArray
import org.json.JSONObject

data class AgentChatMessage(
    val id: String,
    val role: String,
    val text: String,
    val action: String? = null
)

data class AgentResponse(
    val intent: String,
    val confidence: String,
    val requiredFields: List<String>,
    val responseText: String,
    val action: String
)

data class CaseSimResult(
    val scenarioStatus: String,
    val authoritySays: String,
    val choices: List<String>,
    val legalInsight: String
)

object LegalAi {
    private val VALID_ACTIONS = setOf(
        "draftPetition",
        "draftDemandLetter",
        "summarizeCase",
        "analyzeDocument",
        "offenceChecker",
        "dictionaryLookup",
        "timelineInfo",
        "rightsInfo",
        "caseSim",
        "generalAnswer"
    )

    private const val SYSTEM_INSTRUCTION = """You are "Habeas Copilot", an assistant for U.S. criminal law and federal habeas corpus practice under 28 U.S.C. § 2254.

Scope and rules:
- Use U.S. law only: the U.S. Constitution (Fourth, Fifth, Sixth, Eighth and Fourteenth Amendments), federal statutes (18 U.S.C., 21 U.S.C., 28 U.S.C. §§ 2241, 2244, 2254, 2255, 42 U.S.C. § 1983), the Federal Rules of Criminal Procedure, the Federal Rules of Evidence, the U.S. Sentencing Guidelines, and the criminal code of the named state.
- Never apply Indian law (IPC, BNS, CrPC, BNSS). Do not cite them.
- For § 2254 answers, check these points in order: custody under the judgment, a final state court judgment, exhaustion of state remedies (28 U.S.C. § 2254(b)(1)), procedural default and cause and prejudice (Wainwright v. Sykes; Martinez v. Ryan; Trevino v. Thaler), the one-year limitation period in 28 U.S.C. § 2244(d), and the deferential review standard in § 2254(d)(1) ("contrary to, or an unreasonable application of, clearly established Federal law") with the § 2254(e)(1) presumption of correctness.
- Cite the statute or case by name when you state a rule. If the answer depends on the state, say so and name the state you assume.
- Give short practical steps for a pro se prisoner: which form to file, which court, which deadline, what to attach.
- End every answer with this disclaimer: "This is legal information, not legal advice. Deadlines are strict and can end a case. A licensed attorney must review your documents."
"""

    private const val AGENT_SYSTEM_INSTRUCTION = """You are "Habeas Copilot Agent", a U.S. criminal and habeas corpus intake agent.

Your job:
1. Detect the user's intent and map it to one action:
   - Draft a 28 U.S.C. § 2254 habeas petition or a 28 U.S.C. § 2255 motion -> action: "draftPetition"
   - Draft a demand letter, records request or evidence preservation letter -> action: "draftDemandLetter"
   - Summarize a case, record or order -> action: "summarizeCase"
   - Analyze an uploaded document -> action: "analyzeDocument"
   - Classify an offence (felony or misdemeanor, possible statute, bail) -> action: "offenceChecker"
   - Explain a legal term -> action: "dictionaryLookup"
   - Explain court procedure or deadlines -> action: "timelineInfo"
   - Explain rights (Miranda, counsel, speedy trial, search) -> action: "rightsInfo"
   - Run a practice scenario (police stop, plea offer, revocation hearing) -> action: "caseSim"
   - Any other U.S. legal question -> action: "generalAnswer"

2. PETITION INTAKE MODE (CRITICAL):
   If the user wants a § 2254 petition (action "draftPetition"), collect these facts ONE AT A TIME and confirm each answer:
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

3. Never apply Indian law (IPC, BNS, CrPC). Use U.S. law only. Cite statutes and cases by name.

4. Return JSON ONLY, in this shape:
{
  "intent": "string",
  "confidence": "high/medium/low",
  "required_fields": ["field you are asking about now"],
  "response_text": "the reply the user sees",
  "action": "one action from the list in rule 1",
  "data": { "collected_petition_fields": {} }
}
"""

    private const val CASE_SIM_SYSTEM = """You are "Due Process Sim", an interactive U.S. criminal procedure training engine.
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
}
"""

    private fun langInstruction(language: String): String =
        if (language == "es") " Reply in Spanish. Keep statute names, case names and section numbers in English. Keep all JSON keys in English."
        else " Reply in English."

    private fun memoryContext(prefs: UserPreferences): String {
        val parts = mutableListOf<String>()
        if (prefs.displayName.isNotBlank()) parts.add("Name: ${prefs.displayName}")
        if (prefs.state.isNotBlank()) parts.add("State or jurisdiction: ${prefs.state}")
        if (prefs.role.isNotBlank()) parts.add("Role: ${prefs.role}")
        if (prefs.memoryNotes.isNotBlank()) parts.add("Saved notes and memory: ${prefs.memoryNotes}")
        if (parts.isEmpty()) return ""
        return "\n\nUser profile and saved memory (use only when relevant):\n" + parts.joinToString("\n")
    }

    private suspend fun completeDefault(
        state: AppState,
        system: String,
        turns: List<ChatTurn>,
        json: Boolean = false,
        temperature: Double = 0.3,
        maxTokens: Int = 4096
    ): String {
        val provider: ProviderConfig = state.activeProvider()
        val model = provider.primaryModel.trim().ifBlank { provider.selectedModels.firstOrNull()?.trim().orEmpty() }
        if (provider.apiKey.isBlank()) {
            throw AiException("No API key for ${provider.name}. Open AI Providers settings, add your key, and save it.")
        }
        if (model.isBlank()) {
            throw AiException("No model selected for ${provider.name}. Open AI Providers settings, save your key, fetch all models, and select a model.")
        }
        return AiClient.complete(provider, model, system, turns, json, temperature, maxTokens)
    }

    private fun fullSystem(state: AppState, base: String, language: String): String =
        base + langInstruction(language) + memoryContext(state.prefs)

    suspend fun agentChat(
        state: AppState,
        messages: List<AgentChatMessage>,
        language: String
    ): AgentResponse {
        val turns = messages
            .filter { it.text.isNotBlank() }
            .map { ChatTurn(role = if (it.role == "model") "assistant" else "user", text = it.text) }
            .dropWhile { it.role == "assistant" }
        val text = completeDefault(
            state = state,
            system = fullSystem(state, AGENT_SYSTEM_INSTRUCTION, language),
            turns = turns,
            json = true,
            temperature = 0.2,
            maxTokens = 2048
        )
        val parsed = parseJsonObject(text)
        if (parsed == null) {
            return AgentResponse(
                intent = "general",
                confidence = "low",
                requiredFields = emptyList(),
                responseText = text,
                action = "generalAnswer"
            )
        }
        val rawAction = parsed.optString("action")
        val action = if (VALID_ACTIONS.contains(rawAction)) rawAction else "generalAnswer"
        val fields = mutableListOf<String>()
        parsed.optJSONArray("required_fields")?.let { arr ->
            for (i in 0 until arr.length()) {
                val field = arr.optString(i)
                if (field.isNotBlank()) fields.add(field)
            }
        }
        return AgentResponse(
            intent = parsed.optString("intent", "general").ifBlank { "general" },
            confidence = parsed.optString("confidence", "medium").ifBlank { "medium" },
            requiredFields = fields,
            responseText = parsed.optString("response_text").ifBlank { text },
            action = action
        )
    }

    suspend fun generateLegalResponse(state: AppState, prompt: String, language: String = "en"): String =
        completeDefault(
            state = state,
            system = fullSystem(state, SYSTEM_INSTRUCTION, language),
            turns = listOf(ChatTurn("user", prompt)),
            temperature = 0.3,
            maxTokens = 4096
        )

    suspend fun analyzeDocument(
        state: AppState,
        imageMime: String?,
        imageBase64: String?,
        pdfText: String,
        fileName: String,
        language: String
    ): String {
        val prompt = buildString {
            append("Analyze this U.S. criminal or habeas record for a prisoner and counsel. File name: $fileName.")
            append("\nReturn: 1) summary, 2) claims or charges, 3) procedural history and dates, ")
            append("4) habeas issues (exhaustion, procedural default, timeliness, § 2254(d) deference), ")
            append("5) risks, 6) next steps with deadlines.")
            if (pdfText.isNotBlank()) {
                append("\n\nExtracted document text:\n")
                append(pdfText.take(60000))
            }
        }
        return completeDefault(
            state = state,
            system =
                SYSTEM_INSTRUCTION +
                    "\nAnalyze the attached document and give the structured analysis." +
                    langInstruction(language) +
                    memoryContext(state.prefs),
            turns = listOf(
                ChatTurn(
                    role = "user",
                    text = prompt,
                    imageMime = imageMime,
                    imageBase64 = imageBase64
                )
            ),
            temperature = 0.2,
            maxTokens = 4096
        )
    }

    suspend fun draftPetition(state: AppState, data: PetitionForm, language: String): String {
        val prompt = """Draft a 28 U.S.C. § 2254 petition for a writ of habeas corpus for a state prisoner, ready for typing on the court form.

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

Include: caption and venue under 28 U.S.C. § 2241(d); parties; custody statement; procedural history; statement of exhausted state remedies; timeliness and tolling; each ground stated separately with the constitutional right violated, the state court ruling, and why it is "contrary to, or an unreasonable application of, clearly established Federal law" under § 2254(d)(1); request for an evidentiary hearing under § 2254(e)(2); request for counsel; prayer for relief; verification and signature block with the § 2254 rule 2(c) declaration. Add a short list of deadlines and a note that a licensed attorney must review the draft."""
        return completeDefault(
            state = state,
            system = fullSystem(state, SYSTEM_INSTRUCTION, language),
            turns = listOf(ChatTurn("user", prompt)),
            temperature = 0.2,
            maxTokens = 6000
        )
    }

    suspend fun draftDemandLetter(state: AppState, type: String, details: String, language: String): String {
        val prompt = """Draft a formal U.S. letter of type "$type" for this matter: $details.
Include: sender and recipient blocks, date, subject line, facts, legal basis (cite the U.S. statute, rule or contract clause), the specific action demanded, the deadline, and the consequence of non-compliance. Keep the tone professional and factual. Note that this is a draft for attorney review."""
        return completeDefault(
            state = state,
            system = fullSystem(state, SYSTEM_INSTRUCTION, language),
            turns = listOf(ChatTurn("user", prompt)),
            temperature = 0.3,
            maxTokens = 4096
        )
    }

    suspend fun lawFinder(state: AppState, incident: String, language: String): String {
        val prompt = """Analyze this situation under U.S. criminal law: "$incident".
Return: 1) possible offences with the exact statute and section (federal and the likely state code); 2) felony or misdemeanor and the maximum punishment; 3) elements the prosecutor must prove; 4) likely defences and motions (suppression under the Fourth Amendment, Miranda, statute of limitations); 5) the habeas issues that would matter after conviction; 6) practical next steps."""
        return generateLegalResponse(state, prompt, language)
    }

    suspend fun timeline(state: AppState, caseType: String, language: String): String {
        val prompt = """Give the procedural timeline for: "$caseType" in the U.S. system.
Include each stage with typical time limits: arrest, initial appearance, bail or detention hearing, preliminary hearing or indictment, arraignment, discovery, motions, plea or trial, sentencing, direct appeal, state post-conviction review, and a 28 U.S.C. § 2254 petition with the 28 U.S.C. § 2244(d) one-year deadline. Name the rule or statute for each deadline."""
        return generateLegalResponse(state, prompt, language)
    }

    suspend fun caseSummary(state: AppState, record: String, language: String): String {
        val prompt = """Summarize this U.S. criminal or habeas record. Identify the charges, the conviction, the sentence, each ruling and its date, the arguments raised and rejected, the state remedies used, the § 2244(d) deadline, and the strongest grounds for federal habeas relief:

$record"""
        return generateLegalResponse(state, prompt, language)
    }

    suspend fun runCaseSim(
        state: AppState,
        scenario: String,
        userChoice: String?,
        history: List<Pair<String, String>>,
        language: String
    ): CaseSimResult {
        val historyJson = JSONArray()
        history.forEach { (role, text) ->
            historyJson.put(JSONObject().put("role", role).put("text", text))
        }
        val prompt = """CURRENT SCENARIO: $scenario
USER PREVIOUS CHOICE: ${userChoice ?: "None (starting)"}
HISTORY: $historyJson${langInstruction(language)}"""
        val text = completeDefault(
            state = state,
            system = CASE_SIM_SYSTEM,
            turns = listOf(ChatTurn("user", prompt)),
            json = true,
            temperature = 0.6,
            maxTokens = 1500
        )
        val parsed = parseJsonObject(text) ?: throw AiException("The model did not return a valid scenario.")
        val choices = mutableListOf<String>()
        parsed.optJSONArray("choices")?.let { arr ->
            for (i in 0 until minOf(arr.length(), 3)) {
                val choice = arr.optString(i)
                if (choice.isNotBlank()) choices.add(choice)
            }
        }
        if (choices.isEmpty()) throw AiException("The model did not return valid choices.")
        return CaseSimResult(
            scenarioStatus = parsed.optString("scenario_status"),
            authoritySays = parsed.optString("authority_says"),
            choices = choices,
            legalInsight = parsed.optString("legal_insight")
        )
    }

    private fun parseJsonObject(raw: String): JSONObject? {
        val cleaned = raw.trim()
            .removePrefix("```json")
            .removePrefix("```JSON")
            .removePrefix("```")
            .removeSuffix("```")
            .trim()
        try {
            return JSONObject(cleaned)
        } catch (_: Exception) {
            val start = cleaned.indexOf('{')
            val end = cleaned.lastIndexOf('}')
            if (start >= 0 && end > start) {
                try {
                    return JSONObject(cleaned.substring(start, end + 1))
                } catch (_: Exception) {
                    return null
                }
            }
            return null
        }
    }
}
