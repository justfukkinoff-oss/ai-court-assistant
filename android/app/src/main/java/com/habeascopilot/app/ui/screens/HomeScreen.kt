package com.habeascopilot.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.habeascopilot.app.data.AppState
import com.habeascopilot.app.ui.AppBlue
import com.habeascopilot.app.ui.AppBlueDark
import com.habeascopilot.app.ui.AppBorder
import com.habeascopilot.app.ui.AppCard
import com.habeascopilot.app.ui.AppMuted
import com.habeascopilot.app.ui.AppScreen
import com.habeascopilot.app.ui.AppText
import com.habeascopilot.app.ui.AppYellow

private data class ToolItem(
    val title: String,
    val screen: AppScreen,
    val icon: ImageVector,
    val tint: Color
)

@Composable
fun HomeScreen(state: AppState, onNavigate: (AppScreen) -> Unit) {
    val active = state.activeProvider()
    val ready = state.hasUsableProvider()
    val language = state.prefs.language

    val tools = listOf(
        ToolItem("§ 2254 Petition", AppScreen.PETITION, Icons.Filled.Edit, Color(0xFFF87171)),
        ToolItem("Demand Letter", AppScreen.DEMAND_LETTER, Icons.Filled.Email, Color(0xFFFB923C)),
        ToolItem("Case Summary", AppScreen.CASE_SUMMARY, Icons.Filled.Menu, Color(0xFFC084FC)),
        ToolItem("Charge Finder", AppScreen.LAW_FINDER, Icons.Filled.Search, Color(0xFFF472B6)),
        ToolItem("Document Analyzer", AppScreen.DOCUMENT_ANALYZER, Icons.Filled.Build, Color(0xFF60A5FA)),
        ToolItem("Federal Timeline", AppScreen.TIMELINE, Icons.Filled.DateRange, Color(0xFF22D3EE)),
        ToolItem("Know Your Rights", AppScreen.RIGHTS, Icons.Filled.Lock, Color(0xFF4ADE80)),
        ToolItem("Legal Dictionary", AppScreen.DICTIONARY, Icons.Filled.Info, Color(0xFF2DD4BF)),
        ToolItem("Due Process Sim", AppScreen.CASE_SIM, Icons.Filled.PlayArrow, Color(0xFF818CF8)),
        ToolItem("AI Providers", AppScreen.SETTINGS, Icons.Filled.Settings, AppMuted)
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(Modifier.weight(1f)) {
                Text("Habeas Copilot", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = Color.White)
                Text(
                    "U.S. criminal law and § 2254 habeas assistant",
                    style = MaterialTheme.typography.bodySmall,
                    color = AppMuted
                )
            }
            OutlinedButton(
                onClick = {
                    state.updatePrefs(state.prefs.copy(language = if (language == "en") "es" else "en"))
                },
                shape = RoundedCornerShape(8.dp)
            ) {
                Text(if (language == "en") "ES" else "EN", color = AppText)
            }
        }

        Spacer(Modifier.height(12.dp))
        Surface(
            color = AppCard,
            shape = RoundedCornerShape(10.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, AppBorder, RoundedCornerShape(10.dp))
        ) {
            Column(Modifier.padding(12.dp)) {
                Text(
                    text = if (ready) "Active AI: ${active.name}" else "Active AI: ${active.name} (not ready)",
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = if (ready) Color(0xFF86EFAC) else AppYellow
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text = if (ready) {
                        val model = active.primaryModel.ifBlank { active.selectedModels.firstOrNull().orEmpty() }
                        "Model: $model"
                    } else {
                        "Add a key, save it to fetch all models, and select a model in AI Providers."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = AppMuted
                )
            }
        }

        Spacer(Modifier.height(14.dp))
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(Brush.horizontalGradient(listOf(AppBlue, Color(0xFF4338CA))))
                .padding(18.dp)
        ) {
            Column {
                Text(
                    "Charged, convicted or filing from prison?",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    "Ask about charges, appeals, exhaustion and the § 2254 one-year deadline.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = Color(0xFFDBEAFE)
                )
                Spacer(Modifier.height(14.dp))
                Button(
                    onClick = { onNavigate(AppScreen.CHAT) },
                    colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = AppBlueDark)
                ) {
                    Text("Ask AI Now", fontWeight = FontWeight.Bold)
                }
            }
        }

        if (!ready) {
            Spacer(Modifier.height(12.dp))
            Surface(
                color = AppYellow.copy(alpha = 0.10f),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, AppYellow.copy(alpha = 0.4f), RoundedCornerShape(10.dp))
                    .clickable { onNavigate(AppScreen.SETTINGS) }
            ) {
                Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Warning, contentDescription = null, tint = AppYellow, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(
                        "No API key or model set for ${active.name}. Tap here to open AI Providers.",
                        style = MaterialTheme.typography.bodySmall,
                        color = Color(0xFFFDE68A)
                    )
                }
            }
        }

        Spacer(Modifier.height(20.dp))
        Text("Legal Tools", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = Color.White)
        Spacer(Modifier.height(10.dp))
        tools.chunked(2).forEach { rowTools ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                rowTools.forEach { tool ->
                    Surface(
                        color = AppCard,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .weight(1f)
                            .border(1.dp, AppBorder, RoundedCornerShape(12.dp))
                            .clickable { onNavigate(tool.screen) }
                    ) {
                        Column(Modifier.padding(14.dp)) {
                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(RoundedCornerShape(8.dp))
                                    .background(tool.tint.copy(alpha = 0.16f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(tool.icon, contentDescription = null, tint = tool.tint, modifier = Modifier.size(20.dp))
                            }
                            Spacer(Modifier.height(10.dp))
                            Text(tool.title, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium, color = AppText)
                        }
                    }
                }
                if (rowTools.size == 1) Spacer(Modifier.weight(1f))
            }
            Spacer(Modifier.height(10.dp))
        }

        Spacer(Modifier.height(8.dp))
        Text(
            "This is legal information, not legal advice. Deadlines are strict and can end a case. A licensed attorney must review your documents.",
            style = MaterialTheme.typography.bodySmall,
            color = AppMuted
        )
        Spacer(Modifier.height(16.dp))
    }
}
