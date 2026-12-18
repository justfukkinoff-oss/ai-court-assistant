package com.habeascopilot.app.ui.screens

import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.habeascopilot.app.data.AppState
import com.habeascopilot.app.data.EndpointConfig
import com.habeascopilot.app.data.ProviderConfig
import com.habeascopilot.app.data.Providers
import com.habeascopilot.app.network.AiClient
import com.habeascopilot.app.network.ChatTurn
import com.habeascopilot.app.ui.AppBlue
import com.habeascopilot.app.ui.AppBorder
import com.habeascopilot.app.ui.AppButton
import com.habeascopilot.app.ui.AppCard
import com.habeascopilot.app.ui.AppGreen
import com.habeascopilot.app.ui.AppMuted
import com.habeascopilot.app.ui.AppSecondaryButton
import com.habeascopilot.app.ui.AppText
import com.habeascopilot.app.ui.AppYellow
import com.habeascopilot.app.ui.AppTextField
import com.habeascopilot.app.ui.ErrorBanner
import com.habeascopilot.app.ui.InfoBanner
import com.habeascopilot.app.ui.LoadingRow
import com.habeascopilot.app.ui.MultiSelectModelsDialog
import com.habeascopilot.app.ui.ScreenHeader
import com.habeascopilot.app.ui.SectionTitle
import com.habeascopilot.app.ui.SimpleDropdown
import com.habeascopilot.app.ui.SingleSelectModelDialog
import com.habeascopilot.app.ui.SuccessBanner
import com.habeascopilot.app.util.openUrl
import kotlinx.coroutines.launch

private val HTTP_METHODS = listOf("GET", "POST", "PUT", "PATCH", "DELETE")
private val FORMAT_OPTIONS = listOf(
    "openai_json" to "OpenAI JSON",
    "raw_json" to "Raw JSON template",
    "multipart" to "Multipart form",
    "form" to "Form URL encoded",
    "query" to "Query params",
    "none" to "No body"
)
private val FORMAT_LABELS = FORMAT_OPTIONS.map { it.second }

@Composable
fun SettingsScreen(state: AppState, onBack: () -> Unit) {
    var selectedId by remember { mutableStateOf(state.activeProviderId) }
    if (state.providers.none { it.id == selectedId }) {
        selectedId = state.activeProviderId
    }
    val selectedConfig = state.getProvider(selectedId)
    var draft by remember(selectedId) { mutableStateOf(selectedConfig) }
    val scroll = rememberScrollState()

    Column(Modifier.fillMaxSize()) {
        ScreenHeader(
            title = "AI Providers",
            subtitle = "BYOK · preferences saved on this device first",
            onBack = onBack
        )
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(scroll)
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            MemoryCard(state)

            SectionTitle("Providers")
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                state.providers.forEach { provider ->
                    val isSelected = provider.id == selectedId
                    Surface(
                        color = if (isSelected) AppBlue else AppCard,
                        shape = RoundedCornerShape(20.dp),
                        modifier = Modifier
                            .border(1.dp, if (isSelected) AppBlue else AppBorder, RoundedCornerShape(20.dp))
                            .clickable {
                                if (draft.id == selectedId) {
                                    state.saveProvider(draft)
                                }
                                selectedId = provider.id
                            }
                    ) {
                        val activeMark = if (provider.id == state.activeProviderId) " • active" else ""
                        Text(
                            text = provider.name + activeMark,
                            color = if (isSelected) Color.White else AppText,
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                        )
                    }
                }
            }
            TextButton(
                onClick = {
                    if (draft.id == selectedId) state.saveProvider(draft)
                    val created = state.addCustomProvider()
                    selectedId = created.id
                }
            ) {
                Text("+ Add custom provider (OpenAI style)", color = AppBlue)
            }

            key(draft.id) {
                ProviderEditor(
                    state = state,
                    draft = draft,
                    onDraftChange = { updated -> draft = updated },
                    onDeleted = {
                        selectedId = state.activeProviderId
                    }
                )
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}

@Composable
private fun MemoryCard(state: AppState) {
    val prefs = state.prefs
    Surface(
        color = AppCard,
        shape = RoundedCornerShape(12.dp),
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, AppBorder, RoundedCornerShape(12.dp))
    ) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                SectionTitle("Profile & memory", Modifier.weight(1f))
                Text("Saved first", color = AppGreen, style = MaterialTheme.typography.labelSmall)
            }
            Text(
                "These values are written to this device before any key save or network test. The AI uses them when relevant.",
                style = MaterialTheme.typography.bodySmall,
                color = AppMuted
            )
            AppTextField(
                value = prefs.displayName,
                onValueChange = { state.updatePrefs(prefs.copy(displayName = it)) },
                label = "Name or display name"
            )
            AppTextField(
                value = prefs.state,
                onValueChange = { state.updatePrefs(prefs.copy(state = it)) },
                label = "State / jurisdiction"
            )
            val roles = listOf("Not set", "Defendant / accused", "Incarcerated / petitioner", "Family member", "Attorney / paralegal", "Other")
            SimpleDropdown(
                label = "Role",
                selected = prefs.role.ifBlank { "Not set" },
                options = roles,
                onSelect = { value ->
                    state.updatePrefs(prefs.copy(role = if (value == "Not set") "" else value))
                }
            )
            AppTextField(
                value = prefs.memoryNotes,
                onValueChange = { state.updatePrefs(prefs.copy(memoryNotes = it)) },
                label = "Memory and notes",
                placeholder = "Case facts, court, deadlines, preferences to remember...",
                singleLine = false,
                minLines = 3
            )
            Text("Reply language", style = MaterialTheme.typography.labelMedium, color = AppMuted)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                PrefixChip("English", prefs.language == "en") {
                    state.updatePrefs(prefs.copy(language = "en"))
                }
                PrefixChip("Español", prefs.language == "es") {
                    state.updatePrefs(prefs.copy(language = "es"))
                }
            }
            Text(
                "Every change above is saved immediately to private app storage on this device.",
                style = MaterialTheme.typography.bodySmall,
                color = AppGreen
            )
        }
    }
}

