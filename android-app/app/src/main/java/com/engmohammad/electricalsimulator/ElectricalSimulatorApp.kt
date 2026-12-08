package com.engmohammad.electricalsimulator

import android.app.Application
import com.engmohammad.electricalsimulator.billing.GooglePlayBillingManager
import com.engmohammad.electricalsimulator.data.local.AppDatabase
import com.engmohammad.electricalsimulator.data.repository.ProjectRepository
import com.engmohammad.electricalsimulator.export.NativeExportManager

class ElectricalSimulatorApp : Application() {

    val database: AppDatabase by lazy { AppDatabase.getInstance(this) }
    val projectRepository: ProjectRepository by lazy { ProjectRepository(database.projectDao()) }
    val exportManager: NativeExportManager by lazy { NativeExportManager(this) }
    val billingManager: GooglePlayBillingManager by lazy { GooglePlayBillingManager(this) }
}
