package com.engmohammad.electricalsimulator

import android.graphics.Color
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import com.engmohammad.electricalsimulator.ui.SimulatorScreen
import com.engmohammad.electricalsimulator.ui.SimulatorViewModel
import com.engmohammad.electricalsimulator.ui.theme.ElectricalSimulatorTheme
import org.json.JSONObject

class MainActivity : ComponentActivity() {

    private var activeWebView: WebView? = null
    private val mainHandler = Handler(Looper.getMainLooper())

    private val appContainer: ElectricalSimulatorApp
        get() = application as ElectricalSimulatorApp

    private val viewModel: SimulatorViewModel by viewModels {
        SimulatorViewModel.Factory(
            repository = appContainer.projectRepository,
            exportManager = appContainer.exportManager
        )
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)

        appContainer.billingManager.setEntitlementListener { unlocked, sku, statusCode ->
            mainHandler.post {
                val safeSku = JSONObject.quote(sku)
                val safeStatus = JSONObject.quote(statusCode)
                activeWebView?.evaluateJavascript(
                    "window.__elapproOnBillingResult?.($unlocked, $safeSku, $safeStatus)",
                    null
                )
            }
        }
        appContainer.billingManager.startConnection()

        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.parseColor("#141519")),
            navigationBarStyle = SystemBarStyle.dark(Color.parseColor("#141519"))
        )

        setContent {
            ElectricalSimulatorTheme {
                SimulatorScreen(
                    viewModel = viewModel,
                    repository = appContainer.projectRepository,
                    exportManager = appContainer.exportManager,
                    billingManager = appContainer.billingManager,
                    onWebViewCreated = { wv -> activeWebView = wv },
                    onExitApp = { finish() }
                )
            }
        }
    }

    override fun onPause() {
        flushAutoSaveToRoom()
        activeWebView?.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        activeWebView?.onResume()
        appContainer.billingManager.queryActivePurchases()
    }

    override fun onStop() {
        flushAutoSaveToRoom()
        super.onStop()
    }

    override fun onDestroy() {
        appContainer.billingManager.setEntitlementListener(null)
        activeWebView?.destroy()
        activeWebView = null
        super.onDestroy()
    }

    private fun flushAutoSaveToRoom() {
        activeWebView?.evaluateJavascript("window.__engMohammadFlushAutoSave?.()", null)
    }
}
