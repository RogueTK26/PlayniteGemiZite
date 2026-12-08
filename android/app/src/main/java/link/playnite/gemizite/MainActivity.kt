package link.playnite.gemizite

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import androidx.core.view.WindowCompat
import com.getcapacitor.BridgeActivity
import java.io.BufferedReader
import java.io.InputStreamReader
import java.time.Instant

/**
 * ====================================================================================================
 * PlayniteGemiZite — MainActivity (Single Adaptive Universal APK Entry Point)
 * ====================================================================================================
 * - Registers the native `PlayniteAndroidPlugin` Capacitor bridge before `super.onCreate`.
 * - Enables Android 15/16 Edge-to-Edge display (`WindowCompat.setDecorFitsSystemWindows(window, false)`).
 * - Intercepts incoming Android Share Sheet intents (`Intent.ACTION_SEND`) from Gmail, Outlook,
 *   FairEmail, K-9 Mail, or file managers and forwards shared Nintendo eShop receipt emails or
 *   backup bundles directly to `PlayniteAndroidPlugin.deliverSharePayload(...)`.
 * ====================================================================================================
 */
class MainActivity : BridgeActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(PlayniteAndroidPlugin::class.java)
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        handleIncomingShareIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingShareIntent(intent)
    }

    private fun handleIncomingShareIntent(incoming: Intent?) {
        if (incoming == null || incoming.action != Intent.ACTION_SEND) return

        val mimeType = incoming.type ?: "text/plain"
        val subject = incoming.getStringExtra(Intent.EXTRA_SUBJECT) ?: ""
        val sharedText = incoming.getStringExtra(Intent.EXTRA_TEXT)
        val streamUri: Uri? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            incoming.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
        } else {
            @Suppress("DEPRECATION")
            incoming.getParcelableExtra(Intent.EXTRA_STREAM)
        }

        var bodyText = sharedText ?: ""
        var fileName = ""

        if (bodyText.isBlank() && streamUri != null) {
            fileName = streamUri.lastPathSegment ?: "shared_receipt.txt"
            try {
                contentResolver.openInputStream(streamUri)?.use { inputStream ->
                    BufferedReader(InputStreamReader(inputStream, Charsets.UTF_8)).use { reader ->
                        bodyText = reader.readText()
                    }
                }
            } catch (_: Exception) {
                // Ignore unreadable stream
            }
        }

        if (bodyText.isNotBlank()) {
            PlayniteAndroidPlugin.deliverSharePayload(
                text = bodyText,
                subject = subject,
                mimeType = mimeType,
                fileName = fileName,
                receivedAt = Instant.now().toString()
            )
        }
    }
}
