package eu.remk.hub

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ClipboardManager
import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import android.graphics.pdf.PdfRenderer
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.CalendarContract
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Base64
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.RemoteInput
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.ElevationGainedRecord
import androidx.health.connect.client.records.ExerciseRouteResult
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.FloorsClimbedRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.webkit.WebViewAssetLoader
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import com.revenuecat.purchases.CustomerInfo
import com.revenuecat.purchases.LogLevel
import com.revenuecat.purchases.Offerings
import com.revenuecat.purchases.Package
import com.revenuecat.purchases.PurchaseParams
import com.revenuecat.purchases.Purchases
import com.revenuecat.purchases.PurchasesConfiguration
import com.revenuecat.purchases.PurchasesError
import com.revenuecat.purchases.interfaces.LogInCallback
import com.revenuecat.purchases.interfaces.PurchaseCallback
import com.revenuecat.purchases.interfaces.ReceiveCustomerInfoCallback
import com.revenuecat.purchases.interfaces.ReceiveOfferingsCallback
import com.revenuecat.purchases.models.StoreTransaction
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.text.PDFTextStripper
import com.tom_roush.pdfbox.text.TextPosition
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.security.MessageDigest
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.Executors

/**
 * RE:MK Modularsystem v41.6 Voll-APK (eu.remk.hub)
 * Vereint 100 % nativ:
 * - RE:MK HUB + Supabase + 11 CAFM-Module (WebViewAssetLoader + REMK_BUS)
 * - RE:MK 360° v40.3 Native Engine (Health Connect, Barometer, Schrittzaehler, Auto-Run,
 *   6 Homescreen-Widgets, Quick-Input-Popup, Sperrbildschirm-Cockpit, 2-Wege-Kalender, Audio-Ducking)
 * - RE:MK Study v6.3 Native Engine (PDFBox 2000px + MULTIPLY-Textmarker, StudyAudioService, Study-Widget)
 */
class MainActivity : AppCompatActivity(), SensorEventListener, TextToSpeech.OnInitListener {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private val ioExecutor = Executors.newSingleThreadExecutor()

    // Study & File Picker State
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingCameraPhotoUri: Uri? = null
    private var pendingCaptureFallbackIntent: Intent? = null
    private var pendingPdfCourseId: String = "remk_grundlagen"
    private var pendingAudioCourseId: String = "remk_grundlagen"
    private var pendingImgCourseId: String = "remk_grundlagen"
    private var pendingImgTargetKey: String = ""
    private var pendingWidgetStartDaily = false
    private val pdfTextLock = Any()
    private var cachedPdfDocId: String? = null
    private var cachedPdfDocLen: Long = -1L
    private var cachedPdfDoc: PDDocument? = null

    // Shared WebView / TTS / Audio Ducking State
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var webPageLoaded = false
    private var audioManager: AudioManager? = null
    private var audioFocusRequest: AudioFocusRequest? = null
    private var duckReleaseRunnable: Runnable? = null
    private val duckHandler = Handler(Looper.getMainLooper())

    // 360° Native State (Lockscreen, Camera WebRTC, Export, Sensors, Health Connect)
    private var lastAppliedLockscreenGymMode: Boolean? = null
    private val lockscreenTimeoutHandler = Handler(Looper.getMainLooper())
    private val lockscreenTimeoutRunnable = Runnable {
        clearLockscreenSession(dismissNotification = true)
    }
    private var pendingWebViewPermRequest: PermissionRequest? = null
    private val WEBVIEW_CAMERA_PERM_CODE = 1099
    private val VOICE_AUDIO_PERM_CODE = 1188
    private var speechRecognizer: SpeechRecognizer? = null
    private var isVoiceListening = false
    private var pendingVoiceLangTag = "de-DE"

