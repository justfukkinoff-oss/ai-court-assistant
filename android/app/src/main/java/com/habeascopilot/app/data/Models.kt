package com.habeascopilot.app.data

data class UserPreferences(
    val displayName: String = "",
    val state: String = "",
    val role: String = "",
    val language: String = "en",
    val memoryNotes: String = ""
)

data class EndpointConfig(
    val task: String,
    val label: String,
    val path: String,
    val method: String = "POST",
    val format: String = "openai_json",
    val model: String = "",
    val enabled: Boolean = true,
    val bodyTemplate: String = ""
)

data class ProviderConfig(
    val id: String,
    val name: String,
    val isCustom: Boolean = false,
    val adapter: String = "openai",
    val baseUrl: String = "",
    val apiKey: String = "",
    val authHeader: String = "Authorization",
    val authPrefix: String = "Bearer ",
    val modelsPath: String = "/models",
    val modelsMethod: String = "GET",
    val chatPath: String = "/chat/completions",
    val chatMethod: String = "POST",
    val extraHeaders: String = "",
    val keyUrl: String = "",
    val allModels: List<String> = emptyList(),
    val selectedModels: List<String> = emptyList(),
    val primaryModel: String = "",
    val endpoints: List<EndpointConfig> = emptyList(),
    val lastTestedAt: Long = 0L,
    val lastTestMessage: String = ""
)

data class PetitionForm(
    val petitioner: String = "",
    val respondent: String = "",
    val convictionCourt: String = "",
    val caseNumber: String = "",
    val sentence: String = "",
    val custodyDate: String = "",
    val grounds: String = "",
    val stateRemedies: String = "",
    val timeliness: String = "",
    val evidence: String = ""
)

data class PetitionDraft(
    val id: String,
    val name: String,
    val timestamp: Long,
    val form: PetitionForm,
    val content: String
)
