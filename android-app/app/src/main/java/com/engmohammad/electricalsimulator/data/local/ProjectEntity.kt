package com.engmohammad.electricalsimulator.data.local

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "electrical_projects",
    indices = [Index(value = ["updated_at"])]
)
data class ProjectEntity(
    @PrimaryKey
    @ColumnInfo(name = "id")
    val id: String,

    @ColumnInfo(name = "name")
    val name: String,

    @ColumnInfo(name = "description")
    val description: String,

    @ColumnInfo(name = "diagram_type")
    val diagramType: String,

    @ColumnInfo(name = "sheet_count")
    val sheetCount: Int,

    @ColumnInfo(name = "component_count")
    val componentCount: Int,

    @ColumnInfo(name = "wire_count")
    val wireCount: Int,

    @ColumnInfo(name = "created_at")
    val createdAt: String,

    @ColumnInfo(name = "updated_at")
    val updatedAt: String,

    @ColumnInfo(name = "thumbnail_svg")
    val thumbnailSvg: String,

    @ColumnInfo(name = "document_json")
    val documentJson: String
)

@Entity(tableName = "app_meta")
data class AppMetaEntity(
    @PrimaryKey
    @ColumnInfo(name = "meta_key")
    val key: String,

    @ColumnInfo(name = "meta_value")
    val value: String
)
