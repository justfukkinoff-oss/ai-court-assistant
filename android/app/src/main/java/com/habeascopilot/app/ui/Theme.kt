package com.habeascopilot.app.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val AppBg = Color(0xFF0F172A)
val AppCard = Color(0xFF1E293B)
val AppBlue = Color(0xFF3B82F6)
val AppBlueDark = Color(0xFF1D4ED8)
val AppText = Color(0xFFE2E8F0)
val AppMuted = Color(0xFF94A3B8)
val AppBorder = Color(0xFF334155)
val AppGreen = Color(0xFF22C55E)
val AppRed = Color(0xFFEF4444)
val AppYellow = Color(0xFFEAB308)

private val HabeasColors = darkColorScheme(
    primary = AppBlue,
    onPrimary = Color.White,
    primaryContainer = Color(0xFF1E3A8A),
    onPrimaryContainer = Color(0xFFDBEAFE),
    secondary = Color(0xFF818CF8),
    onSecondary = Color.White,
    background = AppBg,
    onBackground = AppText,
    surface = AppCard,
    onSurface = AppText,
    surfaceVariant = Color(0xFF334155),
    onSurfaceVariant = AppMuted,
    outline = AppBorder,
    error = Color(0xFFF87171),
    onError = Color.White,
    errorContainer = Color(0xFF450A0A),
    onErrorContainer = Color(0xFFFCA5A5)
)

@Composable
fun HabeasTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = HabeasColors,
        typography = Typography(),
        content = content
    )
}
