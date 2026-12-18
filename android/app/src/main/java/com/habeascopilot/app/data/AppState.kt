package com.habeascopilot.app.data

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

class AppState(context: Context) {
    private val store = PrefsStore(context.applicationContext)

    var prefs by mutableStateOf(store.loadUserPrefs())
        private set

    var providers by mutableStateOf(store.loadProviders())
        private set

    var activeProviderId by mutableStateOf(store.loadActiveProviderId())
        private set

    var drafts by mutableStateOf(store.loadDrafts())
        private set

    fun updatePrefs(value: UserPreferences) {
        // Save first: preferences and memory go to disk before anything else.
        prefs = value
        store.saveUserPrefs(value)
    }

    fun saveProvider(config: ProviderConfig) {
        providers = providers.map { if (it.id == config.id) config else it }
        store.saveProviders(providers)
    }

    fun addCustomProvider(): ProviderConfig {
        val customIndex = providers.count { it.isCustom } + 1
        val created = Providers.newCustom(customIndex)
        providers = providers + created
        store.saveProviders(providers)
        return created
    }

    fun deleteCustomProvider(id: String) {
        if (Providers.BUILTIN_IDS.contains(id)) return
        val remaining = providers.filterNot { it.id == id }
        providers = remaining
        store.saveProviders(providers)
        if (activeProviderId == id) {
            val replacement = remaining.firstOrNull { it.apiKey.isNotBlank() && it.primaryModel.isNotBlank() }?.id
                ?: remaining.firstOrNull()?.id
                ?: "openai"
            activeProviderId = replacement
            store.saveActiveProviderId(replacement)
        }
    }

    fun setActiveProvider(id: String) {
        activeProviderId = id
        store.saveActiveProviderId(id)
    }

    fun getProvider(id: String): ProviderConfig =
        providers.firstOrNull { it.id == id } ?: providers.first()

    fun activeProvider(): ProviderConfig =
        providers.firstOrNull { it.id == activeProviderId } ?: providers.first()

    fun hasUsableProvider(): Boolean {
        val p = activeProvider()
        return p.apiKey.isNotBlank() && (p.primaryModel.isNotBlank() || p.selectedModels.isNotEmpty())
    }

    fun addDraft(draft: PetitionDraft) {
        drafts = listOf(draft) + drafts
        store.saveDrafts(drafts)
    }

    fun deleteDraft(id: String) {
        drafts = drafts.filterNot { it.id == id }
        store.saveDrafts(drafts)
    }
}
