package com.engmohammad.electricalsimulator.data.repository

import com.engmohammad.electricalsimulator.data.local.AppMetaEntity
import com.engmohammad.electricalsimulator.data.local.ProjectDao
import com.engmohammad.electricalsimulator.data.local.ProjectEntity
import com.google.gson.Gson
import com.google.gson.JsonArray
import com.google.gson.JsonElement
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.withContext
import java.time.Instant

class ProjectRepository(
    private val dao: ProjectDao,
    private val gson: Gson = Gson()
) {
    companion object {
        private const val META_LAST_PROJECT_ID = "last_opened_project_id"
    }

    val projectsFlow: Flow<List<ProjectEntity>> = dao.observeAllProjects()
    val projectCountFlow: Flow<Int> = dao.observeProjectCount()

    fun getAllProjectsAsJsonArray(): String {
        val list = dao.getAllProjectsBlocking()
        val array = JsonArray()
        for (entity in list) {
            array.add(entityToStoredRecordJson(entity))
        }
        return gson.toJson(array)
    }

    fun getProjectByIdAsJson(id: String): String? {
        val entity = dao.getProjectByIdBlocking(id) ?: return null
        return gson.toJson(entityToStoredRecordJson(entity))
    }

    fun saveStoredRecordJson(recordJson: String): Boolean {
        return try {
            val obj = JsonParser.parseString(recordJson).asJsonObject
            val entity = jsonObjectToEntity(obj) ?: return false
            dao.upsertProjectBlocking(entity)
            true
        } catch (_: Exception) {
            false
        }
    }

    fun deleteProject(id: String): Boolean {
        return try {
            dao.deleteProjectByIdBlocking(id)
            if (dao.getMetaBlocking(META_LAST_PROJECT_ID) == id) {
                dao.setMetaBlocking(AppMetaEntity(META_LAST_PROJECT_ID, ""))
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    fun getLastOpenedProjectId(): String? {
        val value = dao.getMetaBlocking(META_LAST_PROJECT_ID)
        return value?.takeIf { it.isNotBlank() }
    }

    fun setLastOpenedProjectId(id: String) {
        dao.setMetaBlocking(AppMetaEntity(META_LAST_PROJECT_ID, id))
    }

    /**
     * Builds a complete portable JSON backup of every project stored in Room SQLite.
     */
    suspend fun exportFullBackupJson(): String = withContext(Dispatchers.IO) {
        val list = dao.getAllProjectsBlocking()
        val root = JsonObject().apply {
            addProperty("app", "ELAPPRO")
            addProperty("subtitle", "Electrical Design & Simulation")
            addProperty("developerBrand", "Powered by Eng Mohammad")
            addProperty("formatVersion", 1)
            addProperty("exportedAt", Instant.now().toString())
            addProperty("projectCount", list.size)
            val projectsArray = JsonArray()
            for (entity in list) {
                projectsArray.add(entityToStoredRecordJson(entity))
            }
            add("projects", projectsArray)
        }
        gson.toJson(root)
    }

    /**
     * Restores projects non-destructively (merges/upserts without deleting other existing projects).
     */
    suspend fun restoreFromBackupJson(jsonText: String): Int = withContext(Dispatchers.IO) {
        val parsed: JsonElement = JsonParser.parseString(jsonText)
        val entities = mutableListOf<ProjectEntity>()

        when {
            parsed.isJsonObject -> {
                val root = parsed.asJsonObject
                if (root.has("projects") && root.get("projects").isJsonArray) {
                    for (el in root.getAsJsonArray("projects")) {
                        if (el.isJsonObject) {
                            jsonObjectToEntity(el.asJsonObject)?.let { entities.add(it) }
                        }
                    }
                } else if (root.has("doc") && root.get("doc").isJsonObject) {
                    jsonObjectToEntity(root)?.let { entities.add(it) }
                } else if (root.has("id") && (root.has("components") || root.has("sheets"))) {
                    // Single exported CircuitDocument JSON
                    val now = Instant.now().toString()
                    val docId = root.get("id").asString.ifBlank { "proj_${System.currentTimeMillis()}" }
                    val name = root.get("name")?.asString?.ifBlank { "Imported Project" } ?: "Imported Project"
                    val desc = root.get("description")?.asString ?: ""
                    val diagType = root.get("diagramType")?.asString ?: "control"
                    val sheetsCount = if (root.has("sheets") && root.get("sheets").isJsonArray) {
                        root.getAsJsonArray("sheets").size().coerceAtLeast(1)
                    } else 1
                    val compCount = if (root.has("components") && root.get("components").isJsonArray) {
                        root.getAsJsonArray("components").size()
                    } else 0
                    val wireCount = if (root.has("wires") && root.get("wires").isJsonArray) {
                        root.getAsJsonArray("wires").size()
                    } else 0
                    entities.add(
                        ProjectEntity(
                            id = docId,
                            name = name,
                            description = desc,
                            diagramType = diagType,
                            sheetCount = sheetsCount,
                            componentCount = compCount,
                            wireCount = wireCount,
                            createdAt = root.get("createdAt")?.asString ?: now,
                            updatedAt = now,
                            thumbnailSvg = root.get("thumbnailSvg")?.asString ?: "",
                            documentJson = gson.toJson(root)
                        )
                    )
                }
            }
            parsed.isJsonArray -> {
                for (el in parsed.asJsonArray) {
                    if (el.isJsonObject) {
                        jsonObjectToEntity(el.asJsonObject)?.let { entities.add(it) }
                    }
                }
            }
        }

        if (entities.isNotEmpty()) {
            dao.upsertProjects(entities)
        }
        entities.size
    }

    private fun entityToStoredRecordJson(entity: ProjectEntity): JsonObject {
        val docElement = try {
            JsonParser.parseString(entity.documentJson)
        } catch (_: Exception) {
            JsonObject()
        }
        return JsonObject().apply {
            addProperty("id", entity.id)
            addProperty("name", entity.name)
            addProperty("description", entity.description)
            addProperty("diagramType", entity.diagramType)
            addProperty("sheetCount", entity.sheetCount)
            addProperty("componentCount", entity.componentCount)
            addProperty("wireCount", entity.wireCount)
            addProperty("createdAt", entity.createdAt)
            addProperty("updatedAt", entity.updatedAt)
            addProperty("thumbnailSvg", entity.thumbnailSvg)
            add("doc", docElement)
        }
    }

    private fun jsonObjectToEntity(obj: JsonObject): ProjectEntity? {
        val id = obj.get("id")?.asString?.takeIf { it.isNotBlank() } ?: return null
        val now = Instant.now().toString()
        val docJson = if (obj.has("doc") && !obj.get("doc").isJsonNull) {
            gson.toJson(obj.get("doc"))
        } else {
            gson.toJson(obj)
        }
        return ProjectEntity(
            id = id,
            name = obj.get("name")?.asString?.ifBlank { "Untitled Project" } ?: "Untitled Project",
            description = obj.get("description")?.asString ?: "",
            diagramType = obj.get("diagramType")?.asString ?: "control",
            sheetCount = obj.get("sheetCount")?.asInt ?: 1,
            componentCount = obj.get("componentCount")?.asInt ?: 0,
            wireCount = obj.get("wireCount")?.asInt ?: 0,
            createdAt = obj.get("createdAt")?.asString ?: now,
            updatedAt = obj.get("updatedAt")?.asString ?: now,
            thumbnailSvg = obj.get("thumbnailSvg")?.asString ?: "",
            documentJson = docJson
        )
    }
}
