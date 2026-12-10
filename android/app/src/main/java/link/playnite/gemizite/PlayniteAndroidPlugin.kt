package link.playnite.gemizite

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.util.Base64
import androidx.activity.result.ActivityResult
import androidx.core.content.FileProvider
import androidx.core.view.WindowCompat
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/**
 * ====================================================================================================
 * PlayniteGemiZite — Native Kotlin Capacitor Plugin (`PlayniteAndroid`)
 * ====================================================================================================
 * Exposes all native Android OS capabilities cleanly to the shared TypeScript core:
 *  1. `scanInstalledGames()`      -> Queries PackageManager (`CATEGORY_GAME` + known emulators)
 *                                    and extracts real app icons & banners as Base64 PNG Data URLs.
 *  2. `launchPackage()`           -> Launches Android games & emulators directly via Android Intent.
 *  3. `captureAndRecognizeText()` -> Captures high-res photo via FileProvider + runs 100% OFFLINE
 *                                    on-device Google ML Kit Text Recognition v2 (zero API keys!).
 *  4. `nativeHttpRequest()`       -> Executes WebDAV (`MKCOL`/`PROPFIND`/`PUT`/`GET`), Storefront APIs,
 *                                    and Linux LAN sync via OkHttp3 so CORS never blocks requests.
 *  5. `setSystemBarsAppearance()` -> Syncs status & gesture bar icon colors with Dark Mode,
 *                                    AMOLED True Black, and Daylight Light Mode.
 *  6. `getPendingShare()`         -> Delivers incoming Android Share Sheet Nintendo receipts.
 * ====================================================================================================
 */
@CapacitorPlugin(
    name = "PlayniteAndroid",
    permissions = [
        Permission(
            alias = "camera",
            strings = [Manifest.permission.CAMERA]
        )
    ]
)
class PlayniteAndroidPlugin : Plugin() {

    private var pendingCaptureUri: Uri? = null
    private val ioExecutor = Executors.newCachedThreadPool()
    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    companion object {
        private var pendingShare: JSObject? = null
        private var activeInstance: PlayniteAndroidPlugin? = null

        private val KNOWN_EMULATORS: Map<String, List<String>> = mapOf(
            "com.retroarch" to listOf("NES", "SNES", "GBA", "N64", "PS1", "DS"),
            "com.retroarch.aarch64" to listOf("NES", "SNES", "GBA", "N64", "PS1", "DS", "PSP"),
            "org.dolphinemu.dolphinemu" to listOf("Nintendo Wii", "Nintendo GameCube"),
            "io.github.lime3ds.android" to listOf("Nintendo 3DS / 2DS", "New Nintendo 3DS / N2DS"),
            "org.citra.citra_emu" to listOf("Nintendo 3DS / 2DS", "New Nintendo 3DS / N2DS"),
            "me.magnum.melonds" to listOf("Nintendo DSi", "Nintendo DS"),
            "com.dsemu.drastic" to listOf("Nintendo DS"),
            "org.ppsspp.ppsspp" to listOf("PlayStation Portable"),
            "xyz.aethersx2.android" to listOf("PlayStation 2"),
            "com.github.stenzek.duckstation" to listOf("PlayStation 1"),
            "org.yuzu.yuzu_emu" to listOf("Nintendo Switch")
        )

        fun deliverSharePayload(
            text: String,
            subject: String,
            mimeType: String,
            fileName: String,
            receivedAt: String
        ) {
            val payload = JSObject().apply {
                put("text", text)
                put("subject", subject)
                put("mimeType", mimeType)
                put("fileName", fileName)
                put("receivedAt", receivedAt)
            }
            pendingShare = payload
            activeInstance?.notifyListeners("playniteShareReceived", payload)
        }
    }

    override fun load() {
        super.load()
        activeInstance = this
    }

