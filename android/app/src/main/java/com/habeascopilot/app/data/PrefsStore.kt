package com.habeascopilot.app.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

class PrefsStore(context: Context) {
    private val prefs = context.getSharedPreferences("habeas_copilot_prefs", Context.MODE_PRIVATE)

    // User preferences and memory are written with commit() so they reach disk
    // before any network test or provider save starts.
    fun loadUserPrefs(): UserPreferences {
        val raw = prefs.getString(KEY_USER_PREFS, null) ?: return UserPreferences()
        return try {
            val o = JSONObject(raw)
            UserPreferences(
                displayName = o.str("displayName"),
                state = o.str("state"),
                role = o.str("role"),
                language = o.str("language", "en").ifBlank { "en" },
                memoryNotes = o.str("memoryNotes")
            )
        } catch (_: Exception) {
            UserPreferences()
        }
    }

    fun saveUserPrefs(value: UserPreferences) {
        val o = JSONObject()
            .put("displayName", value.displayName)
            .put("state", value.state)
            .put("role", value.role)
            .put("language", value.language)
            .put("memoryNotes", value.memoryNotes)
        prefs.edit().putString(KEY_USER_PREFS, o.toString()).commit()
    }

    fun loadProviders(): List<ProviderConfig> {
        val defaults = Providers.builtins()
        val raw = prefs.getString(KEY_PROVIDERS, null)
        if (raw.isNullOrBlank()) return defaults
        val saved = try {
            val arr = JSONArray(raw)
            (0 until arr.length()).mapNotNull { index ->
                arr.optJSONObject(index)?.let { providerFromJson(it) }
            }
        } catch (_: Exception) {
            emptyList()
        }
        if (saved.isEmpty()) return defaults
        val byId = saved.associateBy { it.id }
        val builtinList = defaults.map { d -> byId[d.id] ?: d }
        val customList = saved.filter { it.isCustom && !Providers.BUILTIN_IDS.contains(it.id) }
        return builtinList + customList
    }

    fun saveProviders(value: List<ProviderConfig>) {
        val arr = JSONArray()
        value.forEach { arr.put(providerToJson(it)) }
        prefs.edit().putString(KEY_PROVIDERS, arr.toString()).commit()
    }

    fun loadActiveProviderId(): String =
        prefs.getString(KEY_ACTIVE_PROVIDER, null) ?: "openai"

    fun saveActiveProviderId(id: String) {
        prefs.edit().putString(KEY_ACTIVE_PROVIDER, id).commit()
    }

