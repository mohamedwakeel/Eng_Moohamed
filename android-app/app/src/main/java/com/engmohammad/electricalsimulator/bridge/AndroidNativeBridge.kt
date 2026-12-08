package com.engmohammad.electricalsimulator.bridge

import android.app.Activity
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.util.Base64
import android.webkit.JavascriptInterface
import android.widget.Toast
import com.engmohammad.electricalsimulator.BuildConfig
import com.engmohammad.electricalsimulator.billing.GooglePlayBillingManager
import com.engmohammad.electricalsimulator.data.repository.ProjectRepository
import com.engmohammad.electricalsimulator.export.ExportResult
import com.engmohammad.electricalsimulator.export.NativeExportManager

/**
 * Thread-safe Kotlin <-> 2D Electrical CAD Engine bridge.
 * Routes all project storage to permanent Android Room SQLite, PDF/PNG/SVG/JSON
 * exports to Android MediaStore, and ELAPPRO PRO ($9.90) purchases to Google Play Billing.
 */
class AndroidNativeBridge(
    private val activityContext: Context,
    private val repository: ProjectRepository,
    private val exportManager: NativeExportManager,
    private val billingManager: GooglePlayBillingManager,
    private val onExportCompleted: (ExportResult, Boolean) -> Unit,
    private val onProjectStateChanged: (String, Int, Int, Boolean) -> Unit,
    private val onOpenBackupSheet: () -> Unit
) {
    private val mainHandler = Handler(Looper.getMainLooper())

    @JavascriptInterface
    fun isNativeApp(): Boolean = true

    @JavascriptInterface
    fun getAppVersion(): String = BuildConfig.VERSION_NAME

    @JavascriptInterface
    fun getAllProjectsJson(): String {
        return repository.getAllProjectsAsJsonArray()
    }

    @JavascriptInterface
    fun getProjectByIdJson(id: String): String? {
        return repository.getProjectByIdAsJson(id)
    }

    @JavascriptInterface
    fun saveProjectJson(recordJson: String): Boolean {
        return repository.saveStoredRecordJson(recordJson)
    }

    @JavascriptInterface
    fun deleteProject(id: String): Boolean {
        return repository.deleteProject(id)
    }

    @JavascriptInterface
    fun getLastOpenedProjectId(): String? {
        return repository.getLastOpenedProjectId()
    }

    @JavascriptInterface
    fun setLastOpenedProjectId(id: String) {
        repository.setLastOpenedProjectId(id)
    }

    @JavascriptInterface
    fun saveExportedFile(
        base64Data: String,
        fileName: String,
        mimeType: String,
        shareAfterSave: Boolean
    ): Boolean {
        return try {
            val result = exportManager.saveBase64File(base64Data, fileName, mimeType)
            mainHandler.post {
                onExportCompleted(result, shareAfterSave)
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun printPdfBase64(base64Data: String, jobName: String): Boolean {
        return try {
            val bytes = Base64.decode(base64Data, Base64.DEFAULT)
            mainHandler.post {
                exportManager.printPdfBytes(activityContext, bytes, jobName)
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun notifyProjectState(
        projectName: String,
        componentCount: Int,
        wireCount: Int,
        isSaving: Boolean
    ) {
        mainHandler.post {
            onProjectStateChanged(projectName, componentCount, wireCount, isSaving)
        }
    }

    @JavascriptInterface
    fun openNativeBackupManager() {
        mainHandler.post {
            onOpenBackupSheet()
        }
    }

    @JavascriptInterface
    fun showToast(message: String) {
        mainHandler.post {
            Toast.makeText(activityContext, message, Toast.LENGTH_SHORT).show()
        }
    }

    @JavascriptInterface
    fun isProUnlocked(): Boolean {
        return billingManager.isProUnlocked()
    }

    @JavascriptInterface
    fun getProPriceLabel(): String {
        return billingManager.getFormattedPrice()
    }

    @JavascriptInterface
    fun purchaseProSku(sku: String): Boolean {
        val activity = activityContext as? Activity ?: return false
        mainHandler.post {
            billingManager.launchPurchaseFlow(activity, sku)
        }
        return true
    }

    @JavascriptInterface
    fun restoreProPurchases(): Boolean {
        mainHandler.post {
            billingManager.queryActivePurchases(notifyIfNone = true)
        }
        return true
    }
}
