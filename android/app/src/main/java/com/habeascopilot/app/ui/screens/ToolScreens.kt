package com.habeascopilot.app.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.habeascopilot.app.ai.LegalAi
import com.habeascopilot.app.data.AppState
import com.habeascopilot.app.ui.AppBlue
import com.habeascopilot.app.ui.AppBorder
import com.habeascopilot.app.ui.AppButton
import com.habeascopilot.app.ui.AppCard
import com.habeascopilot.app.ui.AppMuted
import com.habeascopilot.app.ui.AppSecondaryButton
import com.habeascopilot.app.ui.AppText
import com.habeascopilot.app.ui.AppTextField
import com.habeascopilot.app.ui.ErrorBanner
import com.habeascopilot.app.ui.LoadingRow
import com.habeascopilot.app.ui.ResultCard
import com.habeascopilot.app.ui.ScreenHeader
import com.habeascopilot.app.ui.SectionTitle
import com.habeascopilot.app.util.PickedDocument
import com.habeascopilot.app.util.encodeBase64
import com.habeascopilot.app.util.extractPdfText
import com.habeascopilot.app.util.readPickedDocument
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun LawFinderScreen(state: AppState, onBack: () -> Unit) {
    var incident by remember { mutableStateOf("") }
    var result by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()

    Column(Modifier.fillMaxSize()) {
        ScreenHeader(title = "Charge Finder", onBack = onBack)
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                "Name the state if you know it. U.S. criminal law and § 2254 habeas rules apply.",
                style = MaterialTheme.typography.bodySmall,
                color = AppMuted
            )
            AppTextField(
                value = incident,
                onValueChange = { incident = it },
                label = "Describe what happened",
                placeholder = "Police stopped my car without a warrant and searched the trunk...",
                singleLine = false,
                minLines = 5
            )
            AppButton(
                text = if (loading) "Analyzing..." else "Find Charges",
                onClick = {
                    if (incident.isBlank() || loading) return@AppButton
                    loading = true
                    error = ""
                    result = ""
                    scope.launch {
                        try {
                            result = LegalAi.lawFinder(state, incident, state.prefs.language)
                        } catch (e: Exception) {
                            error = e.message ?: "Request failed."
                        } finally {
                            loading = false
                        }
                    }
                },
                enabled = incident.isNotBlank(),
                loading = loading
            )
            if (loading) LoadingRow("Analyzing the facts...")
            if (error.isNotBlank()) ErrorBanner(error)
            if (result.isNotBlank()) ResultCard("Charge Analysis", result)
            Spacer(Modifier.height(12.dp))
        }
    }
}

