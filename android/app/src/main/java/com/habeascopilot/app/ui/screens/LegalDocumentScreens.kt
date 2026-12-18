package com.habeascopilot.app.ui.screens

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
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
import com.habeascopilot.app.data.PetitionDraft
import com.habeascopilot.app.data.PetitionForm
import com.habeascopilot.app.ui.AppBlue
import com.habeascopilot.app.ui.AppBorder
import com.habeascopilot.app.ui.AppButton
import com.habeascopilot.app.ui.AppCard
import com.habeascopilot.app.ui.AppMuted
import com.habeascopilot.app.ui.AppSecondaryButton
import com.habeascopilot.app.ui.AppText
import com.habeascopilot.app.ui.AppTextField
import com.habeascopilot.app.ui.ErrorBanner
import com.habeascopilot.app.ui.InfoBanner
import com.habeascopilot.app.ui.LoadingRow
import com.habeascopilot.app.ui.MarkdownText
import com.habeascopilot.app.ui.ScreenHeader
import com.habeascopilot.app.ui.SimpleDropdown
import com.habeascopilot.app.ui.SuccessBanner
import com.habeascopilot.app.util.copyText
import com.habeascopilot.app.util.shareText
import com.habeascopilot.app.util.shareTextAsPdf
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun DemandLetterScreen(state: AppState, onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val types = listOf(
        "Demand for payment",
        "Evidence preservation letter",
        "Public records request",
        "Pretrial release / bail letter",
        "Request for case records",
        "Other"
    )
    var selectedType by remember { mutableStateOf("") }
    var recipient by remember { mutableStateOf("") }
    var details by remember { mutableStateOf("") }
    var deadline by remember { mutableStateOf("") }
    var result by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }

    Column(Modifier.fillMaxSize()) {
        ScreenHeader(title = "Demand Letter", onBack = onBack)
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (result.isBlank()) {
                InfoBanner(
                    text = "This is a draft. A licensed attorney must review it before you send it.",
                    color = Color(0xFFFACC15)
                )
                SimpleDropdown(
                    label = "Letter type",
                    selected = selectedType,
                    options = types,
                    onSelect = { selectedType = it }
                )
                AppTextField(
                    value = recipient,
                    onValueChange = { recipient = it },
                    label = "Recipient",
                    placeholder = "e.g. Sheriff of Dallas County, Custodian of Records"
                )
                AppTextField(
                    value = details,
                    onValueChange = { details = it },
                    label = "Facts and request",
                    placeholder = "Names, dates, case and docket numbers, statutes, what you want and why.",
                    singleLine = false,
                    minLines = 5
                )
                AppTextField(
                    value = deadline,
                    onValueChange = { deadline = it },
                    label = "Response deadline",
                    placeholder = "e.g. 14 days from receipt"
                )
                AppButton(
                    text = if (loading) "Drafting..." else "Draft Letter",
                    onClick = {
                        if (selectedType.isBlank() || details.isBlank() || loading) return@AppButton
                        loading = true
                        error = ""
                        result = ""
                        scope.launch {
                            try {
                                val summary = buildString {
                                    append("Type: $selectedType")
                                    if (recipient.isNotBlank()) append("\nRecipient: $recipient")
                                    if (deadline.isNotBlank()) append("\nResponse deadline: $deadline")
                                    append("\nMatter: $details")
                                }
                                result = LegalAi.draftDemandLetter(state, selectedType, summary, state.prefs.language)
                            } catch (e: Exception) {
                                error = e.message ?: "Could not draft the letter."
                            } finally {
                                loading = false
                            }
                        }
                    },
                    enabled = selectedType.isNotBlank() && details.isNotBlank(),
                    loading = loading
                )
                if (loading) LoadingRow("Drafting the letter...")
                if (error.isNotBlank()) ErrorBanner(error)
            } else {
                Surface(
                    color = AppCard,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, AppBorder, RoundedCornerShape(12.dp))
                ) {
                    Column(Modifier.padding(14.dp)) {
                        Text("Letter Draft", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = Color.White)
                        Spacer(Modifier.height(8.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceEvenly
                        ) {
                            TextButton(onClick = { copyText(context, "Letter", result) }) { Text("Copy") }
                            TextButton(onClick = { shareText(context, selectedType.ifBlank { "Letter" }, result) }) { Text("Share") }
                            TextButton(onClick = {
                                try {
                                    shareTextAsPdf(
                                        context,
                                        selectedType.ifBlank { "Demand Letter" },
                                        "Demand_Letter_${recipient.take(24).ifBlank { "letter" }}",
                                        result
                                    )
                                } catch (e: Exception) {
                                    error = e.message ?: "Could not create PDF."
                                }
                            }) { Text("PDF") }
                        }
                        if (error.isNotBlank()) ErrorBanner(error)
                        Spacer(Modifier.height(8.dp))
                        MarkdownText(result)
                    }
                }
                AppSecondaryButton(text = "Draft Another", onClick = {
                    result = ""
                    error = ""
                })
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}

@Composable
fun PetitionScreen(state: AppState, onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var form by remember { mutableStateOf(PetitionForm()) }
    var result by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    var status by remember { mutableStateOf("") }
    var showDrafts by remember { mutableStateOf(false) }

    fun generate() {
        if (loading) return
        if (form.petitioner.isBlank() || form.convictionCourt.isBlank() || form.grounds.isBlank()) {
            error = "Petitioner, conviction court and grounds for relief are required."
            return
        }
        loading = true
        error = ""
        status = ""
        scope.launch {
            try {
                result = LegalAi.draftPetition(state, form, state.prefs.language)
            } catch (e: Exception) {
                error = e.message ?: "Could not draft the petition."
            } finally {
                loading = false
            }
        }
    }

    Column(Modifier.fillMaxSize()) {
        ScreenHeader(
            title = "§ 2254 Petition",
            subtitle = "28 U.S.C. § 2254 draft builder",
            onBack = onBack,
            trailing = {
                TextButton(onClick = { showDrafts = !showDrafts }) {
                    Text(
                        text = if (showDrafts) "Back" else "Drafts (${state.drafts.size})",
                        color = AppBlue,
                        fontWeight = FontWeight.Bold
                    )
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
            if (showDrafts) {
                if (state.drafts.isEmpty()) {
                    Text("No saved petitions on this device yet.", color = AppMuted)
                } else {
                    state.drafts.forEach { draft ->
                        SavedDraftCard(
                            draft = draft,
                            onOpen = {
                                form = draft.form
                                result = draft.content
                                showDrafts = false
                                status = ""
                            },
                            onDelete = { state.deleteDraft(draft.id) },
                            onShare = { shareText(context, draft.name, draft.content) },
                            onPdf = {
                                try {
                                    shareTextAsPdf(
                                        context,
                                        "Petition for Writ of Habeas Corpus (28 U.S.C. § 2254)",
                                        "2254_${draft.form.petitioner.take(20).ifBlank { "petition" }}",
                                        draft.content
                                    )
                                } catch (e: Exception) {
                                    error = e.message ?: "Could not create PDF."
                                }
                            }
                        )
                    }
                }
                if (error.isNotBlank()) ErrorBanner(error)
            } else if (result.isBlank()) {
                InfoBanner(
                    text = "A § 2254 petition must be filed within one year under 28 U.S.C. § 2244(d), and state remedies must be exhausted first. A licensed attorney must review this draft.",
                    color = Color(0xFFFACC15)
                )
                AppTextField(form.petitioner, { form = form.copy(petitioner = it) }, "Petitioner: full name and inmate number *", placeholder = "e.g. John A. Doe, Inmate No. 123456")
                AppTextField(form.respondent, { form = form.copy(respondent = it) }, "Respondent (warden)", placeholder = "e.g. Warden, State Correctional Institution")
                AppTextField(form.convictionCourt, { form = form.copy(convictionCourt = it) }, "Conviction court *", placeholder = "e.g. Superior Court of California, County of Los Angeles")
                AppTextField(form.caseNumber, { form = form.copy(caseNumber = it) }, "Case number", placeholder = "e.g. CR-2021-004567")
                AppTextField(form.sentence, { form = form.copy(sentence = it) }, "Offence(s) and sentence imposed", placeholder = "e.g. PC 211 robbery; 5 years")
                AppTextField(form.custodyDate, { form = form.copy(custodyDate = it) }, "In custody since", placeholder = "YYYY-MM-DD")
                AppTextField(
                    value = form.grounds,
                    onValueChange = { form = form.copy(grounds = it) },
                    label = "Grounds for relief *",
                    placeholder = "One ground per line, e.g. ineffective assistance of counsel under Strickland",
                    singleLine = false,
                    minLines = 3
                )
                AppTextField(
                    value = form.stateRemedies,
                    onValueChange = { form = form.copy(stateRemedies = it) },
                    label = "State appeals and post-conviction history",
                    placeholder = "Direct appeal result and date; state habeas or PCR petition and result",
                    singleLine = false,
                    minLines = 3
                )
                AppTextField(
                    value = form.timeliness,
                    onValueChange = { form = form.copy(timeliness = it) },
                    label = "Why the § 2244(d) one-year deadline is met",
                    placeholder = "Date the judgment became final and any statutory tolling",
                    singleLine = false,
                    minLines = 3
                )
                AppTextField(form.evidence, { form = form.copy(evidence = it) }, "Evidence and exhibits (optional)", placeholder = "Transcripts, affidavits, exhibits")
                if (error.isNotBlank()) ErrorBanner(error)
                AppButton(
                    text = if (loading) "Drafting..." else "Draft § 2254 Petition",
                    onClick = { generate() },
                    loading = loading
                )
                if (loading) LoadingRow("Drafting the petition...")
            } else {
                if (status.isNotBlank()) SuccessBanner(status)
                if (error.isNotBlank()) ErrorBanner(error)
                Surface(
                    color = AppCard,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, AppBorder, RoundedCornerShape(12.dp))
                ) {
                    Column(Modifier.padding(14.dp)) {
                        Text("Draft Petition", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = Color.White)
                        Spacer(Modifier.height(6.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceEvenly
                        ) {
                            TextButton(onClick = { copyText(context, "§ 2254 Petition", result) }) { Text("Copy") }
                            TextButton(onClick = { shareText(context, "§ 2254 Petition Draft", result) }) { Text("Share") }
                            TextButton(onClick = {
                                try {
                                    shareTextAsPdf(
                                        context,
                                        "Petition for Writ of Habeas Corpus (28 U.S.C. § 2254)",
                                        "2254_${form.petitioner.take(20).ifBlank { "petition" }}",
                                        result
                                    )
                                } catch (e: Exception) {
                                    error = e.message ?: "Could not create PDF."
                                }
                            }) { Text("PDF") }
                            TextButton(onClick = {
                                val now = System.currentTimeMillis()
                                val stamp = SimpleDateFormat("MMM d, yyyy HH:mm", Locale.US).format(Date(now))
                                val draft = PetitionDraft(
                                    id = now.toString(),
                                    name = "${form.petitioner.ifBlank { "Petition" }} · $stamp",
                                    timestamp = now,
                                    form = form,
                                    content = result
                                )
                                state.addDraft(draft)
                                status = "Draft saved on this device."
                            }) { Text("Save") }
                        }
                        Spacer(Modifier.height(6.dp))
                        MarkdownText(result)
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    AppSecondaryButton(
                        text = "Edit Details",
                        onClick = { result = ""; status = "" },
                        modifier = Modifier.weight(1f)
                    )
                    AppSecondaryButton(
                        text = "New Petition",
                        onClick = {
                            form = PetitionForm()
                            result = ""
                            status = ""
                            error = ""
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
            Spacer(Modifier.height(12.dp))
        }
    }
}

@Composable
private fun SavedDraftCard(
    draft: PetitionDraft,
    onOpen: () -> Unit,
    onDelete: () -> Unit,
    onShare: () -> Unit,
    onPdf: () -> Unit
) {
    Surface(
        color = AppCard,
        shape = RoundedCornerShape(10.dp),
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, AppBorder, RoundedCornerShape(10.dp))
    ) {
        Column(Modifier.padding(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    draft.name,
                    color = AppText,
                    fontWeight = FontWeight.Medium,
                    modifier = Modifier.weight(1f)
                )
                Text(
                    SimpleDateFormat("MMM d", Locale.US).format(Date(draft.timestamp)),
                    style = MaterialTheme.typography.bodySmall,
                    color = AppMuted
                )
            }
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                TextButton(onClick = onOpen) { Text("Open") }
                TextButton(onClick = onShare) { Text("Share") }
                TextButton(onClick = onPdf) { Text("PDF") }
                TextButton(onClick = onDelete) { Text("Delete", color = Color(0xFFF87171)) }
            }
        }
    }
}
