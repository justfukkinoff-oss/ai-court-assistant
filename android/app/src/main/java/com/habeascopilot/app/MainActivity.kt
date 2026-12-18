package com.habeascopilot.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.habeascopilot.app.ui.App
import com.habeascopilot.app.ui.HabeasTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            HabeasTheme {
                App()
            }
        }
    }
}
