package com.engmohammad.electricalsimulator.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.engmohammad.electricalsimulator.data.repository.ProjectRepository
import com.engmohammad.electricalsimulator.export.ExportResult
import com.engmohammad.electricalsimulator.export.NativeExportManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class SimulatorUiState(
    val isEngineReady: Boolean = false,
    val activeProjectName: String = "",
    val componentCount: Int = 0,
    val wireCount: Int = 0,
    val isSaving: Boolean = false,
    val backupSheetOpen: Boolean = false,
    val latestExport: ExportResult? = null,
    val bannerMessage: String? = null
)

class SimulatorViewModel(
    private val repository: ProjectRepository,
    private val exportManager: NativeExportManager
) : ViewModel() {

    private val _uiState = MutableStateFlow(SimulatorUiState())
    val uiState: StateFlow<SimulatorUiState> = _uiState.asStateFlow()

    val savedProjectCount: StateFlow<Int> = repository.projectCountFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = 0
    )

    fun onEngineReady() {
        _uiState.update { it.copy(isEngineReady = true) }
    }

    fun onProjectStateUpdated(
        projectName: String,
        componentCount: Int,
        wireCount: Int,
        isSaving: Boolean
    ) {
        _uiState.update {
            it.copy(
                activeProjectName = projectName,
                componentCount = componentCount,
                wireCount = wireCount,
                isSaving = isSaving
            )
        }
    }

    fun onFileExported(result: ExportResult, shareImmediately: Boolean) {
        _uiState.update { it.copy(latestExport = result) }
        if (shareImmediately) {
            exportManager.shareFileIntent(result)
        }
    }

    fun dismissExportBanner() {
        _uiState.update { it.copy(latestExport = null, bannerMessage = null) }
    }

    fun setBackupSheetOpen(open: Boolean) {
        _uiState.update { it.copy(backupSheetOpen = open) }
    }

    fun openExportedFile(result: ExportResult) {
        exportManager.openFileIntent(result)
    }

    fun shareExportedFile(result: ExportResult) {
        exportManager.shareFileIntent(result)
    }

    fun exportAllProjectsBackup() {
        viewModelScope.launch {
            try {
                val backupJson = repository.exportFullBackupJson()
                val stamp = SimpleDateFormat("yyyyMMdd_HHmm", Locale.US).format(Date())
                val fileName = "ELAPPRO_Backup_$stamp.json"
                val result = withContext(Dispatchers.IO) {
                    exportManager.saveTextFile(backupJson, fileName, "application/json")
                }
                _uiState.update {
                    it.copy(
                        latestExport = result,
                        backupSheetOpen = false
                    )
                }
            } catch (_: Exception) {
                _uiState.update {
                    it.copy(bannerMessage = "Failed to export backup")
                }
            }
        }
    }

    fun restoreProjectsFromBackup(jsonText: String, onRestored: () -> Unit) {
        viewModelScope.launch {
            try {
                val count = repository.restoreFromBackupJson(jsonText)
                _uiState.update {
                    it.copy(
                        backupSheetOpen = false,
                        bannerMessage = "Restored $count project(s) safely"
                    )
                }
                onRestored()
            } catch (_: Exception) {
                _uiState.update {
                    it.copy(bannerMessage = "Invalid backup JSON file")
                }
            }
        }
    }

    class Factory(
        private val repository: ProjectRepository,
        private val exportManager: NativeExportManager
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return SimulatorViewModel(repository, exportManager) as T
        }
    }
}
