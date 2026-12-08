package com.engmohammad.electricalsimulator.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.Storage
import androidx.compose.material.icons.rounded.UploadFile
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.engmohammad.electricalsimulator.BuildConfig
import com.engmohammad.electricalsimulator.R
import com.engmohammad.electricalsimulator.ui.theme.CadEmerald
import com.engmohammad.electricalsimulator.ui.theme.CadSky
import com.engmohammad.electricalsimulator.ui.theme.CadSurface
import com.engmohammad.electricalsimulator.ui.theme.CadSurfaceVariant
import com.engmohammad.electricalsimulator.ui.theme.CadTextPrimary
import com.engmohammad.electricalsimulator.ui.theme.CadTextSecondary

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NativeBackupSheet(
    projectCount: Int,
    onDismiss: () -> Unit,
    onExportAllBackup: () -> Unit,
    onRestoreBackupClick: () -> Unit
) {
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = CadSurface,
        contentColor = CadTextPrimary
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Icon(
                    imageVector = Icons.Rounded.Storage,
                    contentDescription = null,
                    tint = CadEmerald,
                    modifier = Modifier.size(24.dp)
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.backup_sheet_title),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = CadTextPrimary
                    )
                    Text(
                        text = "${stringResource(R.string.app_name)} · ${stringResource(R.string.app_developer_brand)}",
                        style = MaterialTheme.typography.labelSmall,
                        color = CadSky
                    )
                    Text(
                        text = "v${BuildConfig.VERSION_NAME} · Room SQLite ($projectCount)",
                        style = MaterialTheme.typography.bodySmall,
                        color = CadTextSecondary
                    )
                }
            }

            Surface(
                shape = RoundedCornerShape(12.dp),
                color = CadSurfaceVariant,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Icon(
                        imageVector = Icons.Rounded.CloudOff,
                        contentDescription = null,
                        tint = CadSky,
                        modifier = Modifier.size(20.dp)
                    )
                    Text(
                        text = stringResource(R.string.backup_safe_hint),
                        style = MaterialTheme.typography.bodySmall,
                        color = CadTextSecondary
                    )
                }
            }

            Button(
                onClick = onExportAllBackup,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = CadEmerald)
            ) {
                Icon(
                    imageVector = Icons.Rounded.Download,
                    contentDescription = null,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.size(8.dp))
                Text(
                    text = stringResource(R.string.backup_export_all),
                    fontWeight = FontWeight.Bold
                )
            }

            OutlinedButton(
                onClick = onRestoreBackupClick,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(
                    imageVector = Icons.Rounded.UploadFile,
                    contentDescription = null,
                    tint = CadSky,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.size(8.dp))
                Text(
                    text = stringResource(R.string.backup_import_all),
                    color = CadTextPrimary,
                    fontWeight = FontWeight.SemiBold
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End
            ) {
                TextButton(onClick = onDismiss) {
                    Text(text = stringResource(R.string.close), color = CadTextSecondary)
                }
            }

            Spacer(modifier = Modifier.height(12.dp))
        }
    }
}