    private val voiceFallbackLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        isVoiceListening = false
        if (result.resultCode == RESULT_OK && result.data != null) {
            val matches = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
            val best = matches?.firstOrNull()?.trim() ?: ""
            if (best.isNotEmpty()) {
                dispatchVoiceResultToWeb(best)
                dispatchVoiceStateToWeb("done", "")
                return@registerForActivityResult
            }
        }
        dispatchVoiceStateToWeb("idle", "")
    }
    private val PERMISSION_REQUEST_CODE = 2002
    val CREATE_DOCUMENT_REQUEST_CODE = 3003
    var pendingExportBytes: ByteArray? = null
    var pendingExportMimeType: String = "application/json"
    var pendingExportIsBackup: Boolean = false

    private var sensorManager: SensorManager? = null
    private var stepSensor: Sensor? = null
    private var stepDetectorSensor: Sensor? = null
    private var pressureSensor: Sensor? = null
    @Volatile private var lastBaroAltitudeM: Float = -9999f
    private val stepTimestampsMs = ArrayDeque<Long>()
    private var lastAutoRunTriggerMs: Long = 0L
    private val hcScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private val hcPermissions = setOf(
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(FloorsClimbedRecord::class),
        HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        HealthPermission.getReadPermission(HeartRateRecord::class),
        HealthPermission.getReadPermission(DistanceRecord::class),
        HealthPermission.getReadPermission(ElevationGainedRecord::class),
        HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class)
    )

    private val hcPermLauncher: ActivityResultLauncher<Set<String>> =
        registerForActivityResult(PermissionController.createRequestPermissionResultContract()) { granted ->
            val ok = granted.containsAll(hcPermissions)
            getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
                .edit().putBoolean("hc_connected_v380", ok).apply()
            if (webPageLoaded) {
                val st = if (ok) "connected" else "denied"
                runOnUiThread {
                    evalIn360("if(window.REMK_CARDIO_V380) window.REMK_CARDIO_V380.onHealthConnectStatusChanged('$st');", false)
                }
            }
            if (ok) syncHealthConnectSessionsToWeb(14)
        }

    private val watchCommandReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action == RemkWidgetProvider.ACTION_EXECUTE_WATCH_COMMAND) {
                syncWaterFromWidgetIfPending()
                processPendingWatchAndLockscreenCommands()
            }
        }
    }

    companion object {
        const val WATCH_CHANNEL_ID = "remk_smartwatch_rest_channel_v251"
        const val LOCKSCREEN_COCKPIT_CHANNEL_ID = "remk_lockscreen_cockpit_channel_v267"
        const val HUB_PUSH_CHANNEL_ID = "remk_hub_push_channel_v418"
        const val PREF_VAULT = "REMK_NATIVE_OS_VAULT"
        const val KEY_LOCK_GYM_OPT_IN = "lockscreen_gym_opt_in_v42"
        const val KEY_LOCK_SESSION_MODE = "lockscreen_session_mode_v42"
        const val KEY_LOCK_SESSION_UNTIL = "lockscreen_session_until_v42"
        const val LOCKSCREEN_WORKOUT_NOTIF_ID = 9003
        private const val EXPECTED_PACKAGE_NAME = "eu.remk.hub"
        private const val EXPECTED_RELEASE_CERT_SHA256 = ""
    }

    private val notifPermLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ -> }

    private val captureCamPermLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        val fallback = pendingCaptureFallbackIntent
        pendingCaptureFallbackIntent = null
        if (granted) {
            launchCameraCaptureForWebView(fallback)
        } else if (fallback != null) {
            try {
                webFilePicker.launch(fallback)
            } catch (_: Exception) {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = null
            }
        } else {
            filePathCallback?.onReceiveValue(null)
            filePathCallback = null
        }
    }

    private fun launchCameraCaptureForWebView(fallbackDocIntent: Intent?) {
        try {
            val camDir = File(cacheDir, "exports").apply { mkdirs() }
            val photoFile = File(camDir, "remk_cam_${System.currentTimeMillis()}.jpg")
            val camUri = FileProvider.getUriForFile(this, "${packageName}.fileprovider", photoFile)
            pendingCameraPhotoUri = camUri
            val camIntent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                putExtra(MediaStore.EXTRA_OUTPUT, camUri)
                addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            webFilePicker.launch(camIntent)
        } catch (_: Exception) {
            pendingCameraPhotoUri = null
            if (fallbackDocIntent != null) {
                try {
                    webFilePicker.launch(fallbackDocIntent)
                    return
                } catch (_: Exception) {}
            }
            filePathCallback?.onReceiveValue(null)
            filePathCallback = null
        }
    }

    private val webFilePicker = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = filePathCallback
        val camUri = pendingCameraPhotoUri
        filePathCallback = null
        pendingCameraPhotoUri = null
        pendingCaptureFallbackIntent = null
        if (cb == null) return@registerForActivityResult
        if (result.resultCode != RESULT_OK) {
            cb.onReceiveValue(null)
            return@registerForActivityResult
        }
        val data = result.data
        if (data == null) {
            cb.onReceiveValue(if (camUri != null) arrayOf(camUri) else null)
            return@registerForActivityResult
        }
        val clip = data.clipData
        val uris: Array<Uri>? = when {
            clip != null && clip.itemCount > 0 -> {
                Array(clip.itemCount) { i -> clip.getItemAt(i).uri }
            }
            data.data != null -> arrayOf(data.data!!)
            else -> WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
        }
        cb.onReceiveValue(if (uris != null && uris.isNotEmpty()) uris else if (camUri != null) arrayOf(camUri) else null)
    }

    private val nativePdfPicker = registerForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        if (uri == null) return@registerForActivityResult
        val cid = sanitizeId(pendingPdfCourseId)
        ioExecutor.execute {
            try {
                val displayName = queryDisplayName(uri) ?: "Skript.pdf"
                val pdfDir = File(filesDir, "course_pdfs").apply { mkdirs() }
                closeCachedPdfDoc()
                val dest = File(pdfDir, "$cid.pdf")
                contentResolver.openInputStream(uri)?.use { input ->
                    dest.outputStream().use { output -> input.copyTo(output) }
                }
                val pages = readPdfPageCount(dest)
                getSharedPreferences("remk_study_prefs", MODE_PRIVATE)
                    .edit().putString("pdf_name_$cid", displayName).apply()

                val safeName = JSONObject.quote(displayName)
                val safeCid = JSONObject.quote(pendingPdfCourseId)
                runOnUiThread {
                    evalInApp(
                        "if(window.onNativePdfPicked){window.onNativePdfPicked($safeCid,$safeName,$pages);}",
                        null
                    )
                }
            } catch (e: Exception) {
                runOnUiThread {
                    val msg = JSONObject.quote("PDF-Import fehlgeschlagen: ${e.message}")
                    evalInApp("if(window.showToast){window.showToast($msg);}", null)
                }
            }
        }
    }

    private val nativeAudioPicker = registerForActivityResult(
        ActivityResultContracts.OpenMultipleDocuments()
    ) { uris: List<Uri> ->
        if (uris.isEmpty()) return@registerForActivityResult
        val cid = sanitizeId(pendingAudioCourseId)
        val rawCid = pendingAudioCourseId
        ioExecutor.execute {
            val audioDir = File(File(filesDir, "course_audio"), cid).apply { mkdirs() }
            uris.forEachIndexed { idx, uri ->
                try {
                    val displayName = queryDisplayName(uri) ?: "Kapitel_${idx + 1}.mp3"
                    val ext = displayName.substringAfterLast('.', "mp3").lowercase(Locale.ROOT)
                        .replace(Regex("[^a-z0-9]"), "").ifBlank { "mp3" }
                    val tid = "aud_${System.currentTimeMillis()}_$idx"
                    val dest = File(audioDir, "$tid.$ext")
                    contentResolver.openInputStream(uri)?.use { input ->
                        dest.outputStream().use { output -> input.copyTo(output) }
                    }
                    val durSec = readAudioDurationSec(dest)
                    getSharedPreferences("remk_study_prefs", MODE_PRIVATE)
                        .edit().putString("aud_path_${cid}_$tid", dest.absolutePath).apply()

                    val qCid = JSONObject.quote(rawCid)
                    val qTid = JSONObject.quote(tid)
                    val qName = JSONObject.quote(displayName)
                    runOnUiThread {
                        evalInApp(
                            "if(window.onNativeAudioPicked){window.onNativeAudioPicked($qCid,$qTid,$qName,$durSec);}",
                            null
                        )
                    }
                } catch (_: Exception) {}
            }
        }
    }

    private val nativeImagePicker = registerForActivityResult(
        ActivityResultContracts.OpenMultipleDocuments()
    ) { uris: List<Uri> ->
        if (uris.isEmpty()) return@registerForActivityResult
        val cid = sanitizeId(pendingImgCourseId)
        val rawCid = pendingImgCourseId
        val targetKey = pendingImgTargetKey
        ioExecutor.execute {
            val imgDir = File(File(filesDir, "course_images"), cid).apply { mkdirs() }
            val resultArr = org.json.JSONArray()
            uris.take(10).forEachIndexed { idx, uri ->
                try {
                    val bmp = decodeScaledBitmap(uri, 1200) ?: return@forEachIndexed
                    val imgId = "img_${System.currentTimeMillis()}_$idx"
                    val dest = File(imgDir, "$imgId.jpg")
                    val baos = ByteArrayOutputStream()
                    bmp.compress(Bitmap.CompressFormat.JPEG, 82, baos)
                    bmp.recycle()
                    val bytes = baos.toByteArray()
                    dest.writeBytes(bytes)
                    val dataUrl = "data:image/jpeg;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)
                    val obj = JSONObject()
                    obj.put("id", imgId)
                    obj.put("dataUrl", dataUrl)
                    resultArr.put(obj)
                } catch (_: Exception) {}
            }
            val qCid = JSONObject.quote(rawCid)
            val qKey = JSONObject.quote(targetKey)
            val qJson = JSONObject.quote(resultArr.toString())
            runOnUiThread {
                evalInApp(
                    "if(window.onNativeImagesPicked){window.onNativeImagesPicked($qCid,$qKey,$qJson);}",
                    null
                )
            }
        }
    }

    private fun decodeScaledBitmap(uri: Uri, maxDim: Int): Bitmap? {
        val optsBounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, optsBounds) }
        val w = optsBounds.outWidth
        val h = optsBounds.outHeight
        if (w <= 0 || h <= 0) return null
        var sample = 1
        while (w / sample > maxDim * 2 || h / sample > maxDim * 2) sample *= 2
        val opts = BitmapFactory.Options().apply { inSampleSize = sample }
        val raw = contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) } ?: return null
        val longest = maxOf(raw.width, raw.height)
        if (longest <= maxDim) return raw
        val scale = maxDim.toFloat() / longest.toFloat()
        val scaled = Bitmap.createScaledBitmap(raw, (raw.width * scale).toInt().coerceAtLeast(1), (raw.height * scale).toInt().coerceAtLeast(1), true)
        if (scaled != raw) raw.recycle()
        return scaled
    }

    fun computeApkSignatureSha256(): String {
        return try {
            val signatures = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                val pi = packageManager.getPackageInfo(packageName, PackageManager.GET_SIGNING_CERTIFICATES)
                val si = pi.signingInfo
                if (si != null) {
                    if (si.hasMultipleSigners()) si.apkContentsSigners else si.signingCertificateHistory
                } else null
            } else {
                @Suppress("DEPRECATION")
                packageManager.getPackageInfo(packageName, PackageManager.GET_SIGNATURES).signatures
            }
            val certBytes = signatures?.firstOrNull()?.toByteArray() ?: return ""
            val digest = MessageDigest.getInstance("SHA-256").digest(certBytes)
            digest.joinToString("") { "%02X".format(it) }
        } catch (_: Exception) {
            ""
        }
    }

    private fun verifyAppIntegrityOrLock(): Boolean {
        return try {
            if (applicationContext.packageName != EXPECTED_PACKAGE_NAME) return false
            val sigSha256 = computeApkSignatureSha256()
            if (sigSha256.length < 32) return false
            if (EXPECTED_RELEASE_CERT_SHA256.isNotEmpty() && !sigSha256.equals(EXPECTED_RELEASE_CERT_SHA256, ignoreCase = true)) {
                return false
            }
            val headBytes = ByteArray(16384)
            val readLen = assets.open("index.html").use { it.read(headBytes) }
            val headText = String(headBytes, 0, readLen.coerceAtLeast(0), Charsets.UTF_8)
            headText.contains("RE:MK", ignoreCase = true)
        } catch (_: Exception) {
            false
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        if (!verifyAppIntegrityOrLock()) {
            val lockTxt = TextView(this).apply {
                text = "🔒 RE:MK Integritaetsschutz\n\nUnautorisierte Modifikation erkannt.\n© RE:MK Coaching (remk.eu)"
                setTextColor(Color.WHITE)
                setBackgroundColor(Color.parseColor("#090d14"))
                gravity = Gravity.CENTER
                textSize = 15f
                setPadding(48, 48, 48, 48)
            }
            setContentView(lockTxt)
            return
        }

        WindowCompat.setDecorFitsSystemWindows(window, false)
        try { WebView.setWebContentsDebuggingEnabled(false) } catch (_: Exception) {}

        try { PDFBoxResourceLoader.init(applicationContext) } catch (_: Exception) {}
        tts = TextToSpeech(this, this)
        audioManager = getSystemService(Context.AUDIO_SERVICE) as? AudioManager

        // v42.1 Smart-Sperrbildschirm: Standard AUS, nur bei aktiver Session oder 1-Tap-Pin aktiv
        syncSmartLockscreenState()

        RemkWidgetProvider.ensureDailyWaterReset(this)
        createSmartwatchAndLockscreenChannels()
        requestEssentialRuntimePermissions()
        initHardwareStepCounter()
        registerWatchCommandReceiver()
        initFirebasePushToken()
        initRevenueCatSdk()

        val savedThemeIsDark = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            .getBoolean("remk_native_theme_is_dark", false)

        rootContainer = FrameLayout(this)
        rootContainer.setBackgroundColor(Color.parseColor(if (savedThemeIsDark) "#060910" else "#F5F6F8"))

        webView = WebView(this)
        webView.setBackgroundColor(Color.parseColor(if (savedThemeIsDark) "#060910" else "#F5F6F8"))
        webView.setLayerType(View.LAYER_TYPE_NONE, null)
        webView.overScrollMode = View.OVER_SCROLL_NEVER
        rootContainer.addView(
            webView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
        setContentView(rootContainer)
        applyNativeThemeChrome(savedThemeIsDark)

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { v, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            setGeolocationEnabled(true)
            allowFileAccess = false
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            builtInZoomControls = false
            displayZoomControls = false
        }

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        webView.addJavascriptInterface(OtlAndroidBridge(), "OtlAndroidBridge")
        webView.addJavascriptInterface(RemkNativeBridge(this), "RemkAndroidBridge")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? = assetLoader.shouldInterceptRequest(request.url)

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                webPageLoaded = true
                CookieManager.getInstance().flush()
                if (pendingWidgetStartDaily) {
                    pendingWidgetStartDaily = false
                    evalInApp("if(window.onNativeWidgetStartDaily){window.onNativeWidgetStartDaily();}", null)
                }
                pushSavedHardwareStepsToWebView()
                syncWaterFromWidgetIfPending()
                processPendingWatchAndLockscreenCommands()
                handleWidgetLaunchIntent(intent)
            pushSavedFcmTokenToWebView()
            handlePushLaunchIntent(intent)
                pushSavedFcmTokenToWebView()
                handlePushLaunchIntent(intent)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val host = request.url.host ?: ""
                if (host == "appassets.androidplatform.net") return false
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, request.url))
                    true
                } catch (_: Exception) {
                    true
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest?) {
                if (request == null) return
                val wantsCam = request.resources?.any { it == PermissionRequest.RESOURCE_VIDEO_CAPTURE } == true
                if (wantsCam && ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                    pendingWebViewPermRequest?.deny()
                    pendingWebViewPermRequest = request
                    runOnUiThread {
                        ActivityCompat.requestPermissions(this@MainActivity, arrayOf(Manifest.permission.CAMERA), WEBVIEW_CAMERA_PERM_CODE)
                    }
                } else {
                    runOnUiThread { request.grant(request.resources) }
                }
            }

            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                callback?.invoke(origin, true, false)
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback
                return try {
                    val allowMulti = fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE
                    val rawAccept = fileChooserParams?.acceptTypes
                        ?.map { it.trim() }
                        ?.filter { it.isNotEmpty() }
                        ?: emptyList()
                    val mimeList = rawAccept.flatMap { token ->
                        when {
                            token.equals(".pdf", ignoreCase = true) -> listOf("application/pdf")
                            token.equals(".jpg", ignoreCase = true) || token.equals(".jpeg", ignoreCase = true) -> listOf("image/jpeg")
                            token.equals(".png", ignoreCase = true) -> listOf("image/png")
                            token.equals(".webp", ignoreCase = true) -> listOf("image/webp")
                            token.equals(".doc", ignoreCase = true) -> listOf("application/msword")
                            token.equals(".docx", ignoreCase = true) -> listOf("application/vnd.openxmlformats-officedocument.wordprocessingml.document")
                            token.equals(".xls", ignoreCase = true) -> listOf("application/vnd.ms-excel")
                            token.equals(".xlsx", ignoreCase = true) -> listOf("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
                            token.equals(".csv", ignoreCase = true) -> listOf("text/csv", "text/comma-separated-values")
                            token.equals(".txt", ignoreCase = true) || token.equals(".md", ignoreCase = true) -> listOf("text/plain")
                            token.equals(".zip", ignoreCase = true) -> listOf("application/zip")
                            token.equals(".pptx", ignoreCase = true) -> listOf("application/vnd.openxmlformats-officedocument.presentationml.presentation")
                            token.contains("/") -> listOf(token)
                            else -> emptyList()
                        }
                    }.distinct()
                    val docIntent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = if (mimeList.size == 1) mimeList[0] else "*/*"
                        if (mimeList.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, mimeList.toTypedArray())
                        if (allowMulti) putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                    val wantsCapture = fileChooserParams?.isCaptureEnabled == true
                    val wantsImage = mimeList.isEmpty() || mimeList.any { it.startsWith("image/") || it == "*/*" }
                    if (wantsCapture && wantsImage) {
                        val hasCamPerm = ContextCompat.checkSelfPermission(
                            this@MainActivity,
                            Manifest.permission.CAMERA
                        ) == PackageManager.PERMISSION_GRANTED
                        if (hasCamPerm) {
                            launchCameraCaptureForWebView(docIntent)
                        } else {
                            pendingCaptureFallbackIntent = docIntent
                            captureCamPermLauncher.launch(Manifest.permission.CAMERA)
                        }
                    } else {
                        pendingCameraPhotoUri = null
                        webFilePicker.launch(docIntent)
                    }
                    true
                } catch (_: Exception) {
                    this@MainActivity.filePathCallback = null
                    false
                }
            }
        }

        StudyAudioService.stateListener = { tid, posMs, durMs, playing, spd ->
            val qTid = JSONObject.quote(tid)
            runOnUiThread {
                evalInApp(
                    "if(window.onNativeAudioState){window.onNativeAudioState($qTid,$posMs,$durMs,$playing,$spd);}",
                    null
                )
            }
        }

        StudyAudioService.ttsStateListener = { idx, total, phase, qText, aText, active ->
            val qPhase = JSONObject.quote(phase)
            val qQ = JSONObject.quote(qText)
            val qA = JSONObject.quote(aText)
            runOnUiThread {
                evalInApp(
                    "if(window.onNativeTtsStatus){window.onNativeTtsStatus($idx,$total,$qPhase,$qQ,$qA,$active);}",
                    null
                )
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                evalInApp(
                    "(function(){if(window.REMK_APP&&typeof window.REMK_APP.handleNativeBack==='function'){return window.REMK_APP.handleNativeBack();}return window.handleAndroidBackButton?window.handleAndroidBackButton():false;})()"
                ) { res ->
                    if (res != "true") {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                    }
                }
            }
        })

        if (intent?.getStringExtra(RemkWidgetProvider.EXTRA_WIDGET_ACTION) == RemkWidgetProvider.ACTION_START_DAILY) {
            pendingWidgetStartDaily = true
        }

        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }

    override fun onStart() {
        super.onStart()
        syncSmartLockscreenState()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            syncSmartLockscreenState()
        }
    }

    override fun onResume() {
        super.onResume()
        syncSmartLockscreenState()
        RemkWidgetProvider.ensureDailyWaterReset(this)
        initHardwareStepCounter()
        val wMode = intent.getStringExtra("remk_widget_mode") ?: ""
        if (wMode.isNotEmpty() && webPageLoaded) {
            val safeMode = wMode.replace("'", "")
            runOnUiThread {
                evalInApp("if(window.onRemkNativeOpenAction){window.onRemkNativeOpenAction('$safeMode');}", null)
            }
        }
        if (webPageLoaded) {
            syncWaterFromWidgetIfPending()
            pushSavedHardwareStepsToWebView()
            processPendingWatchAndLockscreenCommands()
            runOnUiThread {
                evalInApp("if(window.REMK_APP && typeof window.REMK_APP.consumeNativeWidgetActions==='function'){window.REMK_APP.consumeNativeWidgetActions();}", null)
            }
        }
    }

    override fun onPause() {
        super.onPause()
        try {
            if (webPageLoaded) {
                evalIn360(
                    "if(typeof window.flushRemkStateImmediateV280==='function'){window.flushRemkStateImmediateV280();}else if(typeof window.saveFormState==='function'){window.saveFormState();}",
                    false
                )
            }
            CookieManager.getInstance().flush()
            RemkWidgetProvider.broadcastUpdateAllWidgets(this)
        } catch (_: Exception) {}
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (intent.getStringExtra(RemkWidgetProvider.EXTRA_WIDGET_ACTION) == RemkWidgetProvider.ACTION_START_DAILY) {
            if (webPageLoaded) {
                runOnUiThread {
                    evalInApp("if(window.onNativeWidgetStartDaily){window.onNativeWidgetStartDaily();}", null)
                }
            } else {
                pendingWidgetStartDaily = true
            }
        }
        if (webPageLoaded) {
            syncWaterFromWidgetIfPending()
            pushSavedHardwareStepsToWebView()
            processPendingWatchAndLockscreenCommands()
            handleWidgetLaunchIntent(intent)
        }
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            try {
                val res = tts?.setLanguage(Locale.GERMANY)
                ttsReady = (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED)
                if (!ttsReady) {
                    tts?.setLanguage(Locale.GERMAN)
                    ttsReady = true
                }
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(utteranceId: String?) {}
                    override fun onDone(utteranceId: String?) {
                        abandonAudioDuckingAfterSpeech()
                        val qId = JSONObject.quote(utteranceId ?: "")
                        runOnUiThread {
                            evalInApp("if(window.onNativeTtsDone){window.onNativeTtsDone($qId);}", null)
                        }
                    }
                    @Deprecated("Deprecated in Java")
                    override fun onError(utteranceId: String?) {
                        onDone(utteranceId)
                    }
                })
            } catch (_: Exception) {}
        }
    }

    override fun onDestroy() {
        lockscreenTimeoutHandler.removeCallbacks(lockscreenTimeoutRunnable)
        try { unregisterReceiver(watchCommandReceiver) } catch (_: Exception) {}
        try { sensorManager?.unregisterListener(this) } catch (_: Exception) {}
        try { speechRecognizer?.cancel(); speechRecognizer?.destroy(); speechRecognizer = null } catch (_: Exception) {}
        StudyAudioService.stateListener = null
        StudyAudioService.ttsStateListener = null
        closeCachedPdfDoc()
        try {
            abandonAudioDuckingAfterSpeech()
            tts?.stop()
            tts?.shutdown()
        } catch (_: Exception) {}
        try { hcScope.cancel() } catch (_: Exception) {}
        ioExecutor.shutdownNow()
        try { webView.destroy() } catch (_: Exception) {}
        super.onDestroy()
    }

    fun applyNativeThemeChrome(isDark: Boolean) {
        try {
            val bgColor = Color.parseColor(if (isDark) "#060910" else "#F5F6F8")
            if (::rootContainer.isInitialized) rootContainer.setBackgroundColor(bgColor)
            if (::webView.isInitialized) webView.setBackgroundColor(bgColor)
            val ctrl = WindowInsetsControllerCompat(window, window.decorView)
            ctrl.isAppearanceLightStatusBars = !isDark
            ctrl.isAppearanceLightNavigationBars = !isDark
        } catch (_: Exception) {}
    }

    fun syncSmartLockscreenState() {
        val prefs = getSharedPreferences(PREF_VAULT, Context.MODE_PRIVATE)
        val mode = prefs.getString(KEY_LOCK_SESSION_MODE, "") ?: ""
        val untilMs = prefs.getLong(KEY_LOCK_SESSION_UNTIL, 0L)
        val nowMs = System.currentTimeMillis()

        if (mode.isNotEmpty() && nowMs >= untilMs) {
            clearLockscreenSession(dismissNotification = true)
            return
        }

        val gymOptIn = prefs.getBoolean(KEY_LOCK_GYM_OPT_IN, false)
        val shouldShowOverLockscreen = when (mode) {
            "workout" -> gymOptIn && nowMs < untilMs
            "shopping", "cooking" -> nowMs < untilMs
            else -> false
        }

        applyLockscreenGymMode(shouldShowOverLockscreen)

        lockscreenTimeoutHandler.removeCallbacks(lockscreenTimeoutRunnable)
        if (mode.isNotEmpty() && untilMs > nowMs) {
            lockscreenTimeoutHandler.postDelayed(lockscreenTimeoutRunnable, untilMs - nowMs)
        }
    }

    fun clearLockscreenSession(dismissNotification: Boolean) {
        getSharedPreferences(PREF_VAULT, Context.MODE_PRIVATE).edit()
            .putString(KEY_LOCK_SESSION_MODE, "")
            .putLong(KEY_LOCK_SESSION_UNTIL, 0L)
            .apply()
        lockscreenTimeoutHandler.removeCallbacks(lockscreenTimeoutRunnable)
        applyLockscreenGymMode(false)

        if (dismissNotification) {
            try {
                val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                nm.cancel(LOCKSCREEN_WORKOUT_NOTIF_ID)
            } catch (_: Exception) {}
        }
    }

    fun applyLockscreenGymMode(enabled: Boolean) {
        if (lastAppliedLockscreenGymMode == enabled) return
        lastAppliedLockscreenGymMode = enabled
        try {
            if (enabled) {
                window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            } else {
                window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                setShowWhenLocked(enabled)
                setTurnScreenOn(enabled)
            } else {
                @Suppress("DEPRECATION")
                if (enabled) {
                    window.addFlags(
                        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                    )
                } else {
                    window.clearFlags(
                        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                    )
                }
            }
        } catch (_: Exception) {}
    }

    private fun registerWatchCommandReceiver() {
        try {
            val filter = IntentFilter(RemkWidgetProvider.ACTION_EXECUTE_WATCH_COMMAND)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(watchCommandReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
            } else {
                registerReceiver(watchCommandReceiver, filter)
            }
        } catch (_: Exception) {}
    }

    private fun requestAudioDuckingForSpeech(estimatedMs: Long = 3200L) {
        try {
            val am = audioManager ?: return
            abandonAudioDuckingAfterSpeech()
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val attrs = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
                val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attrs)
                    .setAcceptsDelayedFocusGain(false)
                    .setOnAudioFocusChangeListener {}
                    .build()
                audioFocusRequest = req
                am.requestAudioFocus(req)
            } else {
                @Suppress("DEPRECATION")
                am.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
            }
            val r = Runnable { abandonAudioDuckingAfterSpeech() }
            duckReleaseRunnable = r
            duckHandler.postDelayed(r, estimatedMs)
        } catch (_: Exception) {}
    }

    private fun abandonAudioDuckingAfterSpeech() {
        try {
            duckReleaseRunnable?.let { duckHandler.removeCallbacks(it) }
            duckReleaseRunnable = null
            val am = audioManager ?: return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                audioFocusRequest?.let {
                    am.abandonAudioFocusRequest(it)
                    audioFocusRequest = null
                }
            } else {
                @Suppress("DEPRECATION")
                am.abandonAudioFocus(null)
            }
        } catch (_: Exception) {}
    }

    fun stopNativeCoachSpeech() {
        try {
            tts?.stop()
            abandonAudioDuckingAfterSpeech()
        } catch (_: Exception) {}
    }

    fun speakNativeCoachText(text: String, pitch: Float, rate: Float) {
        try {
            val prefs = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            if (prefs.getBoolean("coach_muted_v251", false)) {
                stopNativeCoachSpeech()
                return
            }
            if (ttsReady && tts != null && text.isNotBlank()) {
                val estDurationMs = ((text.length * 65L) + 1100L).coerceIn(2000L, 6200L)
                requestAudioDuckingForSpeech(estDurationMs)
                tts?.setPitch(pitch.coerceIn(0.6f, 1.6f))
                tts?.setSpeechRate(rate.coerceIn(0.7f, 1.6f))
                tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "remk_coach_${System.currentTimeMillis()}")
            }
        } catch (_: Exception) {}
    }

    private fun pushSavedHardwareStepsToWebView() {
        try {
            val prefs = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            val todayKey = "step_baseline_" + java.text.SimpleDateFormat("yyyyMMdd", Locale.GERMANY).format(java.util.Date())
            if (!prefs.contains(todayKey)) {
                prefs.edit().putInt("steps_today", 0).apply()
            }
            val todaySteps = prefs.getInt("steps_today", 0).coerceAtLeast(0)
            webView.post {
                evalIn360("if(typeof window.onNativeAndroidStepsUpdated==='function') window.onNativeAndroidStepsUpdated($todaySteps);", false)
                evalInApp("try{localStorage.setItem('remk_steps_today','$todaySteps');localStorage.setItem('remk_daily_steps_count','$todaySteps');}catch(e){}", null)
            }
        } catch (_: Exception) {}
    }

    private fun syncWaterFromWidgetIfPending() {
        try {
            val prefs = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            val pendingWaterAddMl = prefs.getInt("pending_widget_water_add_ml", 0)
            if (pendingWaterAddMl > 0) {
                prefs.edit().putInt("pending_widget_water_add_ml", 0).apply()
                webView.post {
                    evalIn360("if(typeof window.addWaterFromNativeWidgetV247==='function') window.addWaterFromNativeWidgetV247($pendingWaterAddMl);", false)
                    evalInApp("try{var cur=parseInt(localStorage.getItem('remk_water_today_ml')||'0',10)||0;localStorage.setItem('remk_water_today_ml',String(cur+$pendingWaterAddMl));localStorage.setItem('remk_drank_liters_today',((cur+$pendingWaterAddMl)/1000).toFixed(2));if(window.REMK_APP&&window.REMK_APP.render)window.REMK_APP.render();}catch(e){}", null)
                }
            }
        } catch (_: Exception) {}
    }

    fun processPendingWatchAndLockscreenCommands() {
        try {
            if (!webPageLoaded) return
            val prefs = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            val rawQueue = prefs.getString("pending_commands_queue_v251", "[]") ?: "[]"
            val arr = try { JSONArray(rawQueue) } catch (_: Exception) { JSONArray() }
            if (arr.length() > 0) {
                prefs.edit()
                    .putString("pending_commands_queue_v251", "[]")
                    .remove("pending_watch_cmd")
                    .remove("pending_watch_payload")
                    .apply()
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val cmd = obj.optString("cmd", "")
                    val payload = obj.optString("payload", "")
                        .replace("\\", "\\\\")
                        .replace("'", "\\'")
                        .replace("\n", " ")
                    if (cmd.isNotEmpty()) {
                        webView.post {
                            evalIn360("if(typeof window.onNativeWatchCommandReceivedV250==='function') window.onNativeWatchCommandReceivedV250('$cmd', '$payload');", false)
                        }
                    }
                }
                return
            }
            val singleCmd = prefs.getString("pending_watch_cmd", "") ?: ""
            if (singleCmd.isNotEmpty()) {
                val payload = (prefs.getString("pending_watch_payload", "") ?: "")
                    .replace("\\", "\\\\")
                    .replace("'", "\\'")
                    .replace("\n", " ")
                prefs.edit()
                    .remove("pending_watch_cmd")
                    .remove("pending_watch_payload")
                    .apply()
                webView.post {
                    evalIn360("if(typeof window.onNativeWatchCommandReceivedV250==='function') window.onNativeWatchCommandReceivedV250('$singleCmd', '$payload');", false)
                }
            }
        } catch (_: Exception) {}
    }

    private fun handleWidgetLaunchIntent(intent: Intent?) {
        if (intent == null) return
        val widgetMode = intent.getStringExtra("remk_widget_mode") ?: intent.data?.getQueryParameter("widget") ?: return
        val sportSubMode = intent.getStringExtra("remk_sport_mode") ?: intent.data?.getQueryParameter("sport") ?: ""

        intent.removeExtra("remk_widget_mode")
        intent.removeExtra("remk_sport_mode")
        if (intent.data != null) intent.data = null

        if (widgetMode.isNotEmpty()) {
            val safeMode = widgetMode.replace("'", "")
            val safeSport = sportSubMode.replace("'", "")
            val hubModes = setOf("hub_scan", "hub_tasks", "hub_shop", "hub_cal", "hub_calendar", "tasks", "shopping", "calendar", "study")
            if (safeMode in hubModes) {
                val hubJs = "if(typeof window.onRemkNativeOpenAction==='function'){window.onRemkNativeOpenAction('$safeMode');}"
                webView.post { evalInApp(hubJs, null) }
                webView.postDelayed({ evalInApp(hubJs, null) }, 500L)
            } else {
                val jsCall = "window.__pendingNativeWidgetMode='$safeMode'; window.__pendingNativeSportMode='$safeSport'; " +
                    "if(typeof window.launchFromNativeWidgetV266==='function') { window.launchFromNativeWidgetV266('$safeMode', '$safeSport'); } " +
                    "else if(typeof window.launchFromNativeWidgetV247==='function') { window.launchFromNativeWidgetV247('$safeMode', '$safeSport'); }"
                webView.post { evalIn360(jsCall, true) }
                webView.postDelayed({ evalIn360(jsCall, true) }, 450L)
            }
        }
    }

    private fun dispatchVoiceStateToWeb(state: String, detail: String = "") {
        if (!::webView.isInitialized) return
        val qState = JSONObject.quote(state)
        val qDet = JSONObject.quote(detail)
        webView.post {
            evalInApp("if(typeof window.onNativeVoiceState==='function') window.onNativeVoiceState($qState, $qDet);", null)
        }
    }

    private fun dispatchVoiceResultToWeb(text: String) {
        if (!::webView.isInitialized) return
        val qTxt = JSONObject.quote(text)
        webView.post {
            evalInApp("if(typeof window.onNativeVoiceResult==='function') window.onNativeVoiceResult($qTxt);", null)
        }
    }

    fun isNativeVoiceSupported(): Boolean {
        return try {
            if (SpeechRecognizer.isRecognitionAvailable(this)) return true
            val i = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            i.resolveActivity(packageManager) != null
        } catch (_: Exception) {
            false
        }
    }

    fun stopNativeVoiceRecognition() {
        runOnUiThread {
            isVoiceListening = false
            try { speechRecognizer?.stopListening() } catch (_: Exception) {}
            dispatchVoiceStateToWeb("idle", "")
        }
    }

    fun startNativeVoiceRecognition(langTag: String = "de-DE") {
        runOnUiThread {
            val cleanLang = langTag.ifBlank { "de-DE" }
            pendingVoiceLangTag = cleanLang
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.RECORD_AUDIO), VOICE_AUDIO_PERM_CODE)
                return@runOnUiThread
            }
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, cleanLang)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, cleanLang)
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                putExtra(RecognizerIntent.EXTRA_PROMPT, "RE:MK Sprachbefehl sprechen…")
            }
            if (SpeechRecognizer.isRecognitionAvailable(this)) {
                try {
                    try { speechRecognizer?.cancel(); speechRecognizer?.destroy() } catch (_: Exception) {}
                    val sr = SpeechRecognizer.createSpeechRecognizer(this)
                    speechRecognizer = sr
                    sr.setRecognitionListener(object : RecognitionListener {
                        override fun onReadyForSpeech(params: Bundle?) {
                            isVoiceListening = true
                            dispatchVoiceStateToWeb("listening", "Ich höre zu…")
                        }
                        override fun onBeginningOfSpeech() {
                            dispatchVoiceStateToWeb("listening", "Sprache erkannt…")
                        }
                        override fun onRmsChanged(rmsdB: Float) {}
                        override fun onBufferReceived(buffer: ByteArray?) {}
                        override fun onEndOfSpeech() {
                            isVoiceListening = false
                            dispatchVoiceStateToWeb("processing", "Verarbeite Text…")
                        }
                        override fun onError(error: Int) {
                            isVoiceListening = false
                            val msg = when (error) {
                                SpeechRecognizer.ERROR_NO_MATCH -> "Nichts verstanden — bitte nochmal sprechen."
                                SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "Keine Sprache gehört."
                                SpeechRecognizer.ERROR_AUDIO -> "Mikrofon-Fehler."
                                SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "Spracherkennung offline nicht verfügbar."
                                SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Mikrofon-Berechtigung fehlt."
                                else -> "Spracherkennung abgebrochen ($error)."
                            }
                            dispatchVoiceStateToWeb("error", msg)
                        }
                        override fun onResults(results: Bundle?) {
                            isVoiceListening = false
                            val list = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            val txt = list?.firstOrNull()?.trim() ?: ""
                            if (txt.isNotEmpty()) {
                                dispatchVoiceResultToWeb(txt)
                                dispatchVoiceStateToWeb("done", "")
                            } else {
                                dispatchVoiceStateToWeb("error", "Nichts verstanden — bitte erneut versuchen.")
                            }
                        }
                        override fun onPartialResults(partialResults: Bundle?) {
                            val list = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            val txt = list?.firstOrNull()?.trim() ?: ""
                            if (txt.isNotEmpty()) {
                                dispatchVoiceStateToWeb("partial", txt)
                            }
                        }
                        override fun onEvent(eventType: Int, params: Bundle?) {}
                    })
                    sr.startListening(intent)
                    return@runOnUiThread
                } catch (_: Exception) {}
            }
            // Fallback: System-Sprachdialog
            try {
                isVoiceListening = true
                dispatchVoiceStateToWeb("listening", "Sprachdialog aktiv…")
                voiceFallbackLauncher.launch(intent)
            } catch (_: Exception) {
                isVoiceListening = false
                dispatchVoiceStateToWeb("error", "Auf diesem Gerät ist kein Sprachdienst installiert.")
            }
        }
    }

    private fun initFirebasePushToken() {
        try {
            if (FirebaseApp.getApps(this).isEmpty()) {
                val appInit = FirebaseApp.initializeApp(this)
                if (appInit == null) return
            }
            FirebaseMessaging.getInstance().token.addOnCompleteListener { task ->
                if (!task.isSuccessful) return@addOnCompleteListener
                val tok = task.result ?: return@addOnCompleteListener
                if (tok.length >= 20) {
                    getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
                        .edit()
                        .putString("fcm_push_token_v418", tok)
                        .apply()
                    if (webPageLoaded) {
                        runOnUiThread { pushSavedFcmTokenToWebView() }
                    }
                }
            }
        } catch (_: Exception) {}
    }

    private fun pushSavedFcmTokenToWebView() {
        try {
            val tok = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
                .getString("fcm_push_token_v418", "") ?: ""
            if (tok.length >= 20 && ::webView.isInitialized) {
                val qTok = JSONObject.quote(tok)
                webView.post {
                    evalInApp("if(typeof window.onNativeFcmTokenReady==='function') window.onNativeFcmTokenReady($qTok);", null)
                }
            }
        } catch (_: Exception) {}
    }

    private fun handlePushLaunchIntent(intent: Intent?) {
        if (intent == null) return
        val taskId = intent.getStringExtra("remk_push_task_id")
            ?: intent.getStringExtra("taskId")
            ?: ""
        val modKey = intent.getStringExtra("remk_push_module")
            ?: intent.getStringExtra("module")
            ?: ""
        if (taskId.isEmpty() && modKey.isEmpty()) return

        intent.removeExtra("remk_push_task_id")
        intent.removeExtra("taskId")
        intent.removeExtra("remk_push_module")
        intent.removeExtra("module")

        val qTask = JSONObject.quote(taskId)
        val qMod = JSONObject.quote(modKey.ifEmpty { "aufgaben" })
        webView.postDelayed({
            evalInApp("if(typeof window.onNativePushOpenTask==='function') window.onNativePushOpenTask($qTask, $qMod);", null)
        }, 350L)
    }

    private fun createSmartwatchAndLockscreenChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val watchChannel = NotificationChannel(
                WATCH_CHANNEL_ID,
                "RE:MK Smartwatch & Pausen-Timer",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Sendet Pausen-Timer, 1-Tap Satz-Button & Vorauswahl auf Smartwatch und Sperrbildschirm"
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 250, 100, 250, 100, 350)
                lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
            }
            nm.createNotificationChannel(watchChannel)

            val lockChannel = NotificationChannel(
                LOCKSCREEN_COCKPIT_CHANNEL_ID,
                "RE:MK Sperrbildschirm Live-Cockpit",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Zeigt aktuelle Uebung, Zielgewicht und Satz-Button auf dem Sperrbildschirm"
                setShowBadge(false)
                setSound(null, null)
                enableVibration(false)
                lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
            }
            nm.createNotificationChannel(lockChannel)

            val hubPushChannel = NotificationChannel(
                HUB_PUSH_CHANNEL_ID,
                "RE:MK Aufgaben & Erinnerungen",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Echtzeit-Benachrichtigungen fuer neue Aufgaben, Rueckmeldungen & Stupser"
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 180, 90, 220)
                lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
            }
            nm.createNotificationChannel(hubPushChannel)
        }
    }

    private fun requestEssentialRuntimePermissions() {
        val perms = mutableListOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION,
            Manifest.permission.CAMERA,
            Manifest.permission.RECORD_AUDIO
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            perms.add(Manifest.permission.BLUETOOTH_CONNECT)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            perms.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            perms.add(Manifest.permission.ACTIVITY_RECOGNITION)
        }
        val missing = perms.filter {
            ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED
        }
        if (missing.isNotEmpty()) {
            ActivityCompat.requestPermissions(this, missing.toTypedArray(), PERMISSION_REQUEST_CODE)
        }
    }

    private fun initHardwareStepCounter() {
        try {
            sensorManager = getSystemService(Context.SENSOR_SERVICE) as SensorManager
            stepSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
            stepSensor?.let {
                sensorManager?.registerListener(this, it, SensorManager.SENSOR_DELAY_UI)
            }
            pressureSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_PRESSURE)
            pressureSensor?.let {
                sensorManager?.registerListener(this, it, SensorManager.SENSOR_DELAY_NORMAL)
            }
            if (isAutoRunMonitorEnabled()) {
                stepDetectorSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR)
                stepDetectorSensor?.let {
                    sensorManager?.registerListener(this, it, SensorManager.SENSOR_DELAY_NORMAL)
                }
            }
        } catch (_: Exception) {}
    }

    fun isAutoRunMonitorEnabled(): Boolean {
        return getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            .getBoolean("auto_run_monitor_v380", false)
    }

    fun setAutoRunMonitorEnabled(enabled: Boolean) {
        getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            .edit().putBoolean("auto_run_monitor_v380", enabled).apply()
        stepTimestampsMs.clear()
        if (enabled) {
            initHardwareStepCounter()
        } else {
            try {
                stepDetectorSensor?.let { sensorManager?.unregisterListener(this, it) }
            } catch (_: Exception) {}
        }
    }

    fun getCurrentBarometerAltitudeM(): Float = lastBaroAltitudeM

    fun getHealthConnectAvailabilityState(): String {
        return try {
            val status = HealthConnectClient.getSdkStatus(this)
            if (status != HealthConnectClient.SDK_AVAILABLE) return "unavailable"
            val connected = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
                .getBoolean("hc_connected_v380", false)
            if (connected) "connected" else "available"
        } catch (_: Exception) {
            "unavailable"
        }
    }

    fun requestHealthConnectAccess() {
        try {
            if (HealthConnectClient.getSdkStatus(this) == HealthConnectClient.SDK_AVAILABLE) {
                hcPermLauncher.launch(hcPermissions)
            }
        } catch (_: Exception) {}
    }

    private fun mapHealthConnectExerciseToSport(exType: Int): Pair<String, String> {
        return when (exType) {
            ExerciseSessionRecord.EXERCISE_TYPE_HIKING -> Pair("wandern", "🥾 Wandern")
            ExerciseSessionRecord.EXERCISE_TYPE_RUNNING,
            ExerciseSessionRecord.EXERCISE_TYPE_RUNNING_TREADMILL -> Pair("laufen", "🏃 Joggen")
            ExerciseSessionRecord.EXERCISE_TYPE_WALKING -> Pair("spazieren", "🚶 Gehen")
            ExerciseSessionRecord.EXERCISE_TYPE_BIKING -> Pair("rad_outdoor", "🚴 Rad")
            ExerciseSessionRecord.EXERCISE_TYPE_BIKING_STATIONARY -> Pair("spinning", "🚲 Spinning")
            ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_POOL,
            ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_OPEN_WATER -> Pair("schwimmen", "🏊 Schwimmen")
            ExerciseSessionRecord.EXERCISE_TYPE_ROWING_MACHINE -> Pair("rudern", "🚣 Rudern")
            ExerciseSessionRecord.EXERCISE_TYPE_ELLIPTICAL -> Pair("crosstrainer", "🏃‍♂️ Crosstrainer")
            ExerciseSessionRecord.EXERCISE_TYPE_STAIR_CLIMBING,
            ExerciseSessionRecord.EXERCISE_TYPE_STAIR_CLIMBING_MACHINE -> Pair("treppen", "🪜 Stairmaster")
            ExerciseSessionRecord.EXERCISE_TYPE_SOCCER -> Pair("fussball", "⚽ Fußball")
            ExerciseSessionRecord.EXERCISE_TYPE_BOXING,
            ExerciseSessionRecord.EXERCISE_TYPE_MARTIAL_ARTS -> Pair("boxsack", "🥊 Boxsack")
            ExerciseSessionRecord.EXERCISE_TYPE_YOGA,
            ExerciseSessionRecord.EXERCISE_TYPE_STRETCHING -> Pair("yoga", "🧘 Yoga / Mobility")
            else -> Pair("fitnesskurs", "🔥 Ausdauer / Kurs")
        }
    }

    fun syncHealthConnectSessionsToWeb(daysBack: Int) {
        hcScope.launch {
            try {
                if (HealthConnectClient.getSdkStatus(this@MainActivity) != HealthConnectClient.SDK_AVAILABLE) return@launch
                val client = HealthConnectClient.getOrCreate(this@MainActivity)
                val granted = client.permissionController.getGrantedPermissions()
                if (!granted.containsAll(hcPermissions)) return@launch

                getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
                    .edit().putBoolean("hc_connected_v380", true).apply()

                val end = Instant.now()
                val start = end.minus(daysBack.coerceIn(1, 30).toLong(), ChronoUnit.DAYS)

                // v38.3: Tägliche Schritte & Etagen heute aus Health Connect abrufen
                try {
                    val todayStart = LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant()
                    val todayRange = TimeRangeFilter.between(todayStart, end)
                    val todaySteps = client.readRecords(ReadRecordsRequest(StepsRecord::class, todayRange)).records.sumOf { it.count }.toInt()
                    val todayFloors = Math.round(client.readRecords(ReadRecordsRequest(FloorsClimbedRecord::class, todayRange)).records.sumOf { it.floors }).toInt()
                    val prefsHc = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
                    val edHc = prefsHc.edit()
                    edHc.putInt("floors_today_v383", todayFloors)
                    if (todaySteps > prefsHc.getInt("steps_today", 0)) {
                        edHc.putInt("steps_today", todaySteps)
                        edHc.putString("widget_steps", todaySteps.toString())
                    }
                    edHc.apply()
                    RemkWidgetProvider.broadcastUpdateAllWidgets(this@MainActivity)
                    if (webPageLoaded) {
                        webView.post {
                            evalIn360("if(window.REMK_CARDIO_V380) window.REMK_CARDIO_V380.onHealthConnectDailyTotals($todaySteps, $todayFloors);", false)
                        }
                    }
                } catch (_: Exception) {}

                val sessionsResp = client.readRecords(
                    ReadRecordsRequest(ExerciseSessionRecord::class, TimeRangeFilter.between(start, end))
                )
                val outArr = JSONArray()
                for (sess in sessionsResp.records) {
                    val range = TimeRangeFilter.between(sess.startTime, sess.endTime)
                    val durSec = ((sess.endTime.toEpochMilli() - sess.startTime.toEpochMilli()) / 1000L).coerceAtLeast(60L)
                    val (spKey, spLabel) = mapHealthConnectExerciseToSport(sess.exerciseType)

                    var distKm = 0.0
                    try {
                        val dRecs = client.readRecords(ReadRecordsRequest(DistanceRecord::class, range)).records
                        distKm = dRecs.sumOf { it.distance.inKilometers }
                    } catch (_: Exception) {}

                    var elevGainM = 0.0
                    try {
                        val eRecs = client.readRecords(ReadRecordsRequest(ElevationGainedRecord::class, range)).records
                        elevGainM = eRecs.sumOf { it.elevation.inMeters }
                    } catch (_: Exception) {}

                    var kcal = 0.0
                    try {
                        val cRecs = client.readRecords(ReadRecordsRequest(ActiveCaloriesBurnedRecord::class, range)).records
                        kcal = cRecs.sumOf { it.energy.inKilocalories }
                    } catch (_: Exception) {}

                    var hrSum = 0L
                    var hrCnt = 0
                    var maxHr = 0L
                    var minHr = 999L
                    val hrSeries = JSONArray()
                    try {
                        val hrRecs = client.readRecords(ReadRecordsRequest(HeartRateRecord::class, range)).records
                        val startMs = sess.startTime.toEpochMilli()
                        for (hrRec in hrRecs) {
                            for (sample in hrRec.samples) {
                                val bpm = sample.beatsPerMinute
                                hrSum += bpm
                                hrCnt++
                                if (bpm > maxHr) maxHr = bpm
                                if (bpm < minHr) minHr = bpm
                                if (hrSeries.length() < 90) {
                                    val sec = ((sample.time.toEpochMilli() - startMs) / 1000L).coerceAtLeast(0L)
                                    hrSeries.put(JSONArray().put(sec).put(bpm))
                                }
                            }
                        }
                    } catch (_: Exception) {}

                    var floorsCnt = Math.round(elevGainM / 3.0).toInt()
                    try {
                        val flRecs = client.readRecords(ReadRecordsRequest(FloorsClimbedRecord::class, range)).records
                        val flSum = Math.round(flRecs.sumOf { it.floors }).toInt()
                        if (flSum > floorsCnt) floorsCnt = flSum
                    } catch (_: Exception) {}

                    // v38.3: GPS-Strecke & Höhenprofil aus Health Connect ExerciseRoute übernehmen (falls freigegeben)
                    val polyArr = JSONArray()
                    val altArr = JSONArray()
                    try {
                        val routeRes = sess.exerciseRouteResult
                        if (routeRes is ExerciseRouteResult.Data) {
                            val locs = routeRes.exerciseRoute.route
                            if (locs.isNotEmpty()) {
                                val stepPt = (locs.size / 140).coerceAtLeast(1)
                                val startMsR = sess.startTime.toEpochMilli()
                                var iPt = 0
                                while (iPt < locs.size) {
                                    val loc = locs[iPt]
                                    polyArr.put(JSONArray().put(Math.round(loc.latitude * 100000.0) / 100000.0).put(Math.round(loc.longitude * 100000.0) / 100000.0))
                                    val altM = loc.altitude?.inMeters
                                    if (altM != null && altArr.length() < 90) {
                                        val secR = ((loc.time.toEpochMilli() - startMsR) / 1000L).coerceAtLeast(0L)
                                        altArr.put(JSONArray().put(secR).put(Math.round(altM)))
                                    }
                                    iPt += stepPt
                                }
                            }
                        }
                    } catch (_: Exception) {}

                    val obj = JSONObject().apply {
                        put("id", "hc_" + sess.metadata.id)
                        put("sport", spKey)
                        put("sportLabel", spLabel)
                        put("startedAt", sess.startTime.toString())
                        put("endedAt", sess.endTime.toString())
                        put("durationSec", durSec)
                        put("movingSec", durSec)
                        put("distanceKm", Math.round(distKm * 100.0) / 100.0)
                        put("elevGainM", Math.round(elevGainM))
                        put("floors", floorsCnt)
                        put("avgHr", if (hrCnt > 0) (hrSum / hrCnt) else 0)
                        put("maxHr", maxHr)
                        put("minHr", if (minHr < 900) minHr else 0)
                        put("kcal", Math.round(kcal))
                        put("hrSeries", hrSeries)
                        if (polyArr.length() > 1) put("poly", polyArr)
                        if (altArr.length() > 1) put("altSeries", altArr)
                        put("note", sess.title ?: "Health Connect Import")
                        put("source", "health_connect")
                    }
                    outArr.put(obj)
                }

                val payloadStr = JSONObject.quote(outArr.toString())
                if (webPageLoaded) {
                    webView.post {
                        evalIn360("if(window.REMK_CARDIO_V380) window.REMK_CARDIO_V380.onHealthConnectSessions($payloadStr);", false)
                    }
                }
            } catch (_: Exception) {}
        }
    }

    override fun onSensorChanged(event: SensorEvent?) {
        if (event?.sensor?.type == Sensor.TYPE_STEP_COUNTER) {
            val totalBootSteps = event.values[0].toInt()
            val prefs = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            val todayKey = "step_baseline_" + java.text.SimpleDateFormat("yyyyMMdd", Locale.GERMANY).format(java.util.Date())
            prefs.edit().putInt("last_raw_boot_steps", totalBootSteps).apply()
            var baseline = prefs.getInt(todayKey, -1)
            val savedManualFloor = prefs.getInt("steps_today", 0).coerceAtLeast(0)
            if (baseline < 0 || totalBootSteps < baseline) {
                baseline = (totalBootSteps - savedManualFloor).coerceAtLeast(0)
                prefs.edit().putInt(todayKey, baseline).apply()
            }
            val todaySteps = (totalBootSteps - baseline).coerceAtLeast(savedManualFloor)
            prefs.edit()
                .putInt("steps_today", todaySteps)
                .putString("widget_steps", todaySteps.toString())
                .apply()

            RemkWidgetProvider.broadcastUpdateAllWidgets(this)

            if (webPageLoaded) {
                webView.post {
                    evalIn360("if(typeof window.onNativeAndroidStepsUpdated==='function') window.onNativeAndroidStepsUpdated($todaySteps);", false)
                    evalInApp("try{localStorage.setItem('remk_steps_today','$todaySteps');localStorage.setItem('remk_daily_steps_count','$todaySteps');if(window.REMK_APP&&window.REMK_APP.render)window.REMK_APP.render();}catch(e){}", null)
                }
            }
        } else if (event?.sensor?.type == Sensor.TYPE_PRESSURE) {
            val hPa = event.values[0]
            if (hPa in 300f..1100f) {
                lastBaroAltitudeM = SensorManager.getAltitude(SensorManager.PRESSURE_STANDARD_ATMOSPHERE, hPa)
            }
        } else if (event?.sensor?.type == Sensor.TYPE_STEP_DETECTOR && isAutoRunMonitorEnabled()) {
            val nowMs = System.currentTimeMillis()
            stepTimestampsMs.addLast(nowMs)
            val cutoffMs = nowMs - 90_000L
            while (stepTimestampsMs.isNotEmpty() && stepTimestampsMs.first() < cutoffMs) {
                stepTimestampsMs.removeFirst()
            }
            if (stepTimestampsMs.size >= 218 && (nowMs - lastAutoRunTriggerMs) > 600_000L) {
                val spanSec = ((nowMs - stepTimestampsMs.first()) / 1000.0).coerceAtLeast(1.0)
                val spm = ((stepTimestampsMs.size / spanSec) * 60.0).toInt()
                if (spanSec >= 75.0 && spm >= 145) {
                    lastAutoRunTriggerMs = nowMs
                    val estKm = Math.round((stepTimestampsMs.size * 0.00105) * 100.0) / 100.0
                    if (webPageLoaded) {
                        webView.post {
                            evalIn360("if(window.REMK_CARDIO_V380) window.REMK_CARDIO_V380.onNativeAutoRunDetected($spm, ${spanSec.toInt()}, $estKm);", true)
                        }
                    }
                }
            }
        }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == WEBVIEW_CAMERA_PERM_CODE) {
            val req = pendingWebViewPermRequest
            pendingWebViewPermRequest = null
            if (req != null) {
                if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                    req.grant(req.resources)
                } else {
                    req.deny()
                }
            }
            return
        }
        if (requestCode == VOICE_AUDIO_PERM_CODE) {
            if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                startNativeVoiceRecognition(pendingVoiceLangTag)
            } else {
                dispatchVoiceStateToWeb("error", "Mikrofon-Berechtigung wurde nicht erteilt.")
            }
            return
        }
        if (requestCode == PERMISSION_REQUEST_CODE) {
            initHardwareStepCounter()
            pushSavedHardwareStepsToWebView()
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == CREATE_DOCUMENT_REQUEST_CODE) {
            if (resultCode == Activity.RESULT_OK && data?.data != null) {
                val uri = data.data!!
                try {
                    val takeFlags = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                    contentResolver.takePersistableUriPermission(uri, takeFlags)
                } catch (_: Exception) {}
                try {
                    pendingExportBytes?.let { bytes ->
                        contentResolver.openOutputStream(uri, "wt")?.use { out ->
                            out.write(bytes)
                            out.flush()
                        }
                    }
                    if (pendingExportIsBackup) {
                        getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
                            .edit()
                            .putString("linked_backup_uri_v269", uri.toString())
                            .apply()
                    }
                } catch (_: Exception) {}
            }
            pendingExportBytes = null
            pendingExportIsBackup = false
        }
    }

    private fun ensureNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                this, Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                notifPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    private fun sanitizeId(raw: String): String =
        raw.replace(Regex("[^a-zA-Z0-9_-]"), "_").ifBlank { "default" }

    private fun queryDisplayName(uri: Uri): String? {
        return try {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst()) c.getString(0) else null
            }
        } catch (_: Exception) { null }
    }

    private fun readPdfPageCount(pdfFile: File): Int {
        if (!pdfFile.exists()) return 0
        ParcelFileDescriptor.open(pdfFile, ParcelFileDescriptor.MODE_READ_ONLY).use { pfd ->
            PdfRenderer(pfd).use { return it.pageCount }
        }
    }

    private fun readAudioDurationSec(audioFile: File): Int {
        val mmr = MediaMetadataRetriever()
        return try {
            mmr.setDataSource(audioFile.absolutePath)
            val ms = mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
            (ms / 1000L).toInt()
        } catch (_: Exception) {
            0
        } finally {
            try { mmr.release() } catch (_: Exception) {}
        }
    }

    private fun closeCachedPdfDoc() {
        synchronized(pdfTextLock) {
            try { cachedPdfDoc?.close() } catch (_: Exception) {}
            cachedPdfDoc = null
            cachedPdfDocId = null
            cachedPdfDocLen = -1L
        }
    }

    private data class PdfHighlightResult(
        val rects: List<RectF>,
        val matchedTerms: List<String>
    )

    private fun normalizeSearchText(raw: String): String {
        return raw.lowercase(Locale.GERMAN)
            .replace('–', '-')
            .replace('—', '-')
            .replace('−', '-')
            .replace('\u00AD', ' ')
            .replace(Regex("[\u00A0\\s]+"), " ")
            .trim()
    }

    private fun findPdfHighlightRects(
        pdfFile: File,
        cid: String,
        pageNumOneBased: Int,
        rawQueries: List<String>
    ): PdfHighlightResult {
        val cleanedQueries = rawQueries
            .map { normalizeSearchText(it) }
            .filter { it.length >= 2 }
            .distinct()
            .take(10)
        if (cleanedQueries.isEmpty() || !pdfFile.exists()) {
            return PdfHighlightResult(emptyList(), emptyList())
        }

        return synchronized(pdfTextLock) {
            try {
                val fileLen = pdfFile.length()
                if (cachedPdfDoc == null || cachedPdfDocId != cid || cachedPdfDocLen != fileLen) {
                    try { cachedPdfDoc?.close() } catch (_: Exception) {}
                    cachedPdfDoc = PDDocument.load(pdfFile)
                    cachedPdfDocId = cid
                    cachedPdfDocLen = fileLen
                }
                val doc = cachedPdfDoc ?: return@synchronized PdfHighlightResult(emptyList(), emptyList())
                val safePage = pageNumOneBased.coerceIn(1, doc.numberOfPages.coerceAtLeast(1))

                val chars = StringBuilder()
                val posMap = ArrayList<TextPosition?>()

                val stripper = object : PDFTextStripper() {
                    override fun writeString(text: String?, textPositions: MutableList<TextPosition>?) {
                        if (text.isNullOrEmpty() || textPositions.isNullOrEmpty()) return
                        if (chars.isNotEmpty() && chars.last() != ' ') {
                            chars.append(' ')
                            posMap.add(null)
                        }
                        var tpIdx = 0
                        for (tp in textPositions) {
                            val uni = tp.unicode ?: ""
                            if (uni.isEmpty()) continue
                            for (ch in uni) {
                                val c = when (ch) {
                                    '–', '—', '−' -> '-'
                                    '\u00A0' -> ' '
                                    else -> ch.lowercaseChar()
                                }
                                chars.append(c)
                                posMap.add(tp)
                            }
                            tpIdx++
                        }
                    }
                }
                stripper.sortByPosition = true
                stripper.startPage = safePage
                stripper.endPage = safePage
                stripper.getText(doc)

                val pageText = chars.toString()
                if (pageText.isBlank()) return@synchronized PdfHighlightResult(emptyList(), emptyList())

                val foundRects = ArrayList<RectF>()
                val matchedTerms = LinkedHashSet<String>()

                for (q in cleanedQueries) {
                    if (foundRects.size >= 16) break
                    var searchFrom = 0
                    var termHits = 0
                    while (termHits < 4 && foundRects.size < 16) {
                        val hit = pageText.indexOf(q, searchFrom)
                        if (hit < 0) break
                        val endIdx = (hit + q.length - 1).coerceAtMost(posMap.size - 1)
                        searchFrom = hit + q.length

                        // Group matched TextPositions into visual lines
                        var curLeft = Float.MAX_VALUE
                        var curTop = Float.MAX_VALUE
                        var curRight = -1f
                        var curBottom = -1f
                        var prevY = Float.NaN
                        var pageW = 1f
                        var pageH = 1f

                        fun flushLineRect() {
                            if (curRight > curLeft && curBottom > curTop && pageW > 0f && pageH > 0f) {
                                val padX = 2.5f / pageW
                                val padY = 1.8f / pageH
                                val r = RectF(
                                    (curLeft / pageW - padX).coerceIn(0f, 1f),
                                    (curTop / pageH - padY).coerceIn(0f, 1f),
                                    (curRight / pageW + padX).coerceIn(0f, 1f),
                                    (curBottom / pageH + padY).coerceIn(0f, 1f)
                                )
                                // Avoid exact duplicate rects
                                val dup = foundRects.any { ex ->
                                    kotlin.math.abs(ex.left - r.left) < 0.015f &&
                                    kotlin.math.abs(ex.top - r.top) < 0.012f &&
                                    kotlin.math.abs(ex.right - r.right) < 0.025f
                                }
                                if (!dup) foundRects.add(r)
                            }
                            curLeft = Float.MAX_VALUE
                            curTop = Float.MAX_VALUE
                            curRight = -1f
                            curBottom = -1f
                        }

                        for (idx in hit..endIdx) {
                            val tp = posMap[idx] ?: continue
                            val pw = tp.pageWidth
                            val ph = tp.pageHeight
                            if (pw <= 0f || ph <= 0f) continue
                            pageW = pw
                            pageH = ph
                            val y = tp.yDirAdj
                            val h = tp.heightDir.coerceAtLeast(tp.fontSizeInPt.coerceAtLeast(8f) * 0.75f)
                            if (!prevY.isNaN() && kotlin.math.abs(y - prevY) > maxOf(6f, h * 0.9f)) {
                                flushLineRect()
                            }
                            prevY = y
                            val x1 = tp.xDirAdj
                            val x2 = x1 + tp.widthDirAdj
                            val y1 = (y - h * 1.12f).coerceAtLeast(0f)
                            val y2 = (y + h * 0.28f).coerceAtMost(ph)
                            if (x1 < curLeft) curLeft = x1
                            if (y1 < curTop) curTop = y1
                            if (x2 > curRight) curRight = x2
                            if (y2 > curBottom) curBottom = y2
                        }
                        flushLineRect()
                        matchedTerms.add(q)
                        termHits++
                    }
                    // If we already found a long high-precision match (>= 10 chars), stop early after 3 matched terms
                    if (matchedTerms.size >= 3 && foundRects.size >= 3) break
                }
                PdfHighlightResult(foundRects, matchedTerms.toList())
            } catch (_: Exception) {
                PdfHighlightResult(emptyList(), emptyList())
            }
        }
    }

    inner class OtlAndroidBridge {

        @JavascriptInterface
        fun isNativeApp(): Boolean = true

        // ---- PDF ENGINE ----
        @JavascriptInterface
        fun pickCoursePdf(courseId: String) {
            pendingPdfCourseId = courseId
            runOnUiThread { nativePdfPicker.launch(arrayOf("application/pdf")) }
        }

        @JavascriptInterface
        fun getCoursePdfInfo(courseId: String): String {
            val cid = sanitizeId(courseId)
            val pdfFile = File(File(filesDir, "course_pdfs"), "$cid.pdf")
            val json = JSONObject()
            if (!pdfFile.exists()) {
                return json.put("hasPdf", false).put("name", "").put("pages", 0).toString()
            }
            val name = getSharedPreferences("remk_study_prefs", MODE_PRIVATE)
                .getString("pdf_name_$cid", "Skript.pdf") ?: "Skript.pdf"
            val pages = try { readPdfPageCount(pdfFile) } catch (_: Exception) { 0 }
            return json.put("hasPdf", pages > 0).put("name", name).put("pages", pages).toString()
        }

        @JavascriptInterface
        fun renderPdfPageAsync(courseId: String, pageNum: Int) {
            renderPdfPageWithHighlightAsync(courseId, pageNum, "")
        }

        @JavascriptInterface
        fun renderPdfPageWithHighlightAsync(courseId: String, pageNum: Int, queriesPipe: String) {
            val cid = sanitizeId(courseId)
            val queries = queriesPipe.split("||").map { it.trim() }.filter { it.length >= 2 }
            ioExecutor.execute {
                val pdfFile = File(File(filesDir, "course_pdfs"), "$cid.pdf")
                if (!pdfFile.exists()) {
                    runOnUiThread {
                        evalInApp(
                            "if(window.onNativePdfPageRendered){window.onNativePdfPageRendered($pageNum,'','PDF nicht gefunden','{}');}",
                            null
                        )
                    }
                    return@execute
                }
                try {
                    ParcelFileDescriptor.open(pdfFile, ParcelFileDescriptor.MODE_READ_ONLY).use { pfd ->
                        PdfRenderer(pfd).use { renderer ->
                            val idx = (pageNum - 1).coerceIn(0, (renderer.pageCount - 1).coerceAtLeast(0))
                            val actualPage = idx + 1
                            renderer.openPage(idx).use { page ->
                                // High-res 2000px render for razor-sharp pinch-to-zoom!
                                val targetW = 2000
                                val scale = targetW.toFloat() / page.width.toFloat().coerceAtLeast(1f)
                                val targetH = (page.height * scale).toInt().coerceAtLeast(1)
                                val bmp = Bitmap.createBitmap(targetW, targetH, Bitmap.Config.ARGB_8888)
                                val canvas = Canvas(bmp)
                                canvas.drawColor(Color.WHITE)
                                page.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)

                                val hl = if (queries.isNotEmpty()) {
                                    findPdfHighlightRects(pdfFile, cid, actualPage, queries)
                                } else {
                                    PdfHighlightResult(emptyList(), emptyList())
                                }

                                var firstY = -1f
                                var firstX = -1f
                                if (hl.rects.isNotEmpty()) {
                                    // Authentic translucent yellow Textmarker (MULTIPLY keeps black text razor-sharp!)
                                    val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                                        color = Color.rgb(255, 240, 82)
                                        style = Paint.Style.FILL
                                        xfermode = PorterDuffXfermode(PorterDuff.Mode.MULTIPLY)
                                    }
                                    val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                                        color = Color.argb(190, 245, 158, 11)
                                        style = Paint.Style.STROKE
                                        strokeWidth = 3f
                                    }
                                    val sortedRects = hl.rects.sortedBy { it.top }
                                    firstY = ((sortedRects.first().top + sortedRects.first().bottom) * 0.5f).coerceIn(0f, 1f)
                                    firstX = ((sortedRects.first().left + sortedRects.first().right) * 0.5f).coerceIn(0f, 1f)
                                    for (nr in sortedRects) {
                                        val pxRect = RectF(
                                            nr.left * targetW,
                                            nr.top * targetH,
                                            nr.right * targetW,
                                            nr.bottom * targetH
                                        )
                                        canvas.drawRoundRect(pxRect, 8f, 8f, fillPaint)
                                        canvas.drawLine(pxRect.left, pxRect.bottom, pxRect.right, pxRect.bottom, borderPaint)
                                    }
                                }

                                val meta = JSONObject().apply {
                                    put("count", hl.rects.size)
                                    put("firstY", firstY.toDouble())
                                    put("firstX", firstX.toDouble())
                                    put("matched", org.json.JSONArray(hl.matchedTerms))
                                }

                                val baos = ByteArrayOutputStream()
                                bmp.compress(Bitmap.CompressFormat.JPEG, 88, baos)
                                bmp.recycle()
                                val b64 = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP)
                                val dataUrl = JSONObject.quote("data:image/jpeg;base64,$b64")
                                val metaStr = JSONObject.quote(meta.toString())
                                runOnUiThread {
                                    evalInApp(
                                        "if(window.onNativePdfPageRendered){window.onNativePdfPageRendered($actualPage,$dataUrl,'',$metaStr);}",
                                        null
                                    )
                                }
                            }
                        }
                    }
                } catch (e: Exception) {
                    val err = JSONObject.quote(e.message ?: "Render-Fehler")
                    runOnUiThread {
                        evalInApp(
                            "if(window.onNativePdfPageRendered){window.onNativePdfPageRendered($pageNum,'',$err,'{}');}",
                            null
                        )
                    }
                }
            }
        }

        @JavascriptInterface
        fun removeCoursePdf(courseId: String) {
            closeCachedPdfDoc()
            val cid = sanitizeId(courseId)
            File(File(filesDir, "course_pdfs"), "$cid.pdf").delete()
        }

        // ---- AUDIOBOOK FOREGROUND SERVICE ----
        @JavascriptInterface
        fun pickCourseAudio(courseId: String) {
            pendingAudioCourseId = courseId
            runOnUiThread {
                ensureNotificationPermission()
                nativeAudioPicker.launch(arrayOf("audio/*"))
            }
        }

        @JavascriptInterface
        fun audioPlayNative(courseId: String, trackId: String, title: String, startPosMs: Int, speed: Float) {
            val cid = sanitizeId(courseId)
            val tid = sanitizeId(trackId)
            val savedPath = getSharedPreferences("remk_study_prefs", MODE_PRIVATE)
                .getString("aud_path_${cid}_$tid", null)
            val file = if (savedPath != null) File(savedPath) else {
                File(File(filesDir, "course_audio"), cid).listFiles()?.firstOrNull { it.name.startsWith(tid) }
            }
            if (file == null || !file.exists()) {
                runOnUiThread {
                    evalInApp(
                        "if(window.showToast){window.showToast('Audiodatei nicht gefunden - bitte neu verknüpfen');}",
                        null
                    )
                }
                return
            }
            runOnUiThread {
                ensureNotificationPermission()
                val i = Intent(this@MainActivity, StudyAudioService::class.java).apply {
                    action = StudyAudioService.ACTION_PLAY_FILE
                    putExtra(StudyAudioService.EXTRA_FILE_PATH, file.absolutePath)
                    putExtra(StudyAudioService.EXTRA_TRACK_ID, trackId)
                    putExtra(StudyAudioService.EXTRA_TITLE, title)
                    putExtra(StudyAudioService.EXTRA_POS_MS, startPosMs)
                    putExtra(StudyAudioService.EXTRA_SPEED, speed)
                }
                ContextCompat.startForegroundService(this@MainActivity, i)
            }
        }

        @JavascriptInterface
        fun audioToggleNative() {
            val i = Intent(this@MainActivity, StudyAudioService::class.java).apply {
                action = StudyAudioService.ACTION_TOGGLE
            }
            startService(i)
        }

        @JavascriptInterface
        fun audioSeekNative(posMs: Int) {
            val i = Intent(this@MainActivity, StudyAudioService::class.java).apply {
                action = StudyAudioService.ACTION_SEEK
                putExtra(StudyAudioService.EXTRA_POS_MS, posMs)
            }
            startService(i)
        }

        @JavascriptInterface
        fun audioSetSpeedNative(speed: Float) {
            val i = Intent(this@MainActivity, StudyAudioService::class.java).apply {
                action = StudyAudioService.ACTION_SPEED
                putExtra(StudyAudioService.EXTRA_SPEED, speed)
            }
            startService(i)
        }

        @JavascriptInterface
        fun audioStopNative() {
            val i = Intent(this@MainActivity, StudyAudioService::class.java).apply {
                action = StudyAudioService.ACTION_STOP
            }
            startService(i)
        }

        @JavascriptInterface
        fun removeCourseAudio(courseId: String, trackId: String) {
            val cid = sanitizeId(courseId)
            val tid = sanitizeId(trackId)
            val prefs = getSharedPreferences("remk_study_prefs", MODE_PRIVATE)
            val savedPath = prefs.getString("aud_path_${cid}_$tid", null)
            if (savedPath != null) File(savedPath).delete()
            prefs.edit().remove("aud_path_${cid}_$tid").apply()
        }

        // ---- ACTIVE-RECALL NATIVE TEXT-TO-SPEECH ----
        @JavascriptInterface
        fun speakStudyText(text: String, rate: Float, utteranceId: String) {
            runOnUiThread {
                if (!ttsReady) {
                    val qId = JSONObject.quote(utteranceId)
                    evalInApp("if(window.onNativeTtsDone){window.onNativeTtsDone($qId);}", null)
                    return@runOnUiThread
                }
                tts?.setSpeechRate(rate.coerceIn(0.6f, 1.8f))
                tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId)
            }
        }

        // ---- SHARE / HAPTIC / THEME ----
        @JavascriptInterface
        fun saveOrShareNativeFile(filename: String, mimeType: String, content: String) {
            ioExecutor.execute {
                try {
                    val safeFile = filename.replace(Regex("[^a-zA-Z0-9._-]"), "_")
                    val dir = File(cacheDir, "exports").apply { mkdirs() }
                    val out = File(dir, safeFile)
                    out.writeText(content, Charsets.UTF_8)
                    val uri = FileProvider.getUriForFile(
                        this@MainActivity,
                        "${packageName}.fileprovider",
                        out
                    )
                    runOnUiThread {
                        val shareIntent = Intent(Intent.ACTION_SEND).apply {
                            type = mimeType.ifBlank { "application/octet-stream" }
                            putExtra(Intent.EXTRA_STREAM, uri)
                            putExtra(Intent.EXTRA_SUBJECT, safeFile)
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        }
                        startActivity(Intent.createChooser(shareIntent, "Datei speichern oder teilen"))
                    }
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun triggerHaptic(kind: String) {
            runOnUiThread {
                val code = when (kind) {
                    "ok" -> HapticFeedbackConstants.CONFIRM
                    "err" -> HapticFeedbackConstants.REJECT
                    else -> HapticFeedbackConstants.KEYBOARD_TAP
                }
                webView.performHapticFeedback(code)
            }
        }

        @JavascriptInterface
        fun removeAllCourseMedia(courseId: String) {
            ioExecutor.execute {
                try {
                    val cid = sanitizeId(courseId)
                    closeCachedPdfDoc()
                    File(File(filesDir, "course_pdfs"), "$cid.pdf").delete()
                    val audioDir = File(File(filesDir, "course_audio"), cid)
                    if (audioDir.exists()) audioDir.deleteRecursively()
                    val imgDir = File(File(filesDir, "course_images"), cid)
                    if (imgDir.exists()) imgDir.deleteRecursively()
                    val prefs = getSharedPreferences("remk_study_prefs", MODE_PRIVATE)
                    val editor = prefs.edit().remove("pdf_name_$cid")
                    prefs.all.keys.filter { it.startsWith("aud_path_${cid}_") }.forEach { editor.remove(it) }
                    editor.apply()
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun startNativeTtsQueue(queueJson: String, pauseSec: Int, rate: Float) {
            runOnUiThread { ensureNotificationPermission() }
            val i = Intent(this@MainActivity, StudyAudioService::class.java).apply {
                action = StudyAudioService.ACTION_TTS_START
                putExtra(StudyAudioService.EXTRA_TTS_QUEUE, queueJson)
                putExtra(StudyAudioService.EXTRA_TTS_PAUSE, pauseSec)
                putExtra(StudyAudioService.EXTRA_TTS_RATE, rate)
            }
            ContextCompat.startForegroundService(this@MainActivity, i)
        }

        @JavascriptInterface
        fun skipNativeTts() {
            val i = Intent(this@MainActivity, StudyAudioService::class.java).apply {
                action = StudyAudioService.ACTION_TTS_SKIP
            }
            startService(i)
        }

        @JavascriptInterface
        fun stopNativeTts() {
            val i = Intent(this@MainActivity, StudyAudioService::class.java).apply {
                action = StudyAudioService.ACTION_TTS_STOP
            }
            startService(i)
        }

        @JavascriptInterface
        fun updateWidgetSnapshot(dueCount: Int, unsureCount: Int, countdownText: String, courseTitle: String) {
            val prefs = getSharedPreferences("remk_study_prefs", MODE_PRIVATE)
            prefs.edit()
                .putInt("widget_due", dueCount)
                .putInt("widget_unsure", unsureCount)
                .putString("widget_countdown", countdownText)
                .putString("widget_course", courseTitle)
                .apply()
            runOnUiThread {
                try { RemkWidgetProvider.broadcastUpdateAllWidgets(this@MainActivity) } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun pickCourseImages(courseId: String, targetKey: String) {
            pendingImgCourseId = courseId
            pendingImgTargetKey = targetKey
            runOnUiThread { nativeImagePicker.launch(arrayOf("image/*")) }
        }

        @JavascriptInterface
        fun loadCourseImageAsync(courseId: String, imgId: String) {
            ioExecutor.execute {
                val cid = sanitizeId(courseId)
                val iid = sanitizeId(imgId)
                val file = File(File(File(filesDir, "course_images"), cid), "$iid.jpg")
                val dataUrl = if (file.exists()) {
                    try { "data:image/jpeg;base64," + Base64.encodeToString(file.readBytes(), Base64.NO_WRAP) }
                    catch (_: Exception) { "" }
                } else ""
                val qId = JSONObject.quote(imgId)
                val qUrl = JSONObject.quote(dataUrl)
                runOnUiThread {
                    evalInApp("if(window.onNativeImageLoaded){window.onNativeImageLoaded($qId,$qUrl);}", null)
                }
            }
        }

        @JavascriptInterface
        fun deleteCourseImage(courseId: String, imgId: String) {
            ioExecutor.execute {
                val cid = sanitizeId(courseId)
                val iid = sanitizeId(imgId)
                File(File(File(filesDir, "course_images"), cid), "$iid.jpg").delete()
            }
        }

        @JavascriptInterface
        fun renderPdfPagesBatchAsync(courseId: String, startPage: Int, endPage: Int, reqId: String) {
            ioExecutor.execute {
                try {
                    val cid = sanitizeId(courseId)
                    val pdfFile = File(File(filesDir, "course_pdfs"), "$cid.pdf")
                    if (!pdfFile.exists()) {
                        val qReq = JSONObject.quote(reqId)
                        runOnUiThread {
                            evalInApp("if(window.onNativePdfBatchReady){window.onNativePdfBatchReady($qReq,'[]','Kein PDF verknüpft.');}", null)
                        }
                        return@execute
                    }
                    val arr = org.json.JSONArray()
                    ParcelFileDescriptor.open(pdfFile, ParcelFileDescriptor.MODE_READ_ONLY).use { pfd ->
                        PdfRenderer(pfd).use { renderer ->
                            val total = renderer.pageCount
                            val from = startPage.coerceIn(1, total)
                            val to = endPage.coerceIn(from, (from + 9).coerceAtMost(total))
                            for (pg in from..to) {
                                renderer.openPage(pg - 1).use { page ->
                                    val maxW = 1024
                                    val scale = (maxW.toFloat() / page.width.toFloat()).coerceAtMost(1.8f)
                                    val w = (page.width * scale).toInt().coerceAtLeast(1)
                                    val h = (page.height * scale).toInt().coerceAtLeast(1)
                                    val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
                                    Canvas(bmp).drawColor(Color.WHITE)
                                    page.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                                    val baos = ByteArrayOutputStream()
                                    bmp.compress(Bitmap.CompressFormat.JPEG, 76, baos)
                                    bmp.recycle()
                                    val o = JSONObject()
                                    o.put("page", pg)
                                    o.put("base64", Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP))
                                    arr.put(o)
                                }
                            }
                        }
                    }
                    val qReq = JSONObject.quote(reqId)
                    val qArr = JSONObject.quote(arr.toString())
                    runOnUiThread {
                        evalInApp("if(window.onNativePdfBatchReady){window.onNativePdfBatchReady($qReq,$qArr,'');}", null)
                    }
                } catch (e: Exception) {
                    val qReq = JSONObject.quote(reqId)
                    val qErr = JSONObject.quote(e.message ?: "Fehler beim PDF-Export")
                    runOnUiThread {
                        evalInApp("if(window.onNativePdfBatchReady){window.onNativePdfBatchReady($qReq,'[]',$qErr);}", null)
                    }
                }
            }
        }

        @JavascriptInterface
        fun setSmartReminder(enabled: Boolean, hour: Int, minute: Int) {
            runOnUiThread {
                if (enabled) ensureNotificationPermission()
                StudyReminderReceiver.scheduleNext(this@MainActivity, enabled, hour, minute)
            }
        }

        @JavascriptInterface
        fun markStudiedToday(isoDate: String) {
            getSharedPreferences("remk_study_prefs", MODE_PRIVATE)
                .edit().putString("last_studied_iso", isoDate).apply()
        }

        @JavascriptInterface
        fun readClipboardText(): String {
            return try {
                val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                val item = cm.primaryClip?.getItemAt(0)
                item?.coerceToText(this@MainActivity)?.toString() ?: ""
            } catch (_: Exception) { "" }
        }

        @JavascriptInterface
        fun setNativeTheme(isDark: Boolean) {
            runOnUiThread {
                val bgColor = Color.parseColor(if (isDark) "#070B12" else "#FFFFFF")
                rootContainer.setBackgroundColor(bgColor)
                val ctrl = WindowInsetsControllerCompat(window, window.decorView)
                ctrl.isAppearanceLightStatusBars = !isDark
                ctrl.isAppearanceLightNavigationBars = !isDark
            }
        }
    }

    // =========================================================================
    // RE:MK v41.6 — Iframe- & REMK_BUS-Aware JS Callback Dispatcher
    // =========================================================================
    private fun evalInApp(script: String, callback: ValueCallback<String>?) {
        if (callback != null) {
            webView.evaluateJavascript(script, callback)
            return
        }
        val quoted = JSONObject.quote(script)
        val wrapped = """
            (function(){
              var code = $quoted;
              try { (new Function(code))(); } catch(e) {}
              ['subapp-frame-study', 'subapp-frame-360'].forEach(function(id){
                try {
                  var f = document.getElementById(id);
                  if (f && f.contentWindow && f.contentWindow.Function) {
                    f.contentWindow.Function(code)();
                  }
                } catch(e) {}
              });
            })();
        """.trimIndent()
        webView.evaluateJavascript(wrapped, null)
    }

    private fun evalIn360(script: String, autoLaunch: Boolean) {
        val quoted = JSONObject.quote(script)
        val launchFlag = if (autoLaunch) "true" else "false"
        val wrapped = """
            (function(){
              var code = $quoted;
              if (window.REMK_BUS && typeof window.REMK_BUS.dispatchFromNative === 'function') {
                window.REMK_BUS.dispatchFromNative('360', code, { autoLaunch: $launchFlag });
              } else {
                try {
                  var f = document.getElementById('subapp-frame-360');
                  if (f && f.contentWindow && f.contentWindow.Function) {
                    f.contentWindow.Function(code)();
                  }
                } catch(e) {}
              }
            })();
        """.trimIndent()
        webView.evaluateJavascript(wrapped, null)
    }

    // =========================================================================
    // RE:MK v44.1 — RevenueCat Android SDK Initialisierung & JS-Billing-Callback
    // =========================================================================
    private fun initRevenueCatSdk() {
        try {
            val apiKey = BuildConfig.REVENUECAT_ANDROID_API_KEY.trim()
            if (apiKey.length < 12) return
            if (!Purchases.isConfigured) {
                Purchases.logLevel = LogLevel.WARN
                Purchases.configure(
                    PurchasesConfiguration.Builder(applicationContext, apiKey).build()
                )
            }
        } catch (_: Exception) {}
    }

    internal fun dispatchBillingCallback(reqId: String, payloadJson: String) {
        if (reqId.isBlank()) return
        val safeId = JSONObject.quote(reqId)
        val safePayload = JSONObject.quote(payloadJson)
        val js = "if(window.REMK_NATIVE && typeof window.REMK_NATIVE._resolveNativeBilling==='function'){window.REMK_NATIVE._resolveNativeBilling($safeId, $safePayload);}"
        runOnUiThread {
            try {
                webView.evaluateJavascript(js, null)
            } catch (_: Exception) {}
        }
    }
}

class RemkNativeBridge(private val activity: MainActivity) {
    private val context: Context = activity.applicationContext
    private val prefs = context.getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
    private val handler = Handler(Looper.getMainLooper())
    private var scheduledTimerRunnable: Runnable? = null

    @JavascriptInterface
    fun isNativeApp(): Boolean = true


    @JavascriptInterface
    fun setLockscreenConfigJson(jsonPayload: String): Boolean {
        return try {
            RemkLockscreenManager.saveAndApplyConfig(context, jsonPayload)
            true
        } catch (e: Exception) { false }
    }

    @JavascriptInterface
    fun getLockscreenConfigJson(): String {
        return RemkLockscreenManager.getConfigJson(context)
    }

    @JavascriptInterface
    fun openLockscreenNow(mode: String, durationMinutes: Int) {
        try {
            RemkLockscreenManager.startLockscreenNow(context, mode, durationMinutes)
            activity.runOnUiThread {
                activity.startActivity(Intent(activity, RemkLockscreenActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
                    putExtra("remk_lock_mode", mode)
                })
            }
        } catch (e: Exception) {}
    }

    @JavascriptInterface
    fun stopLockscreenNow() {
        try {
            RemkLockscreenManager.stopLockscreenMode(context)
        } catch (e: Exception) {}
        handler.post { activity.clearLockscreenSession(dismissNotification = true) }
    }

    @JavascriptInterface
    fun openAndroidLockscreenPermissions() {
        activity.runOnUiThread {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    val am = context.getSystemService(Context.ALARM_SERVICE) as? android.app.AlarmManager
                    if (am != null && !am.canScheduleExactAlarms()) {
                        activity.startActivity(Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                            data = Uri.parse("package:${context.packageName}")
                        })
                        return@runOnUiThread
                    }
                }
                activity.startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.parse("package:${context.packageName}")
                })
            } catch (e: Exception) {}
        }
    }

    @JavascriptInterface
    fun openNativeQuickInput(quickMode: String) {
        activity.runOnUiThread {
            try {
                activity.startActivity(Intent(activity, RemkQuickInputActivity::class.java).apply {
                    putExtra("remk_quick_mode", quickMode)
                })
            } catch (e: Exception) {}
        }
    }

    @JavascriptInterface
    fun setNativeThemeMode(isDark: Boolean) {
        try {
            prefs.edit().putBoolean("remk_native_theme_is_dark", isDark).apply()
            activity.runOnUiThread {
                activity.applyNativeThemeChrome(isDark)
            }
        } catch (e: Exception) {}
    }

    @JavascriptInterface
    fun saveAutoBackupPayload(jsonPayload: String): Boolean {
        return try {
            prefs.edit().putString("auto_backup_latest_v269", jsonPayload).apply()
            val docsDir = context.getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS) ?: context.filesDir
            if (!docsDir.exists()) docsDir.mkdirs()
            val backupFile = File(docsDir, "REMK_Auto_Backup_Latest.json")
            backupFile.writeText(jsonPayload, Charsets.UTF_8)

            // Falls der Nutzer eine Cloud-/Ordner-Datei verknüpft hat, aktualisiere sie direkt lautlos!
            val linkedUriStr = prefs.getString("linked_backup_uri_v269", "") ?: ""
            if (linkedUriStr.isNotEmpty()) {
                try {
                    val uri = Uri.parse(linkedUriStr)
                    context.contentResolver.openOutputStream(uri, "wt")?.use { out ->
                        out.write(jsonPayload.toByteArray(Charsets.UTF_8))
                        out.flush()
                    }
                } catch (e: Exception) {}
            }
            true
        } catch (e: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun loadAutoBackupPayload(): String {
        return try {
            val docsDir = context.getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS) ?: context.filesDir
            val backupFile = File(docsDir, "REMK_Auto_Backup_Latest.json")
            if (backupFile.exists()) {
                backupFile.readText(Charsets.UTF_8)
            } else {
                prefs.getString("auto_backup_latest_v269", "") ?: ""
            }
        } catch (e: Exception) {
            prefs.getString("auto_backup_latest_v269", "") ?: ""
        }
    }

    @JavascriptInterface
    fun saveOrShareNativeFile(fileName: String, mimeType: String, contentOrBase64: String, isBase64: Boolean, openSaveDialog: Boolean) {
        handler.post {
            try {
                val bytes = if (isBase64) {
                    val cleanB64 = contentOrBase64.substringAfter("base64,", contentOrBase64)
                    Base64.decode(cleanB64, Base64.DEFAULT)
                } else {
                    contentOrBase64.toByteArray(Charsets.UTF_8)
                }

                val exportDir = File(context.cacheDir, "exports")
                if (!exportDir.exists()) exportDir.mkdirs()
                val outFile = File(exportDir, fileName)
                outFile.writeBytes(bytes)

                if (openSaveDialog) {
                    activity.pendingExportBytes = bytes
                    activity.pendingExportMimeType = mimeType
                    activity.pendingExportIsBackup = fileName.endsWith(".json", ignoreCase = true)
                    val createIntent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = mimeType
                        putExtra(Intent.EXTRA_TITLE, fileName)
                    }
                    activity.startActivityForResult(createIntent, activity.CREATE_DOCUMENT_REQUEST_CODE)
                } else {
                    val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", outFile)
                    val shareIntent = Intent(Intent.ACTION_SEND).apply {
                        type = mimeType
                        putExtra(Intent.EXTRA_STREAM, uri)
                        putExtra(Intent.EXTRA_SUBJECT, fileName)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    val chooser = Intent.createChooser(shareIntent, "RE:MK Datei speichern / teilen ($fileName)")
                    activity.startActivity(chooser)
                }
            } catch (e: Exception) {}
        }
    }

    @JavascriptInterface
    fun saveWatchSyncPayloadNative(jsonPayload: String) {
        try {
            prefs.edit()
                .putString("watch_live_sync_payload_v280", jsonPayload)
                .putLong("watch_live_sync_ts_v280", System.currentTimeMillis())
                .apply()
            RemkWidgetProvider.broadcastUpdateAllWidgets(context)
        } catch (e: Exception) {}
    }

    @JavascriptInterface
    fun saveNativeSession(jsonPayload: String) {
        prefs.edit().putString("auth_session_v24", jsonPayload).apply()
    }

    @JavascriptInterface
    fun loadNativeSession(): String {
        return prefs.getString("auth_session_v24", "") ?: ""
    }

    @JavascriptInterface
    fun clearNativeSession() {
        prefs.edit().remove("auth_session_v24").apply()
    }

    @JavascriptInterface
    fun setLockscreenGymOptIn(enabled: Boolean) {
        prefs.edit()
            .putBoolean(MainActivity.KEY_LOCK_GYM_OPT_IN, enabled)
            .putBoolean("lockscreen_gym_mode_v25", enabled)
            .apply()
        handler.post { activity.syncSmartLockscreenState() }
    }

    @JavascriptInterface
    fun isLockscreenGymOptInEnabled(): Boolean {
        return prefs.getBoolean(MainActivity.KEY_LOCK_GYM_OPT_IN, false)
    }

    @JavascriptInterface
    fun setWorkoutLockscreenSession(active: Boolean, timeoutMinutes: Int) {
        if (active) {
            val safeMin = timeoutMinutes.coerceIn(15, 240)
            val untilMs = System.currentTimeMillis() + safeMin * 60_000L
            prefs.edit()
                .putString(MainActivity.KEY_LOCK_SESSION_MODE, "workout")
                .putLong(MainActivity.KEY_LOCK_SESSION_UNTIL, untilMs)
                .apply()
            handler.post { activity.syncSmartLockscreenState() }
        } else {
            handler.post { activity.clearLockscreenSession(dismissNotification = true) }
        }
    }

    @JavascriptInterface
    fun pinLockscreenFeature(mode: String, durationMinutes: Int) {
        val cleanMode = if (mode == "cooking") "cooking" else "shopping"
        val safeMin = durationMinutes.coerceIn(5, 120)
        val untilMs = System.currentTimeMillis() + safeMin * 60_000L
        prefs.edit()
            .putString(MainActivity.KEY_LOCK_SESSION_MODE, cleanMode)
            .putLong(MainActivity.KEY_LOCK_SESSION_UNTIL, untilMs)
            .apply()
        handler.post { activity.syncSmartLockscreenState() }
    }

    @JavascriptInterface
    fun unpinLockscreenFeature() {
        handler.post { activity.clearLockscreenSession(dismissNotification = false) }
    }

    @JavascriptInterface
    fun setLockscreenGymMode(enabled: Boolean) {
        setLockscreenGymOptIn(enabled)
    }

    @JavascriptInterface
    fun setNativeCoachMuted(muted: Boolean) {
        prefs.edit()
            .putBoolean("coach_muted_v251", muted)
            .putString("widget_coach_status", if (muted) "🔇 Coach: AUS" else "🗣️🔥 Coach: AN")
            .apply()
        if (muted) {
            handler.post { activity.stopNativeCoachSpeech() }
        }
        RemkWidgetProvider.broadcastUpdateAllWidgets(context)
    }

    @JavascriptInterface
    fun setWatchMirrorNotificationsEnabled(mirrorToWatch: Boolean) {
        prefs.edit()
            .putBoolean("mirror_notifs_to_watch_v373", mirrorToWatch)
            .apply()
    }

    @JavascriptInterface
    fun isWatchMirrorNotificationsEnabled(): Boolean {
        return prefs.getBoolean("mirror_notifs_to_watch_v373", false)
    }

    @JavascriptInterface
    fun setNativeStepsToday(manualSteps: Int) {
        val cleanSteps = manualSteps.coerceAtLeast(0)
        val todayKey = "step_baseline_" + java.text.SimpleDateFormat("yyyyMMdd", Locale.GERMANY).format(java.util.Date())
        val rawBoot = prefs.getInt("last_raw_boot_steps", -1)
        val ed = prefs.edit()
            .putInt("steps_today", cleanSteps)
            .putString("widget_steps", cleanSteps.toString())
        if (rawBoot >= 0) {
            ed.putInt(todayKey, (rawBoot - cleanSteps).coerceAtLeast(0))
        }
        ed.apply()
        RemkWidgetProvider.broadcastUpdateAllWidgets(context)
    }

    @JavascriptInterface
    fun getNativeStepsToday(): Int {
        val todayKey = "step_baseline_" + java.text.SimpleDateFormat("yyyyMMdd", Locale.GERMANY).format(java.util.Date())
        if (!prefs.contains(todayKey)) {
            return 0
        }
        return prefs.getInt("steps_today", 0).coerceAtLeast(0)
    }

    @JavascriptInterface
    fun speakCoachVoice(text: String, pitch: Float, rate: Float) {
        if (prefs.getBoolean("coach_muted_v251", false)) return
        handler.post {
            activity.speakNativeCoachText(text, pitch, rate)
        }
    }

    private var lastTimerAlarmVibrateMs: Long = 0L

    @JavascriptInterface
    fun triggerHapticFeedback(style: String) {
        try {
            val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
            if (style == "timer_alarm" || style == "rest_done") {
                val nowV = System.currentTimeMillis()
                if (nowV - lastTimerAlarmVibrateMs < 5500L) return
                lastTimerAlarmVibrateMs = nowV
                val pattern = longArrayOf(0, 250, 100, 250, 100, 380)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1))
                } else {
                    @Suppress("DEPRECATION")
                    vibrator.vibrate(pattern, -1)
                }
                return
            }
            val durationMs = if (style == "heavy") 40L else 18L
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(durationMs)
            }
        } catch (e: Exception) {}
    }

    @JavascriptInterface
    fun sendInstantWatchNotification(title: String, body: String) {
        fireNativeWristNotification(title, body, 9001, false)
    }

    @JavascriptInterface
    fun updateLockscreenWorkoutCockpit(title: String, body: String, targetWeightStr: String, targetRepsStr: String) {
        prefs.edit()
            .putString("watch_target_weight", targetWeightStr)
            .putString("watch_target_reps", targetRepsStr)
            .apply()
        fireNativeWristNotification(title, body, 9003, true)
    }

    @JavascriptInterface
    fun dismissLockscreenWorkoutCockpit() {
        try {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.cancel(9003)
        } catch (e: Exception) {}
    }

    @JavascriptInterface
    fun scheduleWatchNotification(title: String, body: String, delayMs: Long) {
        cancelWatchNotification()
        val runnable = Runnable {
            triggerHapticFeedback("timer_alarm")
            fireNativeWristNotification(title, body, 9002, false)
        }
        scheduledTimerRunnable = runnable
        handler.postDelayed(runnable, delayMs.coerceAtLeast(500L))
    }

    @JavascriptInterface
    fun cancelWatchNotification() {
        scheduledTimerRunnable?.let { handler.removeCallbacks(it) }
        scheduledTimerRunnable = null
        try {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.cancel(9001)
            nm.cancel(9002)
        } catch (e: Exception) {}
    }

    @JavascriptInterface
    fun updateHomescreenWidget(kcalStr: String, protStr: String, workoutTitle: String, stepsStr: String) {
        prefs.edit()
            .putString("widget_kcal", kcalStr)
            .putString("widget_prot", protStr)
            .putString("widget_workout", workoutTitle)
            .putString("widget_steps", stepsStr)
            .apply()

        RemkWidgetProvider.broadcastUpdateAllWidgets(context)
    }

    @JavascriptInterface
    fun updateAllWidgetsJson(jsonPayload: String) {
        try {
            RemkWidgetProvider.ensureDailyWaterReset(context)
            val obj = JSONObject(jsonPayload)
            val ed = prefs.edit()
            if (obj.has("kcal")) {
                val rawKcal = obj.optString("kcal")
                val numKcal = Regex("\\d+").find(rawKcal)?.value?.toIntOrNull()
                if (numKcal == null || numKcal in 1..6500) {
                    ed.putString("widget_kcal", rawKcal)
                } else {
                    ed.putString("widget_kcal", "2500 kcal")
                }
            }
            if (obj.has("prot")) ed.putString("widget_prot", obj.optString("prot"))
            if (obj.has("carbs")) ed.putString("widget_carbs", obj.optString("carbs"))
            if (obj.has("fat")) ed.putString("widget_fat", obj.optString("fat"))
            if (obj.has("water")) ed.putString("widget_water", obj.optString("water"))
            if (obj.has("waterMl")) ed.putInt("widget_water_ml", obj.optInt("waterMl", 0))
            if (obj.has("waterTargetL")) ed.putString("widget_water_target_l", obj.optString("waterTargetL", "2,8"))
            if (obj.has("recipePreview")) ed.putString("widget_recipe_preview", obj.optString("recipePreview"))
            if (obj.has("meal0Kcal")) ed.putString("widget_meal0_kcal", obj.optString("meal0Kcal"))
            if (obj.has("meal1Kcal")) ed.putString("widget_meal1_kcal", obj.optString("meal1Kcal"))
            if (obj.has("meal2Kcal")) ed.putString("widget_meal2_kcal", obj.optString("meal2Kcal"))
            if (obj.has("meal3Kcal")) ed.putString("widget_meal3_kcal", obj.optString("meal3Kcal"))
            if (obj.has("meal0Done")) ed.putBoolean("meal_slot_done_0", obj.optBoolean("meal0Done"))
            if (obj.has("meal1Done")) ed.putBoolean("meal_slot_done_1", obj.optBoolean("meal1Done"))
            if (obj.has("meal2Done")) ed.putBoolean("meal_slot_done_2", obj.optBoolean("meal2Done"))
            if (obj.has("meal3Done")) ed.putBoolean("meal_slot_done_3", obj.optBoolean("meal3Done"))

            if (obj.has("workoutTitle")) ed.putString("widget_workout", obj.optString("workoutTitle"))
            if (obj.has("nextEx")) ed.putString("widget_next_ex", obj.optString("nextEx"))
            if (obj.has("watchTargetWeight")) ed.putString("watch_target_weight", obj.optString("watchTargetWeight"))
            if (obj.has("watchTargetReps")) ed.putString("watch_target_reps", obj.optString("watchTargetReps"))

            if (obj.has("shopItem0")) ed.putString("widget_shop_item_0", obj.optString("shopItem0"))
            if (obj.has("shopItem1")) ed.putString("widget_shop_item_1", obj.optString("shopItem1"))
            if (obj.has("shopItem2")) ed.putString("widget_shop_item_2", obj.optString("shopItem2"))
            if (obj.has("shopOpenQueueJson")) ed.putString("widget_shop_open_json", obj.optString("shopOpenQueueJson"))

            if (obj.has("steps")) ed.putString("widget_steps", obj.optString("steps"))
            if (obj.has("stepKcal")) ed.putString("widget_step_kcal", obj.optString("stepKcal"))
            if (obj.has("enduranceSummary")) ed.putString("widget_endurance_summary", obj.optString("enduranceSummary"))
            if (obj.has("lastRun")) ed.putString("widget_last_run", obj.optString("lastRun"))
            if (obj.has("shopItemsJson")) ed.putString("remk_shop_list_sync_v365", obj.optString("shopItemsJson"))
            if (obj.has("levelEnabled")) ed.putBoolean("widget_level_enabled_v365", obj.optBoolean("levelEnabled", true))
            if (obj.has("levelNum")) ed.putInt("widget_level_num_v365", obj.optInt("levelNum", 1))
            if (obj.has("rankTitle")) ed.putString("widget_rank_title_v365", obj.optString("rankTitle"))
            if (obj.has("xpText")) {
                val xpt = obj.optString("xpText")
                ed.putString("widget_xp_text_v365", xpt)
                ed.putString("widget_xp_text_v368", xpt)
            }
            if (obj.has("questSummary")) ed.putString("widget_quest_summary_v365", obj.optString("questSummary"))
            if (obj.has("acwrText")) ed.putString("widget_acwr_text_v365", obj.optString("acwrText"))
            if (obj.has("xpPct")) ed.putInt("widget_xp_pct_v368", obj.optInt("xpPct", 0))
            if (obj.has("gender")) ed.putString("widget_gender_v368", obj.optString("gender", "m"))
            if (obj.has("dotsLine")) ed.putString("widget_dots_line_v368", obj.optString("dotsLine"))
            if (obj.has("strVal")) ed.putInt("widget_str_v368", obj.optInt("strVal", 50))
            if (obj.has("endVal")) ed.putInt("widget_end_v368", obj.optInt("endVal", 50))
            if (obj.has("vitVal")) ed.putInt("widget_vit_v368", obj.optInt("vitVal", 50))
            if (obj.has("recVal")) ed.putInt("widget_rec_v368", obj.optInt("recVal", 75))
            if (obj.has("conVal")) ed.putInt("widget_con_v368", obj.optInt("conVal", 50))
            if (obj.has("bonusTitle")) ed.putString("widget_bonus_title_v368", obj.optString("bonusTitle"))
            if (obj.has("m1Text")) ed.putString("widget_m1_v368", obj.optString("m1Text"))
            if (obj.has("m2Text")) ed.putString("widget_m2_v368", obj.optString("m2Text"))
            if (obj.has("athVal")) ed.putInt("widget_ath_v379", obj.optInt("athVal", 55))
            if (obj.has("mobVal")) ed.putInt("widget_mob_v379", obj.optInt("mobVal", 55))
            if (obj.has("m1Done")) ed.putBoolean("widget_m1_done_v379", obj.optBoolean("m1Done", false))
            if (obj.has("m2Done")) ed.putBoolean("widget_m2_done_v379", obj.optBoolean("m2Done", false))
            if (obj.has("m3Done")) ed.putBoolean("widget_m3_done_v379", obj.optBoolean("m3Done", false))
            if (obj.has("calTodayTitle")) ed.putString("widget_cal_today_title", obj.optString("calTodayTitle"))
            if (obj.has("calTodaySub")) ed.putString("widget_cal_today_sub", obj.optString("calTodaySub"))
            if (obj.has("calNext1")) ed.putString("widget_cal_next1", obj.optString("calNext1"))
            if (obj.has("calNext2")) ed.putString("widget_cal_next2", obj.optString("calNext2"))
            if (obj.has("calNext3")) ed.putString("widget_cal_next3", obj.optString("calNext3"))
            if (obj.has("m3Text")) ed.putString("widget_m3_v368", obj.optString("m3Text"))
            if (obj.has("sleep")) ed.putString("widget_sleep", obj.optString("sleep"))
            if (obj.has("pulse")) ed.putString("widget_pulse", obj.optString("pulse"))
            if (obj.has("readiness")) ed.putString("widget_readiness", obj.optString("readiness"))
            if (obj.has("coachMuted")) ed.putBoolean("coach_muted_v251", obj.optBoolean("coachMuted"))
            if (obj.has("endLv")) ed.putInt("widget_end_lv_v382", obj.optInt("endLv", 1))
            if (obj.has("endTitle")) ed.putString("widget_end_title_v382", obj.optString("endTitle"))
            if (obj.has("endQuestText")) ed.putString("widget_end_quest_v382", obj.optString("endQuestText"))
            if (obj.has("endQuestPct")) ed.putInt("widget_end_quest_pct_v382", obj.optInt("endQuestPct", 0))
            if (obj.has("endWeekKm")) ed.putString("widget_end_km_v382", obj.optString("endWeekKm"))
            if (obj.has("endWeekHm")) ed.putString("widget_end_hm_v382", obj.optString("endWeekHm"))
            if (obj.has("endAutoOn")) ed.putBoolean("widget_end_auto_v382", obj.optBoolean("endAutoOn"))
            if (obj.has("endWeekFloors")) ed.putInt("widget_end_floors_v383", obj.optInt("endWeekFloors", 0))
            if (obj.has("floorsToday")) ed.putInt("floors_today_v383", obj.optInt("floorsToday", 0))
            ed.apply()
            RemkWidgetProvider.broadcastUpdateAllWidgets(context)
        } catch (e: Exception) {}
    }

    /**
     * Erzeugt die interaktive Smartwatch- & Sperrbildschirm-Notification mit:
     * 1. Haupt-Touch-Button mit konkretem Gewicht & Wdh.: "✓ 80kg × 10" (1 Fingertipp hakt den Satz sofort ab!)
     * 2. Vorauswahl-Zahnrad-Button: "⚙️ Ändern (82,5kg / +1Wdh)" (öffnet direkt auf der Watch fertige Touch-Vorauswahl-Buttons für Gewicht & Wdh.)
     * 3. Pausen-Button: "⏱️ +30s Pause"
     */
    private fun fireNativeWristNotification(title: String, body: String, notifId: Int, isPersistentCockpit: Boolean) {
        try {
            val tapIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingFlags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            } else {
                PendingIntent.FLAG_UPDATE_CURRENT
            }
            val pendingIntent = PendingIntent.getActivity(context, notifId, tapIntent, pendingFlags)

            val rawW = (prefs.getString("watch_target_weight", "80") ?: "80").replace(",", ".").toDoubleOrNull() ?: 80.0
            val targetR = (prefs.getString("watch_target_reps", "10") ?: "10").toIntOrNull() ?: 10
            val fmtW = { v: Double -> if (v % 1.0 == 0.0) v.toInt().toString() else v.toString().replace(".", ",") }
            val wStr = fmtW(rawW)
            val wPlus = fmtW(rawW + 2.5)
            val wMinus = fmtW((rawW - 2.5).coerceAtLeast(0.0))

            // Action 1: Direkt-Touch-Button mit konkretem Gewicht × Wdh. ("✓ 80kg × 10")
            val completeSetIntent = RemkWidgetProvider.buildBroadcastPendingIntent(
                context,
                RemkWidgetProvider.ACTION_WATCH_COMPLETE_SET,
                9101
            )
            val actionCompleteSet = NotificationCompat.Action.Builder(
                android.R.drawable.checkbox_on_background,
                "✓ ${wStr}kg × $targetR",
                completeSetIntent
            ).build()

            // Action 2: Vorauswahl-Buttons für Gewicht & Wiederholungen auf der Smartwatch
            val gearChoices = arrayOf<CharSequence>(
                "${wStr}x${targetR} (Ziel)",
                "${wPlus}x${targetR} (+2,5kg)",
                "${wMinus}x${targetR} (-2,5kg)",
                "${wStr}x${targetR + 1} (+1 Wdh.)",
                "${wStr}x${(targetR - 1).coerceAtLeast(1)} (-1 Wdh.)"
            )
            val remoteInput = RemoteInput.Builder(RemkWidgetProvider.KEY_WATCH_WEIGHT_REPS_INPUT)
                .setLabel("⚙️ Gewicht×Wdh. antippen:")
                .setChoices(gearChoices)
                .build()
            val gearPendingIntent = RemkWidgetProvider.buildBroadcastPendingIntent(
                context,
                RemkWidgetProvider.ACTION_WATCH_LOG_CUSTOM_SET,
                9102,
                true
            )
            val actionGearAdjust = NotificationCompat.Action.Builder(
                android.R.drawable.ic_menu_preferences,
                "⚙️ Ändern (${wPlus}kg / +1Wdh)",
                gearPendingIntent
            ).addRemoteInput(remoteInput).build()

            // Action 3: Button "⏱️ +30s Pause"
            val addRestIntent = RemkWidgetProvider.buildBroadcastPendingIntent(
                context,
                RemkWidgetProvider.ACTION_WATCH_ADD_REST_30,
                9103
            )
            val actionAddRest = NotificationCompat.Action.Builder(
                android.R.drawable.ic_popup_sync,
                "⏱️ +30s Pause",
                addRestIntent
            ).build()

            val channelId = if (isPersistentCockpit) MainActivity.LOCKSCREEN_COCKPIT_CHANNEL_ID else MainActivity.WATCH_CHANNEL_ID
            val mirrorToWatch = prefs.getBoolean("mirror_notifs_to_watch_v373", false)
            val builder = NotificationCompat.Builder(context, channelId)
                .setSmallIcon(R.drawable.ic_launcher)
                .setLocalOnly(!mirrorToWatch)
                .setLargeIcon(BitmapFactory.decodeResource(context.resources, R.drawable.ic_launcher))
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(if (isPersistentCockpit) NotificationCompat.PRIORITY_DEFAULT else NotificationCompat.PRIORITY_HIGH)
                .setCategory(if (isPersistentCockpit) NotificationCompat.CATEGORY_STATUS else NotificationCompat.CATEGORY_ALARM)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setSilent(isPersistentCockpit)
                .setOngoing(isPersistentCockpit)
                .setAutoCancel(!isPersistentCockpit)
                .setContentIntent(pendingIntent)
                .addAction(actionCompleteSet)
                .addAction(actionGearAdjust)
                .addAction(actionAddRest)
            if (!isPersistentCockpit) {
                }

            if (!isPersistentCockpit) {
                val nowN = System.currentTimeMillis()
                if (nowN - lastTimerAlarmVibrateMs < 5500L) {
                    builder.setSilent(true)
                } else {
                    lastTimerAlarmVibrateMs = nowN
                    builder.setVibrate(longArrayOf(0, 250, 100, 250))
                }
            }

            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.notify(notifId, builder.build())
        } catch (e: Exception) {}
    }

    // =========================================================================
    // v37.9: NATIVER ANDROID KALENDER LIVE-SYNC (CalendarContract + Konflikt-Check)
    // =========================================================================
    private fun findPrimaryWritableCalendarId(): Long {
        val projection = arrayOf(
            CalendarContract.Calendars._ID,
            CalendarContract.Calendars.IS_PRIMARY,
            CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL
        )
        var fallbackId = -1L
        try {
            context.contentResolver.query(
                CalendarContract.Calendars.CONTENT_URI,
                projection,
                "${CalendarContract.Calendars.VISIBLE} = 1",
                null,
                null
            )?.use { cur ->
                while (cur.moveToNext()) {
                    val id = cur.getLong(0)
                    val isPrim = cur.getInt(1) == 1
                    val access = cur.getInt(2)
                    if (access >= CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR) {
                        if (isPrim) return id
                        if (fallbackId < 0L) fallbackId = id
                    }
                }
            }
        } catch (e: Exception) {}
        return fallbackId
    }

    @JavascriptInterface
    fun hasCalendarPermission(): Boolean {
        val r = ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED
        val w = ContextCompat.checkSelfPermission(context, Manifest.permission.WRITE_CALENDAR) == PackageManager.PERMISSION_GRANTED
        return r && w
    }

    @JavascriptInterface
    fun requestCalendarPermission() {
        activity.runOnUiThread {
            try {
                ActivityCompat.requestPermissions(
                    activity,
                    arrayOf(Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR),
                    7791
                )
            } catch (e: Exception) {}
        }
    }

    @JavascriptInterface
    fun checkCalendarConflictsJson(eventsJson: String): String {
        val out = JSONObject()
        if (!hasCalendarPermission()) {
            out.put("ok", false)
            out.put("needPermission", true)
            out.put("conflicts", JSONArray())
            return out.toString()
        }
        val conflicts = JSONArray()
        try {
            val prefs = context.getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            val savedIdsMap = try { JSONObject(prefs.getString("remk_cal_event_ids_v379", "{}") ?: "{}") } catch (e: Exception) { JSONObject() }
            val remkIdSet = mutableSetOf<Long>()
            val itKeys = savedIdsMap.keys()
            while (itKeys.hasNext()) {
                val idL = savedIdsMap.optLong(itKeys.next(), -1L)
                if (idL > 0L) remkIdSet.add(idL)
            }

            val arr = JSONArray(eventsJson)
            val proj = arrayOf(
                CalendarContract.Instances.EVENT_ID,
                CalendarContract.Instances.TITLE,
                CalendarContract.Instances.ALL_DAY
            )
            for (i in 0 until arr.length()) {
                val ev = arr.optJSONObject(i) ?: continue
                val sMs = ev.optLong("startMs", 0L)
                val eMs = ev.optLong("endMs", 0L)
                if (sMs <= 0L || eMs <= sMs) continue
                val builder = CalendarContract.Instances.CONTENT_URI.buildUpon()
                ContentUris.appendId(builder, sMs + 60000L)
                ContentUris.appendId(builder, eMs - 60000L)
                context.contentResolver.query(builder.build(), proj, null, null, null)?.use { cur ->
                    while (cur.moveToNext()) {
                        val exEventId = cur.getLong(0)
                        val exTitle = cur.getString(1) ?: "Termin"
                        val isAllDay = cur.getInt(2) == 1
                        if (isAllDay || remkIdSet.contains(exEventId) || exTitle.startsWith("RE:MK")) continue
                        conflicts.put(JSONObject().apply {
                            put("date", ev.optString("dateStr", ""))
                            put("time", ev.optString("timeStr", ""))
                            put("title", ev.optString("title", "RE:MK Training"))
                            put("existingTitle", exTitle)
                        })
                        break
                    }
                }
            }
            out.put("ok", true)
            out.put("conflicts", conflicts)
        } catch (e: Exception) {
            out.put("ok", false)
            out.put("error", e.message ?: "Konflikt-Check fehlgeschlagen")
            out.put("conflicts", conflicts)
        }
        return out.toString()
    }

    @JavascriptInterface
    fun syncWorkoutCalendarEventsNative(eventsJson: String): String {
        val out = JSONObject()
        if (!hasCalendarPermission()) {
            out.put("ok", false)
            out.put("needPermission", true)
            return out.toString()
        }
        try {
            val calId = findPrimaryWritableCalendarId()
            if (calId < 0L) {
                out.put("ok", false)
                out.put("error", "Kein schreibbarer Kalender auf dem Gerät gefunden.")
                return out.toString()
            }
            val prefs = context.getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            val savedIdsMap = try { JSONObject(prefs.getString("remk_cal_event_ids_v379", "{}") ?: "{}") } catch (e: Exception) { JSONObject() }
            val tzId = TimeZone.getDefault().id
            val arr = JSONArray(eventsJson)
            var synced = 0
            for (i in 0 until arr.length()) {
                val ev = arr.optJSONObject(i) ?: continue
                val uid = ev.optString("uid", "remk_$i")
                val sMs = ev.optLong("startMs", 0L)
                val eMs = ev.optLong("endMs", 0L)
                if (sMs <= 0L || eMs <= sMs) continue

                val cv = ContentValues().apply {
                    put(CalendarContract.Events.CALENDAR_ID, calId)
                    put(CalendarContract.Events.TITLE, ev.optString("title", "RE:MK Training"))
                    put(CalendarContract.Events.DESCRIPTION, ev.optString("description", ""))
                    put(CalendarContract.Events.EVENT_LOCATION, ev.optString("location", ""))
                    put(CalendarContract.Events.DTSTART, sMs)
                    put(CalendarContract.Events.DTEND, eMs)
                    put(CalendarContract.Events.EVENT_TIMEZONE, tzId)
                }

                val existingId = savedIdsMap.optLong(uid, -1L)
                var updated = false
                if (existingId > 0L) {
                    val updUri = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, existingId)
                    val rows = try { context.contentResolver.update(updUri, cv, null, null) } catch (e: Exception) { 0 }
                    if (rows > 0) updated = true
                }
                if (!updated) {
                    val insUri = context.contentResolver.insert(CalendarContract.Events.CONTENT_URI, cv)
                    val newId = insUri?.lastPathSegment?.toLongOrNull() ?: -1L
                    if (newId > 0L) savedIdsMap.put(uid, newId)
                }
                synced++
            }
            prefs.edit().putString("remk_cal_event_ids_v379", savedIdsMap.toString()).apply()
            out.put("ok", true)
            out.put("syncedCount", synced)
        } catch (e: Exception) {
            out.put("ok", false)
            out.put("error", e.message ?: "Kalender-Sync Fehler")
        }
        return out.toString()
    }

    @JavascriptInterface
    fun clearRemkCalendarEventsNative(): String {
        val out = JSONObject()
        if (!hasCalendarPermission()) {
            out.put("ok", false)
            out.put("deletedCount", 0)
            return out.toString()
        }
        var deleted = 0
        try {
            val prefs = context.getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            val savedIdsMap = try { JSONObject(prefs.getString("remk_cal_event_ids_v379", "{}") ?: "{}") } catch (e: Exception) { JSONObject() }
            val keys = savedIdsMap.keys()
            while (keys.hasNext()) {
                val idL = savedIdsMap.optLong(keys.next(), -1L)
                if (idL > 0L) {
                    val delUri = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, idL)
                    deleted += try { context.contentResolver.delete(delUri, null, null) } catch (e: Exception) { 0 }
                }
            }
            prefs.edit().remove("remk_cal_event_ids_v379").apply()
            out.put("ok", true)
            out.put("deletedCount", deleted)
        } catch (e: Exception) {
            out.put("ok", false)
            out.put("deletedCount", deleted)
        }
        return out.toString()
    }

    // =========================================================================
    // v41.7: NATIVER HUB-KALENDER 2-WEGE-SYNC (CalendarContract getrennt von 360°)
    // =========================================================================
    @JavascriptInterface
    fun syncHubCalendarEventsNative(eventsJson: String): String {
        return syncHubCalendarEventsToTargetNative(eventsJson, -1L)
    }

    @JavascriptInterface
    fun syncHubCalendarEventsToTargetNative(eventsJson: String, targetCalId: Long): String {
        val out = JSONObject()
        if (!hasCalendarPermission()) {
            out.put("ok", false)
            out.put("needPermission", true)
            return out.toString()
        }
        try {
            val calId = if (targetCalId > 0L) targetCalId else findPrimaryWritableCalendarId()
            if (calId < 0L) {
                out.put("ok", false)
                out.put("error", "Kein schreibbarer Kalender auf dem Geraet gefunden.")
                return out.toString()
            }
            val prefs = context.getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            val savedIdsMap = try { JSONObject(prefs.getString("remk_hub_cal_event_ids_v417", "{}") ?: "{}") } catch (e: Exception) { JSONObject() }
            val tzId = TimeZone.getDefault().id
            val arr = JSONArray(eventsJson)
            val activeUids = mutableSetOf<String>()
            var synced = 0
            for (i in 0 until arr.length()) {
                val ev = arr.optJSONObject(i) ?: continue
                val uid = ev.optString("uid", "hub_$i")
                val sMs = ev.optLong("startMs", 0L)
                val eMs = ev.optLong("endMs", 0L)
                if (sMs <= 0L || eMs <= sMs) continue
                activeUids.add(uid)

                val isAllDay = ev.optBoolean("allDay", false)
                val cv = ContentValues().apply {
                    put(CalendarContract.Events.CALENDAR_ID, calId)
                    put(CalendarContract.Events.TITLE, ev.optString("title", "RE:MK Termin"))
                    put(CalendarContract.Events.DESCRIPTION, ev.optString("description", ""))
                    put(CalendarContract.Events.EVENT_LOCATION, ev.optString("location", ""))
                    put(CalendarContract.Events.DTSTART, sMs)
                    put(CalendarContract.Events.DTEND, eMs)
                    put(CalendarContract.Events.ALL_DAY, if (isAllDay) 1 else 0)
                    put(CalendarContract.Events.EVENT_TIMEZONE, if (isAllDay) "UTC" else tzId)
                }

                val existingId = savedIdsMap.optLong(uid, -1L)
                var updated = false
                if (existingId > 0L) {
                    val updUri = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, existingId)
                    val rows = try { context.contentResolver.update(updUri, cv, null, null) } catch (e: Exception) { 0 }
                    if (rows > 0) updated = true
                }
                if (!updated) {
                    val insUri = context.contentResolver.insert(CalendarContract.Events.CONTENT_URI, cv)
                    val newId = insUri?.lastPathSegment?.toLongOrNull() ?: -1L
                    if (newId > 0L) savedIdsMap.put(uid, newId)
                }
                synced++
            }
            var deleted = 0
            val toRemove = mutableListOf<String>()
            val itKeys = savedIdsMap.keys()
            while (itKeys.hasNext()) {
                val k = itKeys.next()
                if (!activeUids.contains(k)) {
                    val oldId = savedIdsMap.optLong(k, -1L)
                    if (oldId > 0L) {
                        val delUri = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, oldId)
                        deleted += try { context.contentResolver.delete(delUri, null, null) } catch (e: Exception) { 0 }
                    }
                    toRemove.add(k)
                }
            }
            for (rk in toRemove) savedIdsMap.remove(rk)
            prefs.edit().putString("remk_hub_cal_event_ids_v417", savedIdsMap.toString()).apply()
            out.put("ok", true)
            out.put("syncedCount", synced)
            out.put("deletedCount", deleted)
        } catch (e: Exception) {
            out.put("ok", false)
            out.put("error", e.message ?: "HUB Kalender-Sync Fehler")
        }
        return out.toString()
    }

    @JavascriptInterface
    fun listDeviceCalendarsNative(): String {
        val out = JSONObject()
        val arr = JSONArray()
        if (!hasCalendarPermission()) {
            out.put("ok", false)
            out.put("needPermission", true)
            out.put("calendars", arr)
            return out.toString()
        }
        try {
            val proj = arrayOf(
                CalendarContract.Calendars._ID,
                CalendarContract.Calendars.CALENDAR_DISPLAY_NAME,
                CalendarContract.Calendars.ACCOUNT_NAME,
                CalendarContract.Calendars.CALENDAR_COLOR,
                CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL,
                CalendarContract.Calendars.VISIBLE
            )
            context.contentResolver.query(
                CalendarContract.Calendars.CONTENT_URI,
                proj,
                "${CalendarContract.Calendars.VISIBLE} = 1",
                null,
                "${CalendarContract.Calendars.CALENDAR_DISPLAY_NAME} ASC"
            )?.use { cur ->
                while (cur.moveToNext()) {
                    val id = cur.getLong(0)
                    val name = (cur.getString(1) ?: "Kalender").trim()
                    val acc = (cur.getString(2) ?: "").trim()
                    val colorInt = cur.getInt(3)
                    val access = cur.getInt(4)
                    val hex = String.format("#%06X", 0xFFFFFF and colorInt)
                    arr.put(JSONObject().apply {
                        put("id", id)
                        put("name", name)
                        put("account", acc)
                        put("color", hex)
                        put("writable", access >= CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR)
                    })
                }
            }
            out.put("ok", true)
            out.put("calendars", arr)
        } catch (e: Exception) {
            out.put("ok", false)
            out.put("error", e.message ?: "Kalenderliste nicht lesbar")
            out.put("calendars", arr)
        }
        return out.toString()
    }

    @JavascriptInterface
    fun readDeviceCalendarEventsNative(startMs: Long, endMs: Long): String {
        return readDeviceCalendarEventsFilteredNative(startMs, endMs, "")
    }

    @JavascriptInterface
    fun readDeviceCalendarEventsFilteredNative(startMs: Long, endMs: Long, allowedCalIdsJson: String): String {
        val out = JSONObject()
        if (!hasCalendarPermission()) {
            out.put("ok", false)
            out.put("needPermission", true)
            out.put("events", JSONArray())
            return out.toString()
        }
        val list = JSONArray()
        try {
            val prefs = context.getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            val hubIdsMap = try { JSONObject(prefs.getString("remk_hub_cal_event_ids_v417", "{}") ?: "{}") } catch (_: Exception) { JSONObject() }
            val fitIdsMap = try { JSONObject(prefs.getString("remk_cal_event_ids_v379", "{}") ?: "{}") } catch (_: Exception) { JSONObject() }
            val ownIds = mutableSetOf<Long>()
            val k1 = hubIdsMap.keys(); while (k1.hasNext()) { val idL = hubIdsMap.optLong(k1.next(), -1L); if (idL > 0L) ownIds.add(idL) }
            val k2 = fitIdsMap.keys(); while (k2.hasNext()) { val idL = fitIdsMap.optLong(k2.next(), -1L); if (idL > 0L) ownIds.add(idL) }

            if (allowedCalIdsJson.trim() == "[]") {
                out.put("ok", true)
                out.put("events", JSONArray())
                return out.toString()
            }
            val allowedSet = mutableSetOf<Long>()
            if (allowedCalIdsJson.isNotBlank()) {
                try {
                    val aArr = JSONArray(allowedCalIdsJson)
                    for (i in 0 until aArr.length()) {
                        val cid = aArr.optLong(i, -1L)
                        if (cid > 0L) allowedSet.add(cid)
                    }
                } catch (_: Exception) {}
            }

            val builder = CalendarContract.Instances.CONTENT_URI.buildUpon()
            ContentUris.appendId(builder, startMs)
            ContentUris.appendId(builder, endMs)
            val proj = arrayOf(
                CalendarContract.Instances.EVENT_ID,
                CalendarContract.Instances.TITLE,
                CalendarContract.Instances.BEGIN,
                CalendarContract.Instances.END,
                CalendarContract.Instances.ALL_DAY,
                CalendarContract.Instances.EVENT_LOCATION,
                CalendarContract.Instances.DESCRIPTION,
                CalendarContract.Instances.CALENDAR_DISPLAY_NAME,
                CalendarContract.Instances.CALENDAR_COLOR,
                CalendarContract.Instances.CALENDAR_ID,
                CalendarContract.Instances.CALENDAR_ACCESS_LEVEL
            )
            val dateFmtLocal = java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US)
            val timeFmtLocal = java.text.SimpleDateFormat("HH:mm", Locale.US)
            val dateFmtUtc = java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }
            val seen = mutableSetOf<String>()

            context.contentResolver.query(
                builder.build(),
                proj,
                null,
                null,
                "${CalendarContract.Instances.BEGIN} ASC"
            )?.use { cur ->
                while (cur.moveToNext() && list.length() < 200) {
                    val evId = cur.getLong(0)
                    val title = (cur.getString(1) ?: "").trim()
                    val beginMs = cur.getLong(2)
                    val endEvMs = cur.getLong(3)
                    val isAllDay = cur.getInt(4) == 1
                    val loc = (cur.getString(5) ?: "").trim()
                    val desc = (cur.getString(6) ?: "").trim().take(280)
                    val calName = (cur.getString(7) ?: "Handy-Kalender").trim()
                    val calColorInt = cur.getInt(8)
                    val calId = cur.getLong(9)
                    val calAccess = cur.getInt(10)
                    if (title.isEmpty() || ownIds.contains(evId) || title.startsWith("RE:MK")) continue
                    if (allowedSet.isNotEmpty() && !allowedSet.contains(calId)) continue

                    val dStartObj = java.util.Date(beginMs)
                    val dStr = if (isAllDay) dateFmtUtc.format(dStartObj) else dateFmtLocal.format(dStartObj)
                    val tStr = if (isAllDay) "" else timeFmtLocal.format(dStartObj)

                    val adjEndMs = if (isAllDay && endEvMs > beginMs) endEvMs - 1000L else endEvMs
                    val dEndObj = java.util.Date(if (adjEndMs > beginMs) adjEndMs else beginMs)
                    val endDStr = if (isAllDay) dateFmtUtc.format(dEndObj) else dateFmtLocal.format(dEndObj)
                    val endTStr = if (isAllDay || endEvMs <= beginMs) "" else timeFmtLocal.format(dEndObj)

                    val dedupKey = "${evId}_$dStr"
                    if (seen.contains(dedupKey)) continue
                    seen.add(dedupKey)

                    val colorHex = String.format("#%06X", 0xFFFFFF and calColorInt)
                    list.put(JSONObject().apply {
                        put("extId", "dev_${evId}_$dStr")
                        put("eventId", evId)
                        put("calendarId", calId)
                        put("calendarName", calName)
                        put("calendarColor", colorHex)
                        put("writable", calAccess >= CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR)
                        put("title", title)
                        put("date", dStr)
                        put("endDate", if (endDStr != dStr) endDStr else "")
                        put("time", tStr)
                        put("endTime", endTStr)
                        put("allDay", isAllDay)
                        put("location", loc)
                        put("description", desc)
                    })
                }
            }
            out.put("ok", true)
            out.put("events", list)
        } catch (e: Exception) {
            out.put("ok", false)
            out.put("error", e.message ?: "Kalender-Lesezugriff fehlgeschlagen")
            out.put("events", list)
        }
        return out.toString()
    }

    @JavascriptInterface
    fun updateDeviceCalendarEventNative(
        eventId: Long,
        title: String,
        startMs: Long,
        endMs: Long,
        allDay: Boolean,
        location: String,
        description: String
    ): String {
        val out = JSONObject()
        if (!hasCalendarPermission() || eventId <= 0L) {
            out.put("ok", false)
            out.put("error", "Keine Berechtigung oder ungültige Termin-ID")
            return out.toString()
        }
        return try {
            val uri = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, eventId)
            val cv = android.content.ContentValues().apply {
                put(CalendarContract.Events.TITLE, title.trim())
                put(CalendarContract.Events.DTSTART, startMs)
                put(CalendarContract.Events.DTEND, if (endMs > startMs) endMs else startMs + 3600_000L)
                put(CalendarContract.Events.ALL_DAY, if (allDay) 1 else 0)
                put(CalendarContract.Events.EVENT_LOCATION, location.trim())
                put(CalendarContract.Events.DESCRIPTION, description.trim())
            }
            val updated = context.contentResolver.update(uri, cv, null, null)
            out.put("ok", updated > 0)
            out.put("updated", updated)
            out.toString()
        } catch (e: Exception) {
            out.put("ok", false)
            out.put("error", e.message ?: "Termin konnte nicht geändert werden")
            out.toString()
        }
    }

    @JavascriptInterface
    fun deleteDeviceCalendarEventNative(eventId: Long): String {
        val out = JSONObject()
        if (!hasCalendarPermission() || eventId <= 0L) {
            out.put("ok", false)
            return out.toString()
        }
        return try {
            val uri = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, eventId)
            val deleted = context.contentResolver.delete(uri, null, null)
            out.put("ok", deleted > 0)
            out.toString()
        } catch (e: Exception) {
            out.put("ok", false)
            out.put("error", e.message ?: "Termin konnte nicht gelöscht werden")
            out.toString()
        }
    }

    @JavascriptInterface
    fun getNativeBarometerAltitudeM(): Float {
        return try {
            activity.getCurrentBarometerAltitudeM()
        } catch (e: Exception) {
            -9999f
        }
    }

    @JavascriptInterface
    fun startAutoRunMonitor() {
        activity.runOnUiThread {
            activity.setAutoRunMonitorEnabled(true)
        }
    }

    @JavascriptInterface
    fun stopAutoRunMonitor() {
        activity.runOnUiThread {
            activity.setAutoRunMonitorEnabled(false)
        }
    }

    @JavascriptInterface
    fun isAutoRunMonitorActive(): Boolean {
        return activity.isAutoRunMonitorEnabled()
    }

    @JavascriptInterface
    fun getHealthConnectStatus(): String {
        return activity.getHealthConnectAvailabilityState()
    }

    @JavascriptInterface
    fun requestHealthConnectPermissions() {
        activity.runOnUiThread {
            activity.requestHealthConnectAccess()
        }
    }

    @JavascriptInterface
    fun syncHealthConnectLastDays(days: Int) {
        activity.syncHealthConnectSessionsToWeb(days)
    }


    @JavascriptInterface
    fun getFcmToken(): String {
        return prefs.getString("fcm_push_token_v418", "") ?: ""
    }

    @JavascriptInterface
    fun startNativeVoiceInput(langTag: String) {
        activity.startNativeVoiceRecognition(langTag)
    }

    @JavascriptInterface
    fun stopNativeVoiceInput() {
        activity.stopNativeVoiceRecognition()
    }

    @JavascriptInterface
    fun syncUnifiedWidgetsJson(jsonPayload: String) {
        try {
            if (jsonPayload.isBlank()) return
            val obj = JSONObject(jsonPayload)
            val role = obj.optString("role", "parent")
            val ed = prefs.edit()
                .putString("widget_unified_hub_json_v422", jsonPayload)
                .putString("active_user_role_v422", role)
                .putBoolean("active_teen_mode_v427", obj.optBoolean("teenMode", false))
                .putBoolean("active_teen_allow_shop_v427", obj.optBoolean("teenAllowShop", true))
                .putBoolean("active_teen_allow_360_v427", obj.optBoolean("teenAllow360", false))
                .putInt("active_age_years_v427", obj.optInt("ageYears", -1))
                .putInt("active_streak_days_v427", obj.optInt("streakDays", 0))
                .putString("active_next_rem_title_v427", obj.optString("nextReminderTitle", ""))
                .putInt("active_next_rem_days_v427", obj.optInt("nextReminderDays", -1))
            val studyObj = obj.optJSONObject("study")
            if (studyObj != null) {
                ed.putString("study_widget_course_v422", studyObj.optString("course", "RE:MK Study"))
                ed.putInt("study_widget_due_v422", studyObj.optInt("due", 0))
                ed.putInt("study_widget_pct_v422", studyObj.optInt("progressPct", 0))
            }
            val einkaufArr = obj.optJSONArray("einkauf")
            if (einkaufArr != null) {
                val legacyArr = JSONArray()
                for (i in 0 until einkaufArr.length()) {
                    val it = einkaufArr.optJSONObject(i) ?: continue
                    val name = it.optString("name", "").trim()
                    if (name.isEmpty()) continue
                    legacyArr.put(JSONObject().apply {
                        put("id", it.optString("id", ""))
                        put("text", name)
                        put("amount", it.optString("amount", ""))
                        put("dept", it.optString("dept", "Allgemein"))
                        put("checked", it.optBoolean("checked", false))
                        put("qty", 1)
                    })
                }
                ed.putString("remk_shop_list_sync_v365", legacyArr.toString())
            }
            ed.apply()
            RemkWidgetProvider.broadcastUpdateAllWidgets(context)
        } catch (_: Exception) {}
    }

    @JavascriptInterface
    fun consumeWidgetPendingActions(): String {
        return try {
            val raw = prefs.getString("widget_pending_actions_v422", "[]") ?: "[]"
            if (raw != "[]") {
                prefs.edit().putString("widget_pending_actions_v422", "[]").apply()
            }
            raw
        } catch (_: Exception) {
            "[]"
        }
    }

    @JavascriptInterface
    fun setActiveUserRole(role: String) {
        try {
            prefs.edit().putString("active_user_role_v422", role.ifBlank { "parent" }).apply()
            RemkWidgetProvider.broadcastUpdateAllWidgets(context)
        } catch (_: Exception) {}
    }

    @JavascriptInterface
    fun saveAndShareFile(fileName: String, mimeType: String, base64Data: String, openDirectly: Boolean): Boolean {
        return try {
            val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "remk_datei.bin" }
            val exportDir = java.io.File(context.cacheDir, "exports").apply { mkdirs() }
            val outFile = java.io.File(exportDir, safeName)
            val bytes = android.util.Base64.decode(base64Data, android.util.Base64.DEFAULT)
            outFile.writeBytes(bytes)
            val uri = androidx.core.content.FileProvider.getUriForFile(
                context,
                context.packageName + ".fileprovider",
                outFile
            )
            val safeMime = mimeType.ifBlank { "*/*" }
            activity.runOnUiThread {
                try {
                    if (openDirectly) {
                        val viewIntent = Intent(Intent.ACTION_VIEW).apply {
                            setDataAndType(uri, safeMime)
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        if (viewIntent.resolveActivity(context.packageManager) != null) {
                            context.startActivity(viewIntent)
                            return@runOnUiThread
                        }
                    }
                    val shareIntent = Intent(Intent.ACTION_SEND).apply {
                        type = safeMime
                        putExtra(Intent.EXTRA_STREAM, uri)
                        putExtra(Intent.EXTRA_SUBJECT, safeName)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    val chooser = Intent.createChooser(shareIntent, "Datei öffnen oder teilen").apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    context.startActivity(chooser)
                } catch (_: Exception) {}
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun openExternalApp(packageName: String, fallbackUrl: String): Boolean {
        val pkg = packageName.trim()
        val rawUrl = fallbackUrl.trim()
        val safeUrl = if (rawUrl.startsWith("https://", ignoreCase = true) || rawUrl.startsWith("http://", ignoreCase = true)) rawUrl else ""
        return try {
            var launched = false
            if (pkg.isNotEmpty()) {
                val launchIntent = context.packageManager.getLaunchIntentForPackage(pkg)
                if (launchIntent != null) {
                    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    activity.runOnUiThread {
                        try { context.startActivity(launchIntent) } catch (_: Exception) {}
                    }
                    launched = true
                }
            }
            if (!launched && safeUrl.isNotEmpty()) {
                val viewIntent = Intent(Intent.ACTION_VIEW, android.net.Uri.parse(safeUrl)).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                activity.runOnUiThread {
                    try { context.startActivity(viewIntent) } catch (_: Exception) {}
                }
                launched = true
            }
            launched
        } catch (_: Exception) {
            false
        }
    }

    // =========================================================================
    // RE:MK v44.1 — RevenueCat Android Billing Bridge (Google Play Abos)
    // =========================================================================
    @Volatile
    private var cachedRcPackages: List<Package> = emptyList()

    private fun isRevenueCatReady(): Boolean {
        return try {
            BuildConfig.REVENUECAT_ANDROID_API_KEY.trim().length >= 12 && Purchases.isConfigured
        } catch (_: Exception) {
            false
        }
    }

    private fun rcCustomerInfoToJson(info: CustomerInfo, okFlag: Boolean = true): JSONObject {
        val activeKeys = info.entitlements.active.keys
        val hasClub = activeKeys.any { it.contains("club", ignoreCase = true) || it.contains("studio", ignoreCase = true) }
        val hasPro = hasClub || activeKeys.any { it.contains("pro", ignoreCase = true) || it.contains("family", ignoreCase = true) }
        val tier = when {
            hasClub -> "club"
            hasPro -> "pro_family"
            else -> "free"
        }
        val activeEnt = info.entitlements.active.values.firstOrNull()
        val expMs = activeEnt?.expirationDate?.time ?: 0L
        val entArr = JSONArray()
        activeKeys.forEach { entArr.put(it) }

        prefs.edit()
            .putString("rc_cached_tier_v441", tier)
            .putBoolean("rc_cached_active_v441", hasPro)
            .putLong("rc_cached_exp_ms_v441", expMs)
            .apply()

        return JSONObject().apply {
            put("ok", okFlag)
            put("configured", true)
            put("sdk", "revenuecat")
            put("tier", tier)
            put("active", hasPro)
            put("entitlements", entArr)
            if (expMs > 0L) put("validUntilMs", expMs)
        }
    }

    private fun rcOfferingsToJson(offerings: Offerings): JSONObject {
        val pkgs = offerings.current?.availablePackages ?: emptyList()
        cachedRcPackages = pkgs
        val arr = JSONArray()
        for (p in pkgs) {
            val periodStr = when (p.packageType.name) {
                "ANNUAL" -> "yearly"
                "MONTHLY" -> "monthly"
                else -> p.packageType.name.lowercase()
            }
            val prodId = p.product.id
            val isYearly = periodStr == "yearly" || prodId.contains("yearly", ignoreCase = true)
            arr.put(JSONObject().apply {
                put("id", if (isYearly) "remk_pro_family_yearly" else if (periodStr == "monthly") "remk_pro_family_monthly" else p.identifier)
                put("rcIdentifier", p.identifier)
                put("storeProductId", prodId)
                put("period", periodStr)
                put("priceString", p.product.price.formatted)
                put("title", p.product.title)
                put("entitlement", if (prodId.contains("club", ignoreCase = true)) "club" else "pro_family")
            })
        }
        val res = JSONObject().apply {
            put("ok", true)
            put("configured", true)
            put("source", "revenuecat_play_store")
            put("packages", arr)
        }
        prefs.edit().putString("rc_cached_offerings_v441", res.toString()).apply()
        return res
    }

    private fun findRcPackageById(pkgs: List<Package>, packageId: String): Package? {
        val target = packageId.trim()
        return pkgs.firstOrNull { it.identifier.equals(target, ignoreCase = true) }
            ?: pkgs.firstOrNull { it.product.id.startsWith(target, ignoreCase = true) }
            ?: if (target.contains("year", ignoreCase = true) || target.contains("annual", ignoreCase = true)) {
                pkgs.firstOrNull { it.packageType.name == "ANNUAL" }
            } else if (target.contains("month", ignoreCase = true)) {
                pkgs.firstOrNull { it.packageType.name == "MONTHLY" }
            } else {
                pkgs.firstOrNull()
            }
    }

    @JavascriptInterface
    fun billingGetStatusNative(): String {
        val configured = isRevenueCatReady()
        return JSONObject().apply {
            put("ok", true)
            put("sdk", "revenuecat")
            put("configured", configured)
            put("apiKeyPresent", BuildConfig.REVENUECAT_ANDROID_API_KEY.trim().length >= 12)
            put("cachedTier", prefs.getString("rc_cached_tier_v441", "auto") ?: "auto")
            put("cachedActive", prefs.getBoolean("rc_cached_active_v441", false))
            put("packagesLoaded", cachedRcPackages.size)
        }.toString()
    }

    @JavascriptInterface
    fun billingIdentifyNative(supabaseUserId: String): String {
        val uid = supabaseUserId.trim()
        if (uid.isEmpty()) return JSONObject().put("ok", false).put("message", "Leere Benutzer-ID").toString()
        if (!isRevenueCatReady()) {
            return JSONObject().apply {
                put("ok", true)
                put("configured", false)
                put("mode", "standby")
                put("userId", uid)
            }.toString()
        }
        try {
            Purchases.sharedInstance.logIn(uid, object : LogInCallback {
                override fun onReceived(customerInfo: CustomerInfo, created: Boolean) {
                    try { rcCustomerInfoToJson(customerInfo, true) } catch (_: Exception) {}
                }
                override fun onError(error: PurchasesError) {}
            })
            return JSONObject().apply {
                put("ok", true)
                put("configured", true)
                put("userId", uid)
            }.toString()
        } catch (e: Exception) {
            return JSONObject().put("ok", false).put("message", e.message ?: "RevenueCat logIn Fehler").toString()
        }
    }

    @JavascriptInterface
    fun billingGetOfferingsNative(reqId: String): String {
        if (!isRevenueCatReady()) {
            val standby = JSONObject().apply {
                put("ok", false)
                put("configured", false)
                put("message", "Store-Abos starten nach der Beta-Phase — dein Tester-Konto wird automatisch über EU-Cloud erkannt.")
            }.toString()
            if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, standby)
            return standby
        }
        try {
            Purchases.sharedInstance.getOfferings(object : ReceiveOfferingsCallback {
                override fun onReceived(offerings: Offerings) {
                    val json = rcOfferingsToJson(offerings).toString()
                    if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, json)
                }
                override fun onError(error: PurchasesError) {
                    val err = JSONObject().apply {
                        put("ok", false)
                        put("configured", true)
                        put("message", error.message)
                    }.toString()
                    if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, err)
                }
            })
            return JSONObject().put("ok", true).put("pending", true).toString()
        } catch (e: Exception) {
            val err = JSONObject().put("ok", false).put("message", e.message ?: "Offerings-Fehler").toString()
            if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, err)
            return err
        }
    }

    @JavascriptInterface
    fun billingPurchasePackageNative(packageId: String, reqId: String): String {
        if (!isRevenueCatReady()) {
            val msg = JSONObject().apply {
                put("ok", false)
                put("configured", false)
                put("storePending", true)
                put("message", "Abos starten nach der Beta-Phase. Melde dich kurz für deine kostenlose Beta-Pro-Freischaltung!")
            }.toString()
            if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, msg)
            return msg
        }

        fun executePurchase(pkg: Package) {
            activity.runOnUiThread {
                try {
                    val params = PurchaseParams.Builder(activity, pkg).build()
                    Purchases.sharedInstance.purchase(params, object : PurchaseCallback {
                        override fun onCompleted(storeTransaction: StoreTransaction, customerInfo: CustomerInfo) {
                            val res = rcCustomerInfoToJson(customerInfo, true).apply {
                                put("productId", pkg.product.id)
                                put("packageId", pkg.identifier)
                            }.toString()
                            if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, res)
                        }
                        override fun onError(error: PurchasesError, userCancelled: Boolean) {
                            val err = JSONObject().apply {
                                put("ok", false)
                                put("cancelled", userCancelled)
                                put("message", if (userCancelled) "Kauf abgebrochen" else error.message)
                            }.toString()
                            if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, err)
                        }
                    })
                } catch (e: Exception) {
                    val err = JSONObject().put("ok", false).put("message", e.message ?: "Kauf konnte nicht gestartet werden").toString()
                    if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, err)
                }
            }
        }

        val cached = findRcPackageById(cachedRcPackages, packageId)
        if (cached != null) {
            executePurchase(cached)
            return JSONObject().put("ok", true).put("pending", true).toString()
        }

        try {
            Purchases.sharedInstance.getOfferings(object : ReceiveOfferingsCallback {
                override fun onReceived(offerings: Offerings) {
                    rcOfferingsToJson(offerings)
                    val found = findRcPackageById(cachedRcPackages, packageId)
                    if (found != null) {
                        executePurchase(found)
                    } else {
                        val err = JSONObject().apply {
                            put("ok", false)
                            put("message", "Abo-Paket '$packageId' im RevenueCat Offering nicht gefunden.")
                        }.toString()
                        if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, err)
                    }
                }
                override fun onError(error: PurchasesError) {
                    val err = JSONObject().put("ok", false).put("message", error.message).toString()
                    if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, err)
                }
            })
            return JSONObject().put("ok", true).put("pending", true).toString()
        } catch (e: Exception) {
            val err = JSONObject().put("ok", false).put("message", e.message ?: "Offerings-Abruf fehlgeschlagen").toString()
            if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, err)
            return err
        }
    }

    @JavascriptInterface
    fun billingRestorePurchasesNative(reqId: String): String {
        if (!isRevenueCatReady()) {
            val standby = JSONObject().apply {
                put("ok", true)
                put("configured", false)
                put("mode", "cloud_sync")
            }.toString()
            if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, standby)
            return standby
        }
        try {
            Purchases.sharedInstance.restorePurchases(object : ReceiveCustomerInfoCallback {
                override fun onReceived(customerInfo: CustomerInfo) {
                    val res = rcCustomerInfoToJson(customerInfo, true).toString()
                    if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, res)
                }
                override fun onError(error: PurchasesError) {
                    val err = JSONObject().put("ok", false).put("message", error.message).toString()
                    if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, err)
                }
            })
            return JSONObject().put("ok", true).put("pending", true).toString()
        } catch (e: Exception) {
            val err = JSONObject().put("ok", false).put("message", e.message ?: "Wiederherstellung fehlgeschlagen").toString()
            if (reqId.isNotBlank()) activity.dispatchBillingCallback(reqId, err)
            return err
        }
    }

}