@Composable
private fun PrefixChip(label: String, selected: Boolean, onClick: () -> Unit) {
    Surface(
        color = if (selected) AppBlue else AppCard,
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier
            .border(1.dp, if (selected) AppBlue else AppBorder, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
    ) {
        Text(
            text = label,
            color = if (selected) Color.White else AppText,
            style = MaterialTheme.typography.bodySmall,
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
        )
    }
}

@Composable
private fun ProviderEditor(
    state: AppState,
    draft: ProviderConfig,
    onDraftChange: (ProviderConfig) -> Unit,
    onDeleted: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var status by remember { mutableStateOf(draft.lastTestMessage) }
    var statusKind by remember { mutableStateOf<Int?>(null) }
    var fetching by remember { mutableStateOf(false) }
    var chatBusy by remember { mutableStateOf(false) }
    var chatResult by remember { mutableStateOf("") }
    var showKey by remember { mutableStateOf(false) }
    var showModels by remember { mutableStateOf(false) }
    var showPrimary by remember { mutableStateOf(false) }
    var showAdvanced by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }

    fun saveAndFetch() {
        val before = draft
        // Save the preferences, key and header first. Then test the key by
        // fetching the provider's full model list.
        state.saveProvider(before)
        if (before.baseUrl.isBlank()) {
            statusKind = 0
            status = "Base URL is required."
            return
        }
        if (before.apiKey.isBlank()) {
            statusKind = 0
            status = "API key is required."
            return
        }
        fetching = true
        statusKind = null
        status = "Saved. Testing key and fetching all models..."
        scope.launch {
            try {
                val list = AiClient.fetchAllModels(before)
                val validSelected = before.selectedModels.filter { list.contains(it) }
                val finalSelected = if (validSelected.isNotEmpty()) validSelected else list.take(1)
                val primary = if (finalSelected.contains(before.primaryModel)) {
                    before.primaryModel
                } else {
                    finalSelected.firstOrNull().orEmpty()
                }
                val updated = before.copy(
                    allModels = list,
                    selectedModels = finalSelected,
                    primaryModel = primary,
                    lastTestedAt = System.currentTimeMillis(),
                    lastTestMessage = "Key OK. ${list.size} models loaded."
                )
                state.saveProvider(updated)
                onDraftChange(updated)
                statusKind = 1
                status = updated.lastTestMessage
            } catch (e: Exception) {
                val message = "Key test failed: ${e.message ?: "Could not fetch models."}"
                val updated = before.copy(
                    lastTestedAt = System.currentTimeMillis(),
                    lastTestMessage = message
                )
                state.saveProvider(updated)
                onDraftChange(updated)
                statusKind = 0
                status = message
            } finally {
                fetching = false
            }
        }
    }

    fun saveOnly() {
        state.saveProvider(draft)
        statusKind = 1
        status = "Saved to this device."
    }

    fun testChat() {
        val config = draft
        val model = config.primaryModel.ifBlank { config.selectedModels.firstOrNull().orEmpty() }
        if (config.apiKey.isBlank()) {
            chatResult = "Failed: add and save an API key first."
            return
        }
        if (model.isBlank()) {
            chatResult = "Failed: save the key, fetch models and select a model first."
            return
        }
        state.saveProvider(config)
        chatBusy = true
        chatResult = ""
        scope.launch {
            try {
                val reply = AiClient.complete(
                    config = config,
                    model = model,
                    system = "You are a connection test. Reply with the single word OK.",
                    turns = listOf(ChatTurn("user", "Connection test.")),
                    temperature = 0.0,
                    maxTokens = 48
                )
                chatResult = "OK: ${reply.trim().take(160)}"
            } catch (e: Exception) {
                chatResult = "Failed: ${e.message ?: "request failed"}"
            } finally {
                chatBusy = false
            }
        }
    }

    Surface(
        color = AppCard,
        shape = RoundedCornerShape(12.dp),
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, if (draft.id == state.activeProviderId) AppBlue else AppBorder, RoundedCornerShape(12.dp))
    ) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(Modifier.weight(1f)) {
                    Text(draft.name, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = Color.White)
                    Text(
                        "${adapterLabel(draft.adapter)} · ${if (draft.isCustom) "Custom provider" else "Built-in provider"}",
                        style = MaterialTheme.typography.bodySmall,
                        color = AppMuted
                    )
                }
                if (draft.id == state.activeProviderId) {
                    Surface(color = AppBlue.copy(alpha = 0.2f), shape = RoundedCornerShape(16.dp)) {
                        Text(
                            "IN USE",
                            color = Color(0xFFBFDBFE),
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        )
                    }
                } else {
                    TextButton(onClick = {
                        state.saveProvider(draft)
                        state.setActiveProvider(draft.id)
                        statusKind = 1
                        status = "Saved. ${draft.name} is now the active provider."
                    }) {
                        Text("Use this provider", color = AppBlue)
                    }
                }
            }

            if (!draft.isCustom && draft.keyUrl.isNotBlank()) {
                TextButton(onClick = { openUrl(context, draft.keyUrl) }) {
                    Text("Get an API key from ${draft.name}", color = AppBlue)
                }
            }

            AppTextField(
                value = draft.baseUrl,
                onValueChange = { onDraftChange(draft.copy(baseUrl = it.trim())) },
                label = "Base URL",
                placeholder = "https://api.openai.com/v1"
            )

            AppTextField(
                value = draft.apiKey,
                onValueChange = { onDraftChange(draft.copy(apiKey = it)) },
                label = "API key",
                placeholder = "Paste your provider key",
                visualTransformation = if (showKey) VisualTransformation.None else PasswordVisualTransformation(),
                trailingIcon = {
                    IconButton(onClick = { showKey = !showKey }) {
                        Icon(
                            imageVector = if (showKey) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                            contentDescription = if (showKey) "Hide key" else "Show key",
                            tint = AppMuted
                        )
                    }
                }
            )

            Text("Authorization header", style = MaterialTheme.typography.labelLarge, color = AppText, fontWeight = FontWeight.Bold)
            Row(
                modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                val prefix = draft.authPrefix
                val scheme = prefix.trim()
                PrefixChip("Bearer ", prefix == "Bearer " || scheme == "Bearer") {
                    onDraftChange(draft.copy(authPrefix = "Bearer "))
                }
                PrefixChip("Token ", prefix == "Token " || scheme == "Token") {
                    onDraftChange(draft.copy(authPrefix = "Token "))
                }
                PrefixChip("Key only (no prefix)", prefix.isBlank()) {
                    onDraftChange(draft.copy(authPrefix = ""))
                }
            }
            AppTextField(
                value = draft.authHeader,
                onValueChange = { onDraftChange(draft.copy(authHeader = it)) },
                label = "Header name",
                placeholder = "Authorization"
            )
            AppTextField(
                value = draft.authPrefix,
                onValueChange = { onDraftChange(draft.copy(authPrefix = it)) },
                label = "Prefix / scheme (spaces matter)",
                placeholder = "Bearer "
            )
            Text(
                "Final header: ${draft.authHeader.trim().ifEmpty { "Authorization" }}: ${authPreview(draft)}",
                style = MaterialTheme.typography.bodySmall,
                color = AppMuted
            )

            InfoBanner(
                text = "Save writes the key and header to private app storage first. Then the app calls the models endpoint and loads ALL available models."
            )

            AppButton(
                text = if (fetching) "Testing key and fetching all models..." else "Save key & test key (fetch all models)",
                onClick = { saveAndFetch() },
                loading = fetching
            )

            if (status.isNotBlank()) {
                when (statusKind) {
                    1 -> SuccessBanner(status)
                    0 -> ErrorBanner(status)
                    else -> InfoBanner(status)
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                AppSecondaryButton(
                    text = if (chatBusy) "Testing..." else "Test chat",
                    onClick = { testChat() },
                    loading = chatBusy,
                    modifier = Modifier.weight(1f)
                )
                AppSecondaryButton(
                    text = "Save settings",
                    onClick = { saveOnly() },
                    modifier = Modifier.weight(1f)
                )
            }
            if (chatResult.isNotBlank()) {
                if (chatResult.startsWith("OK")) SuccessBanner(chatResult) else ErrorBanner(chatResult)
            }

            SectionTitle("Models")
            Text(
                "Fetched: ${draft.allModels.size} · Selected: ${draft.selectedModels.size}",
                style = MaterialTheme.typography.bodySmall,
                color = AppMuted
            )
            AppSecondaryButton(
                text = "Choose models (multi-select with search)",
                onClick = { showModels = true },
                enabled = draft.allModels.isNotEmpty() || draft.selectedModels.isNotEmpty()
            )
            Text(
                text = if (draft.selectedModels.isEmpty()) {
                    if (draft.allModels.isEmpty()) "No models yet. Save the key to fetch all available models."
                    else "No models selected. Open the multi-select list to choose models."
                } else {
                    draft.selectedModels.joinToString(", ")
                },
                style = MaterialTheme.typography.bodySmall,
                color = AppText
            )
            Text("Primary chat model", style = MaterialTheme.typography.labelMedium, color = AppMuted)
            OutlinedButton(
                onClick = { showPrimary = true },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = draft.primaryModel.ifBlank { "Select a chat model" },
                    color = if (draft.primaryModel.isBlank()) AppMuted else AppText,
                    modifier = Modifier.weight(1f),
                    maxLines = 1
                )
            }

            AppSecondaryButton(
                text = if (showAdvanced) "Hide advanced endpoints" else "Advanced: paths, methods, embeddings, images, custom",
                onClick = { showAdvanced = !showAdvanced }
            )

            if (showAdvanced) {
                SectionTitle("Request settings")
                AppTextField(
                    value = draft.modelsPath,
                    onValueChange = { onDraftChange(draft.copy(modelsPath = it)) },
                    label = "Models list path",
                    placeholder = "/models"
                )
                SimpleDropdown(
                    label = "Models method",
                    selected = draft.modelsMethod,
                    options = HTTP_METHODS,
                    onSelect = { onDraftChange(draft.copy(modelsMethod = it)) }
                )
                AppTextField(
                    value = draft.chatPath,
                    onValueChange = { onDraftChange(draft.copy(chatPath = it)) },
                    label = "Chat / completion path",
                    placeholder = "/chat/completions"
                )
                SimpleDropdown(
                    label = "Chat method",
                    selected = draft.chatMethod,
                    options = HTTP_METHODS,
                    onSelect = { onDraftChange(draft.copy(chatMethod = it)) }
                )
                AppTextField(
                    value = draft.extraHeaders,
                    onValueChange = { onDraftChange(draft.copy(extraHeaders = it)) },
                    label = "Extra headers (one per line: Header: value)",
                    placeholder = "anthropic-version: 2023-06-01",
                    singleLine = false,
                    minLines = 2
                )
                Text(
                    "Use {model} in a path when the endpoint needs the model in the URL. Full URLs override the base URL.",
                    style = MaterialTheme.typography.bodySmall,
                    color = AppMuted
                )

                SectionTitle("Task endpoints")
                Text(
                    "Add paths other than chat. Set GET/POST/PUT/PATCH/DELETE, the request format, a model for that task, and an optional body template using {{model}}, {{prompt}} or {{input}}.",
                    style = MaterialTheme.typography.bodySmall,
                    color = AppMuted
                )
                draft.endpoints.forEachIndexed { index, endpoint ->
                    key(draft.id, index, endpoint.task) {
                        EndpointEditor(
                            state = state,
                            draft = draft,
                            endpoint = endpoint,
                            onChange = { changed ->
                                val list = draft.endpoints.toMutableList()
                                if (index in list.indices) {
                                    list[index] = changed
                                    onDraftChange(draft.copy(endpoints = list))
                                }
                            },
                            onDelete = if (endpoint.task == "custom") {
                                {
                                    val list = draft.endpoints.toMutableList()
                                    if (index in list.indices) {
                                        list.removeAt(index)
                                        onDraftChange(draft.copy(endpoints = list))
                                    }
                                }
                            } else null
                        )
                    }
                }
                AppSecondaryButton(
                    text = "+ Add custom endpoint",
                    onClick = {
                        val newEndpoint = EndpointConfig(
                            task = "custom",
                            label = "Custom endpoint",
                            path = "/",
                            method = "POST",
                            format = "raw_json",
                            model = draft.primaryModel.ifBlank { draft.selectedModels.firstOrNull().orEmpty() },
                            enabled = true
                        )
                        onDraftChange(draft.copy(endpoints = draft.endpoints + newEndpoint))
                    }
                )
                AppButton(
                    text = "Save settings to this device",
                    onClick = { saveOnly() }
                )
            }

            if (draft.isCustom) {
                TextButton(
                    onClick = { confirmDelete = true },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Filled.Delete, contentDescription = null, tint = Color(0xFFF87171))
                    Spacer(Modifier.width(6.dp))
                    Text("Delete this custom provider", color = Color(0xFFF87171))
                }
            }
        }
    }

    if (showModels) {
        MultiSelectModelsDialog(
            title = "${draft.name} models",
            options = draft.allModels.ifEmpty { draft.selectedModels },
            selected = draft.selectedModels,
            onDismiss = { showModels = false },
            onApply = { chosen ->
                showModels = false
                val primary = if (chosen.contains(draft.primaryModel)) draft.primaryModel else chosen.firstOrNull().orEmpty()
                val updated = draft.copy(selectedModels = chosen, primaryModel = primary)
                state.saveProvider(updated)
                onDraftChange(updated)
                statusKind = 1
                status = "Model selection saved."
            }
        )
    }

    if (showPrimary) {
        SingleSelectModelDialog(
            title = "Primary chat model",
            options = draft.selectedModels.ifEmpty { draft.allModels },
            selected = draft.primaryModel,
            onDismiss = { showPrimary = false },
            onSelect = { model ->
                showPrimary = false
                val selectedModels = if (draft.selectedModels.contains(model) || draft.selectedModels.isEmpty()) {
                    draft.selectedModels
                } else {
                    draft.selectedModels + model
                }
                val withModel = if (draft.selectedModels.isEmpty()) listOf(model) else draft.selectedModels
                val updated = draft.copy(primaryModel = model, selectedModels = if (model in withModel) withModel else withModel + model)
                state.saveProvider(updated)
                onDraftChange(updated)
                statusKind = 1
                status = "Primary model saved."
            }
        )
    }

    if (confirmDelete) {
        AlertDialog(
            onDismissRequest = { confirmDelete = false },
            title = { Text("Delete custom provider?") },
            text = { Text("This removes the saved key, model list and endpoints for ${draft.name}.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmDelete = false
                    state.deleteCustomProvider(draft.id)
                    onDeleted()
                }) {
                    Text("Delete", color = Color(0xFFF87171))
                }
            },
            dismissButton = {
                TextButton(onClick = { confirmDelete = false }) { Text("Cancel") }
            }
        )
    }
}

