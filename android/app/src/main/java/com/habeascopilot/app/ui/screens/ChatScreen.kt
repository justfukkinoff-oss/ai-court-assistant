package com.habeascopilot.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.habeascopilot.app.ai.AgentChatMessage
import com.habeascopilot.app.ai.LegalAi
import com.habeascopilot.app.data.AppState
import com.habeascopilot.app.ui.AppBlue
import com.habeascopilot.app.ui.AppBorder
import com.habeascopilot.app.ui.AppCard
import com.habeascopilot.app.ui.AppMuted
import com.habeascopilot.app.ui.AppScreen
import com.habeascopilot.app.ui.AppText
import com.habeascopilot.app.ui.ErrorBanner
import com.habeascopilot.app.ui.InfoBanner
import com.habeascopilot.app.ui.MarkdownText
import com.habeascopilot.app.ui.ScreenHeader
import kotlinx.coroutines.launch

@Composable
fun ChatScreen(state: AppState, onNavigate: (AppScreen) -> Unit) {
    val language = state.prefs.language
    val active = state.activeProvider()
    val messages = remember {
        mutableStateListOf(
            AgentChatMessage(
                id = "welcome",
                role = "model",
                text = "I'm Habeas Copilot. Ask me about charges, appeals, exhaustion of state remedies, or filing a § 2254 petition."
            )
        )
    }
    var input by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()
    val listState = rememberLazyListState()

    LaunchedEffect(messages.size, loading) {
        if (messages.isNotEmpty()) {
            val target = if (loading) messages.size else (messages.size - 1).coerceAtLeast(0)
            listState.animateScrollToItem(target)
        }
    }

    fun send() {
        val text = input.trim()
        if (text.isEmpty() || loading) return
        error = ""
        messages.add(AgentChatMessage(id = "u-${System.currentTimeMillis()}", role = "user", text = text))
        input = ""
        loading = true
        scope.launch {
            try {
                val response = LegalAi.agentChat(state, messages.toList(), state.prefs.language)
                val action = if (response.action != "generalAnswer") response.action else null
                messages.add(
                    AgentChatMessage(
                        id = "a-${System.currentTimeMillis()}",
                        role = "model",
                        text = response.responseText,
                        action = action
                    )
                )
            } catch (e: Exception) {
                error = e.message ?: "Request failed."
                messages.add(
                    AgentChatMessage(
                        id = "e-${System.currentTimeMillis()}",
                        role = "model",
                        text = "Could not get an answer. ${error}"
                    )
                )
            } finally {
                loading = false
            }
        }
    }

    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        ScreenHeader(
            title = "Legal Chat",
            subtitle = if (active.primaryModel.isNotBlank()) "${active.name} · ${active.primaryModel}" else active.name,
            trailing = {
                TextButton(
                    onClick = {
                        state.updatePrefs(state.prefs.copy(language = if (language == "en") "es" else "en"))
                    }
                ) {
                    Text(if (language == "en") "ES" else "EN", color = AppBlue, fontWeight = FontWeight.Bold)
                }
            }
        )

        LazyColumn(
            state = listState,
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item {
                InfoBanner(
                    text = "AI can make mistakes. Not a substitute for a licensed attorney.",
                    color = Color(0xFFFACC15)
                )
            }
            items(messages, key = { it.id }) { message ->
                val isUser = message.role == "user"
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start
                ) {
                    Column(
                        modifier = Modifier.fillMaxWidth(0.88f),
                        horizontalAlignment = if (isUser) Alignment.End else Alignment.Start
                    ) {
                        Surface(
                            color = if (isUser) AppBlue else AppCard,
                            shape = RoundedCornerShape(
                                topStart = 16.dp,
                                topEnd = 16.dp,
                                bottomStart = if (isUser) 16.dp else 4.dp,
                                bottomEnd = if (isUser) 4.dp else 16.dp
                            ),
                            modifier = if (isUser) Modifier else Modifier.border(1.dp, AppBorder, RoundedCornerShape(16.dp))
                        ) {
                            Box(Modifier.padding(12.dp)) {
                                if (isUser) {
                                    Text(message.text, color = Color.White, style = MaterialTheme.typography.bodyMedium)
                                } else {
                                    MarkdownText(message.text)
                                }
                            }
                        }
                        if (!isUser && message.action != null) {
                            val target = actionTarget(message.action)
                            if (target != null) {
                                Spacer(Modifier.height(6.dp))
                                Button(
                                    onClick = { onNavigate(target) },
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = AppBlue.copy(alpha = 0.18f),
                                        contentColor = Color(0xFFBFDBFE)
                                    )
                                ) {
                                    Text(actionLabel(message.action))
                                }
                            }
                        }
                    }
                }
            }
            if (loading) {
                item {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(6.dp)) {
                        CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp, color = AppBlue)
                        Spacer(Modifier.width(8.dp))
                        Text("Thinking...", color = AppMuted, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }

        if (error.isNotBlank() && !loading) {
            ErrorBanner(error, Modifier.padding(horizontal = 12.dp, vertical = 4.dp))
        }

        Surface(color = AppCard, tonalElevation = 2.dp) {
            Row(
                modifier = Modifier.fillMaxWidth().padding(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = input,
                    onValueChange = { input = it },
                    placeholder = { Text("Ask about U.S. criminal law or habeas...") },
                    modifier = Modifier.weight(1f),
                    maxLines = 4
                )
                Spacer(Modifier.width(6.dp))
                IconButton(
                    onClick = { send() },
                    enabled = !loading && input.isNotBlank(),
                    modifier = Modifier
                        .background(AppBlue, RoundedCornerShape(50))
                        .size(44.dp)
                ) {
                    Icon(Icons.Filled.Send, contentDescription = "Send", tint = Color.White)
                }
            }
        }
    }
}

private fun actionTarget(action: String): AppScreen? = when (action) {
    "draftPetition" -> AppScreen.PETITION
    "draftDemandLetter" -> AppScreen.DEMAND_LETTER
    "summarizeCase" -> AppScreen.CASE_SUMMARY
    "analyzeDocument" -> AppScreen.DOCUMENT_ANALYZER
    "offenceChecker" -> AppScreen.LAW_FINDER
    "timelineInfo" -> AppScreen.TIMELINE
    "rightsInfo" -> AppScreen.RIGHTS
    "dictionaryLookup" -> AppScreen.DICTIONARY
    "caseSim" -> AppScreen.CASE_SIM
    else -> null
}

private fun actionLabel(action: String?): String = when (action) {
    "draftPetition" -> "Open § 2254 Builder"
    "draftDemandLetter" -> "Open Demand Letter"
    "summarizeCase" -> "Go to Case Summary"
    "analyzeDocument" -> "Go to Document Analyzer"
    "offenceChecker" -> "Go to Charge Finder"
    "timelineInfo" -> "View Timeline"
    "rightsInfo" -> "Read Your Rights"
    "dictionaryLookup" -> "Open Dictionary"
    "caseSim" -> "Start Simulation"
    else -> "Open Tool"
}
