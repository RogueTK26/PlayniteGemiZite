package link.playnite.gemizite

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.getcapacitor.BridgeActivity
import java.io.BufferedReader
import java.io.InputStreamReader
import java.time.Instant

/**
 * ====================================================================================================
 * PlayniteGemiZite — MainActivity (Single Adaptive Universal APK Entry Point)
 * ====================================================================================================
 * - Registers the native `PlayniteAndroidPlugin` Capacitor bridge before `super.onCreate`.
 * - Enforces Android system bar & display cutout insets (`WindowInsetsCompat.Type.systemBars() or
 *   WindowInsetsCompat.Type.displayCutout()`) directly on `android.R.id.content` so the WebView
 *   never overlaps the top notification bar, camera cutout, or bottom gesture navigation bar.
 * - Intercepts incoming Android Share Sheet intents (`Intent.ACTION_SEND`) from Gmail, Outlook,
 *   FairEmail, K-9 Mail, or file managers and forwards shared Nintendo eShop receipt emails or
 *   backup bundles directly to `PlayniteAndroidPlugin.deliverSharePayload(...)`.
 * ====================================================================================================
 */
class MainActivity : BridgeActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(PlayniteAndroidPlugin::class.java)
        super.onCreate(savedInstanceState)

        // Ensure Android system bars (top notification bar, camera cutout, bottom gesture bar)
        // never overlap the app content on Android 10 through Android 16+.
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val contentView: View? = findViewById(android.R.id.content)
        if (contentView != null) {
            ViewCompat.setOnApplyWindowInsetsListener(contentView) { view, windowInsets ->
                val insets = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
                )
                view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
                try {
                    bridge?.webView?.post {
                        bridge?.webView?.evaluateJavascript(
                            "document.documentElement.style.setProperty('--android-native-insets-applied', '1');",
                            null
                        )
                    }
                } catch (_: Exception) {
                }
                WindowInsetsCompat.CONSUMED
            }
            ViewCompat.requestApplyInsets(contentView)
        }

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
