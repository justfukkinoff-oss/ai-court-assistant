package com.habeascopilot.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Chat
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import com.habeascopilot.app.data.AppState
import com.habeascopilot.app.ui.screens.CaseSimScreen
import com.habeascopilot.app.ui.screens.CaseSummaryScreen
import com.habeascopilot.app.ui.screens.ChatScreen
import com.habeascopilot.app.ui.screens.DemandLetterScreen
import com.habeascopilot.app.ui.screens.DocumentAnalyzerScreen
import com.habeascopilot.app.ui.screens.HomeScreen
import com.habeascopilot.app.ui.screens.LawFinderScreen
import com.habeascopilot.app.ui.screens.PetitionScreen
import com.habeascopilot.app.ui.screens.SettingsScreen
import com.habeascopilot.app.ui.screens.StaticInfoScreen
import com.habeascopilot.app.ui.screens.TimelineScreen

enum class AppScreen {
    HOME,
    CHAT,
    SETTINGS,
    LAW_FINDER,
    DOCUMENT_ANALYZER,
    PETITION,
    DEMAND_LETTER,
    CASE_SUMMARY,
    TIMELINE,
    RIGHTS,
    DICTIONARY,
    CASE_SIM
}

@Composable
fun App() {
    val context = LocalContext.current
    val state = remember { AppState(context) }
    var screenName by rememberSaveable { mutableStateOf(AppScreen.HOME.name) }
    val screen = try {
        AppScreen.valueOf(screenName)
    } catch (_: Exception) {
        AppScreen.HOME
    }
    val navigate: (AppScreen) -> Unit = { screenName = it.name }
    val goHome: () -> Unit = { screenName = AppScreen.HOME.name }

    Scaffold(
        modifier = Modifier
            .fillMaxSize()
            .background(AppBg)
            .systemBarsPadding()
            .imePadding(),
        containerColor = AppBg,
        contentWindowInsets = WindowInsets(0, 0, 0, 0),
        bottomBar = {
            if (screen == AppScreen.HOME || screen == AppScreen.CHAT || screen == AppScreen.SETTINGS) {
                AppBottomBar(current = screen, onSelect = navigate)
            }
        }
    ) { innerPadding ->
        Box(Modifier.fillMaxSize().padding(innerPadding)) {
            when (screen) {
                AppScreen.HOME -> HomeScreen(state, navigate)
                AppScreen.CHAT -> ChatScreen(state, navigate)
                AppScreen.SETTINGS -> SettingsScreen(state, onBack = goHome)
                AppScreen.LAW_FINDER -> LawFinderScreen(state, onBack = goHome)
                AppScreen.DOCUMENT_ANALYZER -> DocumentAnalyzerScreen(state, onBack = goHome)
                AppScreen.PETITION -> PetitionScreen(state, onBack = goHome)
                AppScreen.DEMAND_LETTER -> DemandLetterScreen(state, onBack = goHome)
                AppScreen.CASE_SUMMARY -> CaseSummaryScreen(state, onBack = goHome)
                AppScreen.TIMELINE -> TimelineScreen(state, onBack = goHome)
                AppScreen.RIGHTS -> StaticInfoScreen(
                    state = state,
                    onBack = goHome,
                    title = "Know Your Rights",
                    prompt = RIGHTS_PROMPT
                )
                AppScreen.DICTIONARY -> StaticInfoScreen(
                    state = state,
                    onBack = goHome,
                    title = "Legal Dictionary",
                    prompt = DICTIONARY_PROMPT
                )
                AppScreen.CASE_SIM -> CaseSimScreen(state, onBack = goHome)
            }
        }
    }
}

@Composable
private fun AppBottomBar(current: AppScreen, onSelect: (AppScreen) -> Unit) {
    NavigationBar(containerColor = AppCard) {
        val colors = NavigationBarItemDefaults.colors(
            selectedIconColor = AppBlue,
            selectedTextColor = AppBlue,
            indicatorColor = AppBlue.copy(alpha = 0.18f),
            unselectedIconColor = AppMuted,
            unselectedTextColor = AppMuted
        )
        NavigationBarItem(
            selected = current == AppScreen.HOME,
            onClick = { onSelect(AppScreen.HOME) },
            icon = { Icon(Icons.Filled.Home, contentDescription = "Home") },
            label = { Text("Home") },
            colors = colors
        )
        NavigationBarItem(
            selected = current == AppScreen.CHAT,
            onClick = { onSelect(AppScreen.CHAT) },
            icon = { Icon(Icons.Filled.Chat, contentDescription = "Chat") },
            label = { Text("Chat") },
            colors = colors
        )
        NavigationBarItem(
            selected = current == AppScreen.SETTINGS,
            onClick = { onSelect(AppScreen.SETTINGS) },
            icon = { Icon(Icons.Filled.Settings, contentDescription = "AI Providers") },
            label = { Text("Providers") },
            colors = colors
        )
    }
}

private const val RIGHTS_PROMPT =
    "Explain the U.S. constitutional rights that matter most in a criminal case: Fourth Amendment search and seizure, Fifth Amendment self-incrimination and Miranda warnings, Sixth Amendment counsel and speedy trial, Eighth Amendment bail and punishment, and Fourteenth Amendment due process. Add practical notes for a police stop, an arrest, questioning and a first appearance. Cite the amendment and one key case for each."

private const val DICTIONARY_PROMPT =
    "Give a clear dictionary of 20 essential U.S. criminal and habeas terms: arraignment, indictment, information, preliminary hearing, bail, nolo contendere, direct appeal, post-conviction relief, habeas corpus, exhaustion of state remedies, procedural default, AEDPA one-year deadline, certificate of appealability, evidentiary hearing, ineffective assistance of counsel, Brady material, motion to suppress, plea bargain, sentencing guidelines, supervised release. One short definition and one example for each."
