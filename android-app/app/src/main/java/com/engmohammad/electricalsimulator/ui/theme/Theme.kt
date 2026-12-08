package com.engmohammad.electricalsimulator.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val CadNavyBackground = Color(0xFF0B1220)
val CadSurface = Color(0xFF141B29)
val CadSurfaceVariant = Color(0xFF1C2536)
val CadEmerald = Color(0xFF10B981)
val CadSky = Color(0xFF38BDF8)
val CadTextPrimary = Color(0xFFF1F5F9)
val CadTextSecondary = Color(0xFF94A3B8)
val CadBorder = Color(0xFF263247)

private val SimulatorDarkColorScheme = darkColorScheme(
    primary = CadEmerald,
    onPrimary = Color(0xFF032219),
    secondary = CadSky,
    onSecondary = Color(0xFF062133),
    background = CadNavyBackground,
    onBackground = CadTextPrimary,
    surface = CadSurface,
    onSurface = CadTextPrimary,
    surfaceVariant = CadSurfaceVariant,
    onSurfaceVariant = CadTextSecondary,
    outline = CadBorder
)

@Composable
fun ElectricalSimulatorTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = SimulatorDarkColorScheme,
        content = content
    )
}
