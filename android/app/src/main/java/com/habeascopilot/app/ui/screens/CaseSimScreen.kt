package com.habeascopilot.app.ui.screens

import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.habeascopilot.app.ai.CaseSimResult
import com.habeascopilot.app.ai.LegalAi
import com.habeascopilot.app.data.AppState
import com.habeascopilot.app.ui.AppBlue
import com.habeascopilot.app.ui.AppBorder
import com.habeascopilot.app.ui.AppButton
import com.habeascopilot.app.ui.AppCard
import com.habeascopilot.app.ui.AppMuted
import com.habeascopilot.app.ui.AppSecondaryButton
import com.habeascopilot.app.ui.AppText
import com.habeascopilot.app.ui.ErrorBanner
import com.habeascopilot.app.ui.InfoBanner
import com.habeascopilot.app.ui.LoadingRow
import com.habeascopilot.app.ui.MarkdownText
import com.habeascopilot.app.ui.ScreenHeader
import com.habeascopilot.app.ui.SectionTitle
import kotlinx.coroutines.launch

private data class Scenario(val title: String, val description: String)

private val SCENARIOS = listOf(
    Scenario(
        "Traffic Stop and Search",
        "A deputy stops your car for a broken tail light and asks to search the trunk. A closed backpack in the back seat holds a handgun."
    ),
    Scenario(
        "Miranda Questioning",
        "Two detectives have you in an interview room and start asking about a burglary. No one has read you your rights."
    ),
    Scenario(
        "Plea Offer",
        "The prosecutor offers 3 years on a felony and says the offer expires today. If you go to trial, the exposure is 15 years."
    ),
    Scenario(
        "Sentencing Hearing",
        "You pleaded guilty and appear for sentencing. The guideline range is 51 to 63 months, and the state asks for the top of the range."
    ),
    Scenario(
        "Probation Revocation",
        "Your probation officer filed a violation for one missed drug test. You face a revocation hearing and possible prison time."
    )
)

@Composable
fun CaseSimScreen(state: AppState, onBack: () -> Unit) {
    val scope = rememberCoroutineScope()
    var scenario by remember { mutableStateOf<Scenario?>(null) }
    var response by remember { mutableStateOf<CaseSimResult?>(null) }
    var history by remember { mutableStateOf(listOf<Pair<String, String>>()) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }

    fun start(selected: Scenario) {
        scenario = selected
        response = null
        history = emptyList()
        error = ""
        loading = true
        scope.launch {
            try {
                response = LegalAi.runCaseSim(state, selected.description, null, emptyList(), state.prefs.language)
            } catch (e: Exception) {
                error = e.message ?: "Failed to load scenario."
            } finally {
                loading = false
            }
        }
    }

    fun choose(choice: String) {
        val selected = scenario ?: return
        if (loading) return
        val nextHistory = history + listOf(
            "user" to choice,
            "model" to (response?.authoritySays.orEmpty())
        )
        loading = true
        error = ""
        scope.launch {
            try {
                response = LegalAi.runCaseSim(state, selected.description, choice, nextHistory, state.prefs.language)
                history = nextHistory
            } catch (e: Exception) {
                error = e.message ?: "Failed to continue scenario."
            } finally {
                loading = false
            }
        }
    }

    fun reset() {
        scenario = null
        response = null
        history = emptyList()
        error = ""
        loading = false
    }

    Column(Modifier.fillMaxSize()) {
        ScreenHeader(
            title = "Due Process Sim",
            subtitle = "Practice U.S. criminal procedure",
            onBack = if (scenario != null) ({ reset() }) else onBack
        )
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (scenario == null) {
                InfoBanner(text = "Training simulation. Not legal advice.", color = Color(0xFFFACC15))
                SectionTitle("Select a Scenario")
                SCENARIOS.forEach { item ->
                    Surface(
                        color = AppCard,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, AppBorder, RoundedCornerShape(12.dp))
                            .clickable { start(item) }
                    ) {
                        Column(Modifier.padding(14.dp)) {
                            Text(item.title, color = Color.White, fontWeight = FontWeight.Bold)
                            Spacer(Modifier.height(4.dp))
                            Text(item.description, color = AppMuted, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            } else {
                Text(scenario!!.title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = Color.White)
                Text(scenario!!.description, color = AppMuted, style = MaterialTheme.typography.bodySmall)
                if (loading && response == null) LoadingRow("Preparing scenario...")
                if (error.isNotBlank()) {
                    ErrorBanner(error)
                    AppSecondaryButton(
                        text = "Retry",
                        onClick = {
                            val selected = scenario ?: return@AppSecondaryButton
                            start(selected)
                        }
                    )
                }
                response?.let { current ->
                    Surface(
                        color = AppCard,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, AppBorder, RoundedCornerShape(12.dp))
                    ) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (current.scenarioStatus.isNotBlank()) {
                                Text("Scenario Status", style = MaterialTheme.typography.labelLarge, color = AppBlue)
                                Text(current.scenarioStatus, color = AppText)
                            }
                            if (current.legalInsight.isNotBlank()) {
                                Text("Legal Insight", style = MaterialTheme.typography.labelLarge, color = Color(0xFF86EFAC))
                                MarkdownText(current.legalInsight)
                            }
                            if (current.authoritySays.isNotBlank()) {
                                Text("The Authority Says", style = MaterialTheme.typography.labelLarge, color = Color(0xFFFDE68A))
                                MarkdownText(current.authoritySays)
                            }
                        }
                    }
                    SectionTitle("Your Choices")
                    current.choices.forEachIndexed { index, choice ->
                        OutlinedButton(
                            onClick = { choose(choice) },
                            enabled = !loading,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("${index + 1}. $choice", color = AppText)
                        }
                    }
                }
                if (loading && response != null) LoadingRow("Judging your choice...")
                AppSecondaryButton(text = "Reset Simulation", onClick = { reset() })
                InfoBanner(text = "Training simulation. Not legal advice.", color = Color(0xFFFACC15))
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}
