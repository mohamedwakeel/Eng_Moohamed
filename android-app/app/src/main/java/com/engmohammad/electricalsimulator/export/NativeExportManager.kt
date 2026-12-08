package com.engmohammad.electricalsimulator.export

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.Environment
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentInfo
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream

data class ExportResult(
    val fileName: String,
    val mimeType: String,
    val shareUri: Uri,
    val savedToDownloads: Boolean
)

/**
 * Native Android export manager for multi-page ISO CAD PDFs, PNGs, SVGs, and JSON backups.
 * - Saves permanently into Downloads/ELAPPRO/ using Scoped MediaStore (Android 10+)
 * - Caches a FileProvider-backed URI for instant native Open & Share sheets
 * - Supports direct Android PrintManager printing for PDF documents
 */
class NativeExportManager(private val context: Context) {

    companion object {
        private const val SUBFOLDER = "ELAPPRO"
    }

    fun saveBase64File(
        base64Data: String,
        rawFileName: String,
        mimeType: String
    ): ExportResult {
        val bytes = Base64.decode(base64Data, Base64.DEFAULT)
        return saveBytesFile(bytes, rawFileName, mimeType)
    }

    fun saveTextFile(
        text: String,
        rawFileName: String,
        mimeType: String
    ): ExportResult {
        return saveBytesFile(text.toByteArray(Charsets.UTF_8), rawFileName, mimeType)
    }

    fun saveBytesFile(
        bytes: ByteArray,
        rawFileName: String,
        mimeType: String
    ): ExportResult {
        val safeName = sanitizeFileName(rawFileName)

        // 1. Always write a clean FileProvider copy in cacheDir/exports for instant Open/Share
        val exportCacheDir = File(context.cacheDir, "exports").apply { mkdirs() }
        val cachedFile = File(exportCacheDir, safeName)
        FileOutputStream(cachedFile).use { it.write(bytes) }

        val shareUri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            cachedFile
        )

        // 2. Save permanently to public Downloads/ELAPPRO/
        val savedPublic = writeToPublicDownloads(bytes, safeName, mimeType)

        return ExportResult(
            fileName = safeName,
            mimeType = mimeType,
            shareUri = shareUri,
            savedToDownloads = savedPublic
        )
    }

    private fun writeToPublicDownloads(
        bytes: ByteArray,
        fileName: String,
        mimeType: String
    ): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, fileName)
                    put(MediaStore.Downloads.MIME_TYPE, mimeType)
                    put(
                        MediaStore.Downloads.RELATIVE_PATH,
                        "${Environment.DIRECTORY_DOWNLOADS}/$SUBFOLDER"
                    )
                    put(MediaStore.Downloads.IS_PENDING, 1)
                }
                val resolver = context.contentResolver
                val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: return false
                resolver.openOutputStream(uri)?.use { out ->
                    out.write(bytes)
                    out.flush()
                }
                values.clear()
                values.put(MediaStore.Downloads.IS_PENDING, 0)
                resolver.update(uri, values, null, null)
                true
            } else {
                @Suppress("DEPRECATION")
                val downloadsDir = File(
                    Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                    SUBFOLDER
                ).apply { mkdirs() }
                val targetFile = File(downloadsDir, fileName)
                FileOutputStream(targetFile).use { it.write(bytes) }
                true
            }
        } catch (_: Exception) {
            false
        }
    }

    fun openFileIntent(result: ExportResult) {
        val viewIntent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(result.shareUri, result.mimeType)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        try {
            context.startActivity(viewIntent)
        } catch (_: Exception) {
            shareFileIntent(result)
        }
    }

    fun shareFileIntent(result: ExportResult) {
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = result.mimeType
            putExtra(Intent.EXTRA_STREAM, result.shareUri)
            putExtra(Intent.EXTRA_SUBJECT, result.fileName)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val chooser = Intent.createChooser(shareIntent, result.fileName).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(chooser)
    }

    fun printPdfBytes(activityContext: Context, pdfBytes: ByteArray, jobName: String): Boolean {
        return try {
            val exportCacheDir = File(context.cacheDir, "exports").apply { mkdirs() }
            val pdfFile = File(exportCacheDir, "print_${System.currentTimeMillis()}.pdf")
            FileOutputStream(pdfFile).use { it.write(pdfBytes) }

            val printManager =
                activityContext.getSystemService(Context.PRINT_SERVICE) as? PrintManager
                    ?: return false

            val adapter = object : PrintDocumentAdapter() {
                override fun onLayout(
                    oldAttributes: PrintAttributes?,
                    newAttributes: PrintAttributes?,
                    cancellationSignal: CancellationSignal?,
                    callback: LayoutResultCallback,
                    extras: Bundle?
                ) {
                    if (cancellationSignal?.isCanceled == true) {
                        callback.onLayoutCancelled()
                        return
                    }
                    val info = PrintDocumentInfo.Builder("$jobName.pdf")
                        .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                        .setPageCount(PrintDocumentInfo.PAGE_COUNT_UNKNOWN)
                        .build()
                    callback.onLayoutFinished(info, true)
                }

                override fun onWrite(
                    pages: Array<out PageRange>?,
                    destination: ParcelFileDescriptor,
                    cancellationSignal: CancellationSignal?,
                    callback: WriteResultCallback
                ) {
                    try {
                        FileInputStream(pdfFile).use { input ->
                            FileOutputStream(destination.fileDescriptor).use { output ->
                                input.copyTo(output)
                            }
                        }
                        callback.onWriteFinished(arrayOf(PageRange.ALL_PAGES))
                    } catch (e: Exception) {
                        callback.onWriteFailed(e.message)
                    }
                }
            }

            printManager.print(jobName, adapter, PrintAttributes.Builder().build())
            true
        } catch (_: Exception) {
            false
        }
    }

    private fun sanitizeFileName(raw: String): String {
        val cleaned = raw.trim().replace(Regex("[\\\\/:*?\"<>|]+"), "_")
        return cleaned.ifBlank { "ELAPPRO_Schematic_${System.currentTimeMillis()}.pdf" }
    }
}