    private fun drawableToDataUrl(drawable: Drawable?, maxDim: Int = 192): String? {
        if (drawable == null) return null
        return try {
            val width = if (drawable.intrinsicWidth > 0) drawable.intrinsicWidth.coerceAtMost(maxDim) else maxDim
            val height = if (drawable.intrinsicHeight > 0) drawable.intrinsicHeight.coerceAtMost(maxDim) else maxDim
            val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bitmap)
            drawable.setBounds(0, 0, canvas.width, canvas.height)
            drawable.draw(canvas)
            val out = ByteArrayOutputStream()
            bitmap.compress(Bitmap.CompressFormat.PNG, 90, out)
            val base64 = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
            "data:image/png;base64,$base64"
        } catch (_: Exception) {
            null
        }
    }

    @PluginMethod
    fun scanInstalledGames(call: PluginCall) {
        ioExecutor.execute {
            try {
                val pm = context.packageManager
                val launcherIntent = Intent(Intent.ACTION_MAIN, null).apply {
                    addCategory(Intent.CATEGORY_LAUNCHER)
                }
                val resolveInfos = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    pm.queryIntentActivities(launcherIntent, PackageManager.ResolveInfoFlags.of(0))
                } else {
                    @Suppress("DEPRECATION")
                    pm.queryIntentActivities(launcherIntent, 0)
                }

                val seen = HashSet<String>()
                val appsArray = JSArray()

                for (info in resolveInfos) {
                    val pkgName = info.activityInfo.packageName
                    if (pkgName == context.packageName || !seen.add(pkgName)) continue

                    val appInfo = info.activityInfo.applicationInfo
                    val isKnownEmu = KNOWN_EMULATORS.containsKey(pkgName)
                    val isGame = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        appInfo.category == ApplicationInfo.CATEGORY_GAME
                    } else {
                        false
                    }

                    if (!isGame && !isKnownEmu) continue

                    val label = info.loadLabel(pm)?.toString() ?: pkgName
                    val iconDataUrl = drawableToDataUrl(info.loadIcon(pm), 192)
                    val bannerDataUrl = drawableToDataUrl(appInfo.loadBanner(pm), 320)
                    val versionName = try {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                            pm.getPackageInfo(pkgName, PackageManager.PackageInfoFlags.of(0)).versionName
                        } else {
                            @Suppress("DEPRECATION")
                            pm.getPackageInfo(pkgName, 0).versionName
                        }
                    } catch (_: Exception) {
                        "1.0"
                    }

                    val obj = JSObject().apply {
                        put("packageName", pkgName)
                        put("label", label)
                        put("versionName", versionName ?: "1.0")
                        put("isEmulator", isKnownEmu)
                        if (iconDataUrl != null) {
                            put("iconDataUrl", iconDataUrl)
                        }
                        if (bannerDataUrl != null) {
                            put("bannerDataUrl", bannerDataUrl)
                        }
                        if (isKnownEmu) {
                            val systems = JSArray()
                            KNOWN_EMULATORS[pkgName]?.forEach { systems.put(it) }
                            put("emulatorTargetSystems", systems)
                        }
                    }
                    appsArray.put(obj)
                }

                val ret = JSObject()
                ret.put("apps", appsArray)
                call.resolve(ret)
            } catch (e: Exception) {
                call.reject("Failed to scan installed Android games: ${e.message}", e)
            }
        }
    }

    @PluginMethod
    fun launchPackage(call: PluginCall) {
        val packageName = call.getString("packageName")
        if (packageName.isNullOrBlank()) {
            call.reject("Missing packageName")
            return
        }
        try {
            val launchIntent = context.packageManager.getLaunchIntentForPackage(packageName)
            if (launchIntent != null) {
                launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(launchIntent)
                call.resolve(JSObject().put("launched", true))
            } else {
                call.resolve(
                    JSObject()
                        .put("launched", false)
                        .put("error", "App $packageName is not installed on this Android device.")
                )
            }
        } catch (e: Exception) {
            call.resolve(JSObject().put("launched", false).put("error", e.message ?: "Launch failed"))
        }
    }

    @PluginMethod
    fun captureAndRecognizeText(call: PluginCall) {
        if (getPermissionState("camera") != PermissionState.GRANTED) {
            requestPermissionForAlias("camera", call, "cameraPermissionCallback")
            return
        }
        launchCameraCapture(call)
    }

    @PermissionCallback
    private fun cameraPermissionCallback(call: PluginCall) {
        if (getPermissionState("camera") == PermissionState.GRANTED) {
            launchCameraCapture(call)
        } else {
            call.reject("Camera permission is required to scan game boxes and console screens.")
        }
    }

    private fun launchCameraCapture(call: PluginCall) {
        try {
            val cacheDir = File(context.cacheDir, "ocr_captures").apply { mkdirs() }
            val photoFile = File(cacheDir, "ocr_${System.currentTimeMillis()}.jpg")
            val photoUri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                photoFile
            )
            pendingCaptureUri = photoUri

            val captureIntent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                putExtra(MediaStore.EXTRA_OUTPUT, photoUri)
                addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            startActivityForResult(call, captureIntent, "handleCameraCaptureResult")
        } catch (e: Exception) {
            call.reject("Could not launch Android camera for OCR: ${e.message}", e)
        }
    }

    @ActivityCallback
    private fun handleCameraCaptureResult(call: PluginCall, result: ActivityResult) {
        val uri = pendingCaptureUri
        pendingCaptureUri = null
        if (result.resultCode != Activity.RESULT_OK || uri == null) {
            call.reject("Camera capture cancelled.")
            return
        }

        try {
            val image = InputImage.fromFilePath(context, uri)
            val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
            recognizer.process(image)
                .addOnSuccessListener { visionText ->
                    val blocks = JSArray()
                    for (block in visionText.textBlocks) {
                        val bObj = JSObject().apply {
                            put("text", block.text)
                            put("confidence", 0.92)
                        }
                        blocks.put(bObj)
                    }
                    val ret = JSObject().apply {
                        put("rawText", visionText.text)
                        put("blocks", blocks)
                        put("engine", "mlkit-on-device")
                    }
                    call.resolve(ret)
                }
                .addOnFailureListener { exc ->
                    call.reject("On-device ML Kit OCR failed: ${exc.message}", exc)
                }
        } catch (e: Exception) {
            call.reject("Failed to read captured image for OCR: ${e.message}", e)
        }
    }

    @PluginMethod
    fun getPendingShare(call: PluginCall) {
        val ret = JSObject()
        ret.put("share", pendingShare)
        call.resolve(ret)
    }

    @PluginMethod
    fun clearPendingShare(call: PluginCall) {
        pendingShare = null
        call.resolve()
    }

    @PluginMethod
    fun setSystemBarsAppearance(call: PluginCall) {
        val isDark = call.getBoolean("isDark", true) ?: true
        val bgHex = call.getString("backgroundColor", "#0b0f1a") ?: "#0b0f1a"
        activity?.runOnUiThread {
            try {
                val window = activity.window
                val controller = WindowCompat.getInsetsController(window, window.decorView)
                controller.isAppearanceLightStatusBars = !isDark
                controller.isAppearanceLightNavigationBars = !isDark
                @Suppress("DEPRECATION")
                window.statusBarColor = Color.parseColor(bgHex)
                @Suppress("DEPRECATION")
                window.navigationBarColor = Color.parseColor(bgHex)
                window.decorView.setBackgroundColor(Color.parseColor(bgHex))
            } catch (_: Exception) {
                // Ignore invalid color parsing
            }
            call.resolve()
        } ?: call.resolve()
    }

    @PluginMethod
    fun nativeHttpRequest(call: PluginCall) {
        val url = call.getString("url")
        val method = (call.getString("method") ?: "GET").uppercase()
        val headersObj = call.getObject("headers")
        val bodyStr = call.getString("body")

        if (url.isNullOrBlank()) {
            call.reject("Missing URL")
            return
        }

        ioExecutor.execute {
            try {
                val builder = Request.Builder().url(url)
                var contentType = "application/json; charset=utf-8"

                headersObj?.keys()?.forEach { key ->
                    val value = headersObj.getString(key)
                    if (value != null) {
                        builder.addHeader(key, value)
                        if (key.equals("Content-Type", ignoreCase = true)) {
                            contentType = value
                        }
                    }
                }

                val reqBody = when (method) {
                    "POST", "PUT", "PATCH", "PROPFIND" ->
                        (bodyStr ?: "").toRequestBody(contentType.toMediaTypeOrNull())
                    else -> null
                }

                builder.method(method, reqBody)
                httpClient.newCall(builder.build()).execute().use { response ->
                    val respHeaders = JSObject()
                    for (i in 0 until response.headers.size) {
                        respHeaders.put(response.headers.name(i).lowercase(), response.headers.value(i))
                    }
                    val ret = JSObject().apply {
                        put("status", response.code)
                        put("ok", response.isSuccessful)
                        put("body", response.body?.string() ?: "")
                        put("headers", respHeaders)
                    }
                    call.resolve(ret)
                }
            } catch (e: Exception) {
                call.reject("Native Android HTTP error: ${e.message}", e)
            }
        }
    }
}