    fun loadDrafts(): List<PetitionDraft> {
        val raw = prefs.getString(KEY_DRAFTS, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).mapNotNull { index ->
                val o = arr.optJSONObject(index) ?: return@mapNotNull null
                val f = o.optJSONObject("form") ?: JSONObject()
                PetitionDraft(
                    id = o.str("id"),
                    name = o.str("name"),
                    timestamp = o.optLong("timestamp"),
                    form = PetitionForm(
                        petitioner = f.str("petitioner"),
                        respondent = f.str("respondent"),
                        convictionCourt = f.str("convictionCourt"),
                        caseNumber = f.str("caseNumber"),
                        sentence = f.str("sentence"),
                        custodyDate = f.str("custodyDate"),
                        grounds = f.str("grounds"),
                        stateRemedies = f.str("stateRemedies"),
                        timeliness = f.str("timeliness"),
                        evidence = f.str("evidence")
                    ),
                    content = o.str("content")
                )
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun saveDrafts(value: List<PetitionDraft>) {
        val arr = JSONArray()
        value.forEach { d ->
            val f = JSONObject()
                .put("petitioner", d.form.petitioner)
                .put("respondent", d.form.respondent)
                .put("convictionCourt", d.form.convictionCourt)
                .put("caseNumber", d.form.caseNumber)
                .put("sentence", d.form.sentence)
                .put("custodyDate", d.form.custodyDate)
                .put("grounds", d.form.grounds)
                .put("stateRemedies", d.form.stateRemedies)
                .put("timeliness", d.form.timeliness)
                .put("evidence", d.form.evidence)
            arr.put(
                JSONObject()
                    .put("id", d.id)
                    .put("name", d.name)
                    .put("timestamp", d.timestamp)
                    .put("form", f)
                    .put("content", d.content)
            )
        }
        prefs.edit().putString(KEY_DRAFTS, arr.toString()).commit()
    }

    private fun providerToJson(p: ProviderConfig): JSONObject {
        val endpoints = JSONArray()
        p.endpoints.forEach { e ->
            endpoints.put(
                JSONObject()
                    .put("task", e.task)
                    .put("label", e.label)
                    .put("path", e.path)
                    .put("method", e.method)
                    .put("format", e.format)
                    .put("model", e.model)
                    .put("enabled", e.enabled)
                    .put("bodyTemplate", e.bodyTemplate)
            )
        }
        return JSONObject()
            .put("id", p.id)
            .put("name", p.name)
            .put("isCustom", p.isCustom)
            .put("adapter", p.adapter)
            .put("baseUrl", p.baseUrl)
            .put("apiKey", p.apiKey)
            .put("authHeader", p.authHeader)
            .put("authPrefix", p.authPrefix)
            .put("modelsPath", p.modelsPath)
            .put("modelsMethod", p.modelsMethod)
            .put("chatPath", p.chatPath)
            .put("chatMethod", p.chatMethod)
            .put("extraHeaders", p.extraHeaders)
            .put("keyUrl", p.keyUrl)
            .put("allModels", JSONArray(p.allModels))
            .put("selectedModels", JSONArray(p.selectedModels))
            .put("primaryModel", p.primaryModel)
            .put("endpoints", endpoints)
            .put("lastTestedAt", p.lastTestedAt)
            .put("lastTestMessage", p.lastTestMessage)
    }

    private fun providerFromJson(o: JSONObject): ProviderConfig {
        val endpoints = mutableListOf<EndpointConfig>()
        val eArr = o.optJSONArray("endpoints")
        if (eArr != null) {
            for (i in 0 until eArr.length()) {
                val e = eArr.optJSONObject(i) ?: continue
                endpoints.add(
                    EndpointConfig(
                        task = e.str("task", "custom"),
                        label = e.str("label", "Endpoint"),
                        path = e.str("path"),
                        method = e.str("method", "POST"),
                        format = e.str("format", "openai_json"),
                        model = e.str("model"),
                        enabled = e.optBoolean("enabled", true),
                        bodyTemplate = e.str("bodyTemplate")
                    )
                )
            }
        }
        return ProviderConfig(
            id = o.str("id"),
            name = o.str("name", "Provider"),
            isCustom = o.optBoolean("isCustom", false),
            adapter = o.str("adapter", Providers.ADAPTER_OPENAI).ifBlank { Providers.ADAPTER_OPENAI },
            baseUrl = o.str("baseUrl"),
            apiKey = o.str("apiKey"),
            authHeader = o.str("authHeader", "Authorization").ifBlank { "Authorization" },
            authPrefix = o.str("authPrefix", "Bearer "),
            modelsPath = o.str("modelsPath", "/models").ifBlank { "/models" },
            modelsMethod = o.str("modelsMethod", "GET").ifBlank { "GET" },
            chatPath = o.str("chatPath", "/chat/completions").ifBlank { "/chat/completions" },
            chatMethod = o.str("chatMethod", "POST").ifBlank { "POST" },
            extraHeaders = o.str("extraHeaders"),
            keyUrl = o.str("keyUrl"),
            allModels = o.optJSONArray("allModels").toStringList(),
            selectedModels = o.optJSONArray("selectedModels").toStringList(),
            primaryModel = o.str("primaryModel"),
            endpoints = if (endpoints.isEmpty()) Providers.defaultEndpoints() else endpoints,
            lastTestedAt = o.optLong("lastTestedAt"),
            lastTestMessage = o.str("lastTestMessage")
        )
    }

    private fun JSONObject.str(key: String, fallback: String = ""): String {
        if (!has(key) || isNull(key)) return fallback
        return optString(key, fallback)
    }

    private fun JSONArray?.toStringList(): List<String> {
        if (this == null) return emptyList()
        val out = mutableListOf<String>()
        for (i in 0 until length()) {
            val v = optString(i)
            if (v.isNotBlank()) out.add(v)
        }
        return out
    }

    companion object {
        private const val KEY_USER_PREFS = "user_prefs_v1"
        private const val KEY_PROVIDERS = "providers_v1"
        private const val KEY_ACTIVE_PROVIDER = "active_provider_v1"
        private const val KEY_DRAFTS = "petition_drafts_v1"
    }
}
