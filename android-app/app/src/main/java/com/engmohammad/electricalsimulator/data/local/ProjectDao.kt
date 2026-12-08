package com.engmohammad.electricalsimulator.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface ProjectDao {

    @Query("SELECT * FROM electrical_projects ORDER BY updated_at DESC")
    fun observeAllProjects(): Flow<List<ProjectEntity>>

    @Query("SELECT COUNT(*) FROM electrical_projects")
    fun observeProjectCount(): Flow<Int>

    @Query("SELECT * FROM electrical_projects ORDER BY updated_at DESC")
    fun getAllProjectsBlocking(): List<ProjectEntity>

    @Query("SELECT * FROM electrical_projects WHERE id = :id LIMIT 1")
    fun getProjectByIdBlocking(id: String): ProjectEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    fun upsertProjectBlocking(project: ProjectEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertProjects(projects: List<ProjectEntity>)

    @Query("DELETE FROM electrical_projects WHERE id = :id")
    fun deleteProjectByIdBlocking(id: String): Int

    @Query("SELECT meta_value FROM app_meta WHERE meta_key = :key LIMIT 1")
    fun getMetaBlocking(key: String): String?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    fun setMetaBlocking(meta: AppMetaEntity)
}