@Composable
private fun EndpointEditor(
    state: AppState,
    draft: ProviderConfig,
    endpoint: EndpointConfig,
    onChange: (EndpointConfig) -> Unit,
    onDelete: (() -> Unit)?
) {
    val scope = rememberCoroutineScope()
    var showModelPicker by remember { mutableStateOf(false) }
    var testing by remember { mutableStateOf(false) }
    var testResult by remember { mutableStateOf("") }
    var testOk by remember { mutableStateOf(true) }

    Surface(
        color = Color(0xFF172033),
        shape = RoundedCornerShape(10.dp),
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, AppBorder, RoundedCornerShape(10.dp))
    ) {
        Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Switch(
                    checked = endpoint.enabled,
                    onCheckedChange = { onChange(endpoint.copy(enabled = it)) }
                )
                Spacer(Modifier.width(8.dp))
                Text(
                    text = endpoint.label,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                    modifier = Modifier.weight(1f)
                )
                if (onDelete != null) {
                    TextButton(onClick = onDelete) { Text("Remove", color = Color(0xFFF87171)) }
                }
            }
            if (endpoint.task == "custom") {
                AppTextField(
                    value = endpoint.label,
                    onValueChange = { onChange(endpoint.copy(label = it)) },
                    label = "Endpoint name"
                )
            }
            AppTextField(
                value = endpoint.path,
                onValueChange = { onChange(endpoint.copy(path = it)) },
                label = "Path or full URL",
                placeholder = "/embeddings"
            )
            SimpleDropdown(
                label = "HTTP method",
                selected = endpoint.method,
                options = HTTP_METHODS,
                onSelect = { onChange(endpoint.copy(method = it)) }
            )
            SimpleDropdown(
                label = "Request format",
                selected = formatLabel(endpoint.format),
                options = FORMAT_LABELS,
                onSelect = { label ->
                    val key = FORMAT_OPTIONS.firstOrNull { it.second == label }?.first ?: "openai_json"
                    onChange(endpoint.copy(format = key))
                }
            )
            Text("Task model", style = MaterialTheme.typography.labelMedium, color = AppMuted)
            OutlinedButton(
                onClick = { showModelPicker = true },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = endpoint.model.ifBlank { "Select a model for this task" },
                    color = if (endpoint.model.isBlank()) AppMuted else AppText,
                    modifier = Modifier.weight(1f),
                    maxLines = 1
                )
            }
            AppTextField(
                value = endpoint.bodyTemplate,
                onValueChange = { onChange(endpoint.copy(bodyTemplate = it)) },
                label = "Body template (optional; {{model}} {{prompt}} {{input}})",
                placeholder = """{"model":"{{model}}","input":"test"}""",
                singleLine = false,
                minLines = 2
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                AppSecondaryButton(
                    text = if (testing) "Testing..." else "Test endpoint",
                    onClick = {
                        if (testing) return@AppSecondaryButton
                        state.saveProvider(draft)
                        testing = true
                        testResult = ""
                        testOk = true
                        scope.launch {
                            try {
                                val result = AiClient.testEndpoint(draft, endpoint)
                                testOk = true
                                testResult = result
                            } catch (e: Exception) {
                                testOk = false
                                testResult = e.message ?: "Endpoint test failed."
                            } finally {
                                testing = false
                            }
                        }
                    },
                    loading = testing,
                    modifier = Modifier.weight(1f)
                )
            }
            if (testing) LoadingRow("Calling endpoint...")
            if (testResult.isNotBlank()) {
                if (testOk) SuccessBanner(testResult) else ErrorBanner(testResult)
            }
        }
    }

    if (showModelPicker) {
        SingleSelectModelDialog(
            title = "${endpoint.label} model",
            options = draft.allModels,
            selected = endpoint.model,
            onDismiss = { showModelPicker = false },
            onSelect = { model ->
                showModelPicker = false
                onChange(endpoint.copy(model = model))
            }
        )
    }
}

private fun adapterLabel(adapter: String): String = when (adapter) {
    Providers.ADAPTER_GEMINI -> "Google Gemini generateContent"
    Providers.ADAPTER_ANTHROPIC -> "Anthropic Messages"
    else -> "OpenAI-compatible"
}

private fun formatLabel(format: String): String =
    FORMAT_OPTIONS.firstOrNull { it.first == format }?.second ?: "OpenAI JSON"

private fun authPreview(config: ProviderConfig): String {
    val rawPrefix = config.authPrefix
    val prefix = if (rawPrefix.isNotBlank() && !rawPrefix.endsWith(" ") && !rawPrefix.contains("=") && !rawPrefix.contains(":")) "$rawPrefix " else rawPrefix
    val key = config.apiKey.trim()
    val shownKey = if (key.isEmpty()) "<key>" else if (key.length <= 6) "••••" else key.take(4) + "…" + key.takeLast(2)
    return prefix + shownKey
}
