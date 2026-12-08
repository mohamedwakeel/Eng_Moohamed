package com.engmohammad.electricalsimulator.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

/**
 * Permanent local Room SQLite database for ELAPPRO (Electrical Design & Simulation).
 *
 * IMPORTANT: Never enable fallbackToDestructiveMigration() and never rename DATABASE_NAME —
 * all future schema versions must provide explicit Migration(old, new) blocks so user
 * electrical projects are never lost when updating the APK or Google Play AAB.
 */
@Database(
    entities = [ProjectEntity::class, AppMetaEntity::class],
    version = 1,
    exportSchema = true
)
abstract class AppDatabase : RoomDatabase() {

    abstract fun projectDao(): ProjectDao

    companion object {
        private const val DATABASE_NAME = "eng_mohammad_electrical_sim.db"

        @Volatile
        private var instance: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    DATABASE_NAME
                )
                    .setJournalMode(JournalMode.WRITE_AHEAD_LOGGING)
                    .build()
                    .also { instance = it }
            }
        }
    }
}