@Composable
fun CaseSummaryScreen(state: AppState, onBack: () -> Unit) {
    var record by remember { mutableStateOf("") }
    var result by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()

    Column(Modifier.fillMaxSize()) {
        ScreenHeader(title = "Case Summary", onBack = onBack)
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            AppTextField(
                value = record,
                onValueChange = { record = it },
                label = "Paste a record",
                placeholder = "Charging document, plea transcript, state appellate opinion, or § 2254 record...",
                singleLine = false,
                minLines = 6
            )
            AppButton(
                text = if (loading) "Summarizing..." else "Generate Summary",
                onClick = {
                    if (record.isBlank() || loading) return@AppButton
                    loading = true
                    error = ""
                    result = ""
                    scope.launch {
                        try {
                            result = LegalAi.caseSummary(state, record, state.prefs.language)
                        } catch (e: Exception) {
                            error = e.message ?: "Request failed."
                        } finally {
                            loading = false
                        }
                    }
                },
                enabled = record.isNotBlank(),
                loading = loading
            )
            if (loading) LoadingRow("Reading the record...")
            if (error.isNotBlank()) ErrorBanner(error)
            if (result.isNotBlank()) {
                ResultCard("Case Summary", result)
                AppSecondaryButton(text = "New Summary", onClick = {
                    result = ""
                    error = ""
                })
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}

@Composable
fun TimelineScreen(state: AppState, onBack: () -> Unit) {
    val types = listOf(
        "Federal criminal case",
        "State criminal case",
        "Direct appeal",
        "State post-conviction review",
        "§ 2254 habeas petition",
        "§ 2255 motion",
        "Probation revocation"
    )
    var selected by remember { mutableStateOf("") }
    var result by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()

    Column(Modifier.fillMaxSize()) {
        ScreenHeader(title = "Federal Timeline", onBack = onBack)
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                "Pick a stage type to see the U.S. federal and state criminal process, the deadline for each step, and the 28 U.S.C. § 2244(d) one-year limit for a § 2254 petition.",
                style = MaterialTheme.typography.bodySmall,
                color = AppMuted
            )
            types.forEach { type ->
                val isSelected = selected == type
                Surface(
                    color = if (isSelected) AppBlue.copy(alpha = 0.2f) else AppCard,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, if (isSelected) AppBlue else AppBorder, RoundedCornerShape(10.dp))
                        .clickable { selected = type }
                ) {
                    Text(
                        text = type,
                        color = if (isSelected) Color(0xFFBFDBFE) else AppText,
                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                        modifier = Modifier.padding(14.dp)
                    )
                }
            }
            if (result.isBlank()) {
                AppButton(
                    text = if (loading) "Building timeline..." else "Generate Timeline",
                    onClick = {
                        if (selected.isBlank() || loading) return@AppButton
                        loading = true
                        error = ""
                        scope.launch {
                            try {
                                result = LegalAi.timeline(state, selected, state.prefs.language)
                            } catch (e: Exception) {
                                error = e.message ?: "Request failed."
                            } finally {
                                loading = false
                            }
                        }
                    },
                    enabled = selected.isNotBlank(),
                    loading = loading
                )
            }
            if (loading) LoadingRow("Building the timeline...")
            if (error.isNotBlank()) ErrorBanner(error)
            if (result.isNotBlank()) {
                ResultCard("Timeline", result)
                AppSecondaryButton(text = "Check Another", onClick = {
                    result = ""
                    error = ""
                })
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}

@Composable
fun StaticInfoScreen(state: AppState, onBack: () -> Unit, title: String, prompt: String) {
    var result by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()

    fun load() {
        if (loading) return
        loading = true
        error = ""
        scope.launch {
            try {
                result = LegalAi.generateLegalResponse(state, prompt, state.prefs.language)
            } catch (e: Exception) {
                error = e.message ?: "Request failed."
            } finally {
                loading = false
            }
        }
    }

    LaunchedEffect(title, prompt) {
        if (state.hasUsableProvider()) load()
    }

    Column(Modifier.fillMaxSize()) {
        ScreenHeader(
            title = title,
            onBack = onBack,
            trailing = {
                TextButton(onClick = { load() }, enabled = !loading) {
                    Text("Refresh", color = AppBlue)
                }
            }
        )
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (result.isBlank() && !loading && error.isBlank()) {
                Text(
                    "Tap Refresh to generate this reference with your active AI provider.",
                    style = MaterialTheme.typography.bodySmall,
                    color = AppMuted
                )
                AppButton(text = "Generate", onClick = { load() })
            }
            if (loading) LoadingRow("Writing the reference...")
            if (error.isNotBlank()) {
                ErrorBanner(error)
                AppSecondaryButton(text = "Try again", onClick = { load() })
            }
            if (result.isNotBlank()) ResultCard(title, result)
            Spacer(Modifier.height(12.dp))
        }
    }
}

@Composable
fun DocumentAnalyzerScreen(state: AppState, onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var file by remember { mutableStateOf<PickedDocument?>(null) }
    var reading by remember { mutableStateOf(false) }
    var loading by remember { mutableStateOf(false) }
    var result by remember { mutableStateOf("") }
    var error by remember { mutableStateOf("") }

    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            reading = true
            error = ""
            result = ""
            scope.launch {
                try {
                    val picked = withContext(Dispatchers.IO) { readPickedDocument(context, uri) }
                    file = picked
                } catch (e: Exception) {
                    error = e.message ?: "Could not read the selected file."
                } finally {
                    reading = false
                }
            }
        }
    }

    Column(Modifier.fillMaxSize()) {
        ScreenHeader(title = "Document Analyzer", onBack = onBack)
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                "Upload a court record (PDF or image). The analysis checks exhaustion, procedural default, the § 2244(d) deadline and the § 2254(d) standard.",
                style = MaterialTheme.typography.bodySmall,
                color = AppMuted
            )
            AppButton(
                text = if (reading) "Reading file..." else "Select PDF or image",
                onClick = { picker.launch(arrayOf("application/pdf", "image/*")) },
                loading = reading
            )
            if (file != null) {
                Surface(
                    color = AppCard,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, AppBorder, RoundedCornerShape(10.dp))
                ) {
                    Column(Modifier.padding(12.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            androidx.compose.material3.Icon(
                                Icons.Filled.Description,
                                contentDescription = null,
                                tint = AppBlue
                            )
                            Spacer(Modifier.width(8.dp))
                            Text(
                                file!!.name,
                                color = AppText,
                                fontWeight = FontWeight.Medium,
                                modifier = Modifier.weight(1f)
                            )
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(
                            "${file!!.mime} · ${String.format("%.1f", file!!.sizeBytes / 1024f)} KB",
                            style = MaterialTheme.typography.bodySmall,
                            color = AppMuted
                        )
                    }
                }
                AppButton(
                    text = if (loading) "Analyzing..." else "Analyze with AI",
                    onClick = {
                        val picked = file ?: return@AppButton
                        if (loading) return@AppButton
                        loading = true
                        error = ""
                        result = ""
                        scope.launch {
                            try {
                                val isPdf = picked.mime == "application/pdf" || picked.name.lowercase().endsWith(".pdf")
                                if (isPdf) {
                                    val text = withContext(Dispatchers.IO) { extractPdfText(context, picked.bytes) }
                                    if (text.isBlank()) {
                                        throw IllegalStateException("No text was found in this PDF. It may be scanned. Select an image of the pages instead.")
                                    }
                                    result = LegalAi.analyzeDocument(state, null, null, text, picked.name, state.prefs.language)
                                } else if (picked.mime.startsWith("image/")) {
                                    val base64 = encodeBase64(picked.bytes)
                                    result = LegalAi.analyzeDocument(state, picked.mime, base64, "", picked.name, state.prefs.language)
                                } else {
                                    error = "Use a PDF or an image file."
                                }
                            } catch (e: Exception) {
                                error = e.message ?: "Analysis failed."
                            } finally {
                                loading = false
                            }
                        }
                    },
                    loading = loading
                )
            }
            if (loading) LoadingRow("Analyzing the document...")
            if (error.isNotBlank()) ErrorBanner(error)
            if (result.isNotBlank()) {
                ResultCard("Analysis Result", result)
                AppSecondaryButton(text = "New Analysis", onClick = {
                    file = null
                    result = ""
                    error = ""
                })
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}