class RemkFirebaseMessagingService : FirebaseMessagingService() {

    override fun onNewToken(token: String) {
        super.onNewToken(token)
        if (token.length >= 20) {
            getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
                .edit()
                .putString("fcm_push_token_v418", token)
                .apply()
        }
    }

    override fun onMessageReceived(message: RemoteMessage) {
        super.onMessageReceived(message)
        try {
            val title = message.notification?.title
                ?: message.data["title"]
                ?: "RE:MK HUB"
            val body = message.notification?.body
                ?: message.data["body"]
                ?: "Neue Aktualisierung"
            val taskId = message.data["taskId"] ?: ""
            val modKey = message.data["module"] ?: "aufgaben"

            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (nm.getNotificationChannel(MainActivity.HUB_PUSH_CHANNEL_ID) == null) {
                    val ch = NotificationChannel(
                        MainActivity.HUB_PUSH_CHANNEL_ID,
                        "RE:MK Aufgaben & Erinnerungen",
                        NotificationManager.IMPORTANCE_HIGH
                    ).apply {
                        enableVibration(true)
                        vibrationPattern = longArrayOf(0, 180, 90, 220)
                        lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
                    }
                    nm.createNotificationChannel(ch)
                }
            }

            val openIntent = Intent(this, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_NEW_TASK
                putExtra("remk_push_task_id", taskId)
                putExtra("remk_push_module", modKey)
            }
            val reqCode = (System.currentTimeMillis() and 0x7FFFFFFF).toInt()
            val pFlags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            } else {
                PendingIntent.FLAG_UPDATE_CURRENT
            }
            val pi = PendingIntent.getActivity(this, reqCode, openIntent, pFlags)

            val notif = NotificationCompat.Builder(this, MainActivity.HUB_PUSH_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_launcher)
                .setLargeIcon(BitmapFactory.decodeResource(resources, R.drawable.ic_launcher))
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setContentIntent(pi)
                .build()

            val notifId = if (taskId.isNotEmpty()) (81000 + (taskId.hashCode() and 0x0FFF)) else (82000 + (reqCode and 0x0FFF))
            nm.notify(notifId, notif)
        } catch (_: Exception) {}
    }
}
