package com.engmohammad.electricalsimulator.ui

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.view.View
import android.view.ViewGroup
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.OpenInNew
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.webkit.WebViewAssetLoader
import com.engmohammad.electricalsimulator.R
import com.engmohammad.electricalsimulator.billing.GooglePlayBillingManager
import com.engmohammad.electricalsimulator.bridge.AndroidNativeBridge
import com.engmohammad.electricalsimulator.data.repository.ProjectRepository
import com.engmohammad.electricalsimulator.export.NativeExportManager
import com.engmohammad.electricalsimulator.ui.components.NativeBackupSheet
import com.engmohammad.electricalsimulator.ui.theme.CadEmerald
import com.engmohammad.electricalsimulator.ui.theme.CadNavyBackground
import com.engmohammad.electricalsimulator.ui.theme.CadSky
import com.engmohammad.electricalsimulator.ui.theme.CadSurface
import com.engmohammad.electricalsimulator.ui.theme.CadTextPrimary
import com.engmohammad.electricalsimulator.ui.theme.CadTextSecondary
import kotlinx.coroutines.delay

private const val OFFLINE_SIMULATOR_URL =
    "https://appassets.androidplatform.net/assets/www/index.html"

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun SimulatorScreen(
    viewModel: SimulatorViewModel,
    repository: ProjectRepository,
    exportManager: NativeExportManager,
    billingManager: GooglePlayBillingManager,
    onWebViewCreated: (WebView) -> Unit,
    onExitApp: () -> Unit
) {
    val context = LocalContext.current
    val uiState by viewModel.uiState.collectAsState()
    val savedProjectCount by viewModel.savedProjectCount.collectAsState()

    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var pendingFileChooserCallback by remember {
        mutableStateOf<ValueCallback<Array<Uri>>?>(null)
    }
    var lastBackPressMs by remember { mutableLongStateOf(0L) }

    // Native Android Document Picker for importing .json / .svg schematic files inside the editor
    val fileChooserLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = pendingFileChooserCallback
        pendingFileChooserCallback = null
        if (callback == null) return@rememberLauncherForActivityResult
        if (result.resultCode == Activity.RESULT_OK) {
            val data = result.data
            val singleUri = data?.data
            val clip = data?.clipData
            val uris = when {
                clip != null -> Array(clip.itemCount) { i -> clip.getItemAt(i).uri }
                singleUri != null -> arrayOf(singleUri)
                else -> emptyArray()
            }
            callback.onReceiveValue(uris)
        } else {
            callback.onReceiveValue(null)
        }
    }

    // Native Android Document Picker for restoring a full Room SQLite JSON backup
    val backupRestoreLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            try {
                val jsonText = context.contentResolver.openInputStream(uri)
                    ?.bufferedReader(Charsets.UTF_8)
                    ?.use { it.readText() }
                if (!jsonText.isNullOrBlank()) {
                    viewModel.restoreProjectsFromBackup(jsonText) {
                        webViewRef?.evaluateJavascript(
                            "window.__engMohammadReloadProjectsFromNative?.()",
                            null
                        )
                    }
                }
            } catch (_: Exception) {
                Toast.makeText(context, "Could not read backup file", Toast.LENGTH_SHORT).show()
            }
        }
    }

    // Auto-dismiss transient export banner after 7 seconds
    LaunchedEffect(uiState.latestExport, uiState.bannerMessage) {
        if (uiState.latestExport != null || uiState.bannerMessage != null) {
            delay(7_000)
            viewModel.dismissExportBanner()
        }
    }

    // Native Android Back gesture integration:
    // 1. Closes open CAD modals/drawers first
    // 2. Otherwise flushes Room SQLite auto-save and confirms double-back exit
    val exitHint = stringResource(R.string.press_back_again_to_exit)
    BackHandler(enabled = true) {
        if (uiState.backupSheetOpen) {
            viewModel.setBackupSheetOpen(false)
            return@BackHandler
        }
        val wv = webViewRef
        if (wv != null) {
            wv.evaluateJavascript(
                "(function(){ return window.__engMohammadHandleBackPress ? window.__engMohammadHandleBackPress() : false; })()"
            ) { result ->
                val handled = result?.trim() == "true"
                if (!handled) {
                    wv.evaluateJavascript("window.__engMohammadFlushAutoSave?.()", null)
                    val now = System.currentTimeMillis()
                    if (now - lastBackPressMs < 2_000L) {
                        onExitApp()
                    } else {
                        lastBackPressMs = now
                        Toast.makeText(context, exitHint, Toast.LENGTH_SHORT).show()
                    }
                }
            }
        } else {
            onExitApp()
        }
    }

    // Cleanly detach pending file chooser callback if composable leaves composition
    DisposableEffect(Unit) {
        onDispose {
            pendingFileChooserCallback?.onReceiveValue(null)
            pendingFileChooserCallback = null
        }
    }

    val assetLoader = remember(context) {
        WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(context))
            .build()
    }

    val nativeBridge = remember(context, repository, exportManager, billingManager) {
        AndroidNativeBridge(
            activityContext = context,
            repository = repository,
            exportManager = exportManager,
            billingManager = billingManager,
            onExportCompleted = { res, shareNow ->
                viewModel.onFileExported(res, shareNow)
            },
            onProjectStateChanged = { name, comps, wires, saving ->
                viewModel.onProjectStateUpdated(name, comps, wires, saving)
            },
            onOpenBackupSheet = {
                viewModel.setBackupSheetOpen(true)
            }
        )
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(CadNavyBackground)
            .windowInsetsPadding(WindowInsets.systemBars)
    ) {
        // Hardware-Accelerated Offline 2D Electrical CAD Engine (Zero Browser Bar, Full Multi-Touch Pinch/Pan)
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                WebView(ctx).apply {
                    layoutParams = ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                    setBackgroundColor(Color.parseColor("#0B1220"))
                    overScrollMode = View.OVER_SCROLL_NEVER
                    isVerticalScrollBarEnabled = false
                    isHorizontalScrollBarEnabled = false
                    setLayerType(View.LAYER_TYPE_HARDWARE, null)

                    settings.apply {
                        javaScriptEnabled = true
                        domStorageEnabled = true
                        databaseEnabled = true
                        allowFileAccess = false
                        allowContentAccess = true
                        // Disable built-in browser zoom so 2-finger multi-touch goes directly to our 2D CAD Pinch-to-Zoom & Pan engine
                        setSupportZoom(false)
                        builtInZoomControls = false
                        displayZoomControls = false
                        useWideViewPort = true
                        loadWithOverviewMode = true
                        mediaPlaybackRequiresUserGesture = false
                        cacheMode = WebSettings.LOAD_DEFAULT
                    }

                    addJavascriptInterface(nativeBridge, "EngMohammadAndroid")

                    webViewClient = object : WebViewClient() {
                        override fun shouldInterceptRequest(
                            view: WebView,
                            request: WebResourceRequest
                        ): WebResourceResponse? {
                            return assetLoader.shouldInterceptRequest(request.url)
                        }

                        override fun onPageFinished(view: WebView, url: String?) {
                            super.onPageFinished(view, url)
                            viewModel.onEngineReady()
                        }
                    }

                    webChromeClient = object : WebChromeClient() {
                        override fun onShowFileChooser(
                            webView: WebView?,
                            filePathCallback: ValueCallback<Array<Uri>>?,
                            fileChooserParams: FileChooserParams?
                        ): Boolean {
                            pendingFileChooserCallback?.onReceiveValue(null)
                            pendingFileChooserCallback = filePathCallback
                            val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                                addCategory(Intent.CATEGORY_OPENABLE)
                                type = "*/*"
                                putExtra(
                                    Intent.EXTRA_MIME_TYPES,
                                    arrayOf("application/json", "image/svg+xml", "text/plain")
                                )
                            }
                            return try {
                                fileChooserLauncher.launch(intent)
                                true
                            } catch (_: Exception) {
                                pendingFileChooserCallback = null
                                false
                            }
                        }
                    }

                    loadUrl(OFFLINE_SIMULATOR_URL)
                    webViewRef = this
                    onWebViewCreated(this)
                }
            }
        )

        // Branded Native Jetpack Compose Boot Splash Overlay (Fades out smoothly when 2D CAD Sheet is ready)
        AnimatedVisibility(
            visible = !uiState.isEngineReady,
            enter = fadeIn(),
            exit = fadeOut()
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(CadNavyBackground),
                contentAlignment = Alignment.Center
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.padding(28.dp)
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.ic_launcher_foreground),
                        contentDescription = stringResource(R.string.app_name),
                        modifier = Modifier.size(116.dp)
                    )
                    Text(
                        text = stringResource(R.string.app_name),
                        style = MaterialTheme.typography.headlineMedium,
                        fontWeight = FontWeight.Black,
                        letterSpacing = 3.5.sp,
                        color = CadTextPrimary
                    )
                    Text(
                        text = stringResource(R.string.splash_subtitle),
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.Medium,
                        color = CadSky
                    )
                    Text(
                        text = stringResource(R.string.app_developer_brand),
                        style = MaterialTheme.typography.labelSmall,
                        color = CadTextSecondary
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    CircularProgressIndicator(
                        color = CadEmerald,
                        strokeWidth = 3.dp,
                        modifier = Modifier.size(28.dp)
                    )
                }
            }
        }

        // Native Export Confirmation Banner with Instant Open & Share Actions (PDF / PNG / SVG / JSON)
        val latestExport = uiState.latestExport
        AnimatedVisibility(
            visible = latestExport != null,
            enter = fadeIn(),
            exit = fadeOut(),
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(horizontal = 12.dp, vertical = 68.dp)
        ) {
            if (latestExport != null) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = CadSurface,
                    tonalElevation = 8.dp,
                    shadowElevation = 10.dp,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.CheckCircle,
                            contentDescription = null,
                            tint = CadEmerald,
                            modifier = Modifier.size(22.dp)
                        )
                        Text(
                            text = stringResource(R.string.file_saved_downloads, latestExport.fileName),
                            style = MaterialTheme.typography.bodySmall,
                            color = CadTextPrimary,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f)
                        )
                        TextButton(onClick = { viewModel.openExportedFile(latestExport) }) {
                            Icon(
                                imageVector = Icons.Rounded.OpenInNew,
                                contentDescription = null,
                                tint = CadSky,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.size(4.dp))
                            Text(text = stringResource(R.string.action_open), color = CadSky)
                        }
                        IconButton(onClick = { viewModel.shareExportedFile(latestExport) }) {
                            Icon(
                                imageVector = Icons.Rounded.Share,
                                contentDescription = stringResource(R.string.action_share),
                                tint = CadEmerald
                            )
                        }
                        IconButton(onClick = { viewModel.dismissExportBanner() }) {
                            Icon(
                                imageVector = Icons.Rounded.Close,
                                contentDescription = stringResource(R.string.close),
                                tint = CadTextSecondary
                            )
                        }
                    }
                }
            }
        }

        // Native Jetpack Compose Room SQLite Backup & Restore Sheet
        if (uiState.backupSheetOpen) {
            NativeBackupSheet(
                projectCount = savedProjectCount,
                onDismiss = { viewModel.setBackupSheetOpen(false) },
                onExportAllBackup = { viewModel.exportAllProjectsBackup() },
                onRestoreBackupClick = {
                    backupRestoreLauncher.launch(arrayOf("application/json", "text/plain"))
                }
            )
        }
    }
}
