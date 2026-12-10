package eu.remk.hub

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.content.ClipboardManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.text.PDFTextStripper
import com.tom_roush.pdfbox.text.TextPosition
import android.graphics.pdf.PdfRenderer
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Base64
import android.view.HapticFeedbackConstants
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.Locale
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity(), TextToSpeech.OnInitListener {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private val ioExecutor = Executors.newSingleThreadExecutor()

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingPdfCourseId: String = "otl_b_lizenz"
    private var pendingAudioCourseId: String = "otl_b_lizenz"
    private var pendingImgCourseId: String = "otl_b_lizenz"
    private var pendingImgTargetKey: String = ""

    private var tts: TextToSpeech? = null
    private var webPageLoaded = false
    private var pendingWidgetStartDaily = false
    private var ttsReady = false
    private val pdfTextLock = Any()
    private var cachedPdfDocId: String? = null
    private var cachedPdfDocLen: Long = -1L
    private var cachedPdfDoc: PDDocument? = null

    private val notifPermLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ -> }

    private val webFilePicker = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = filePathCallback
        filePathCallback = null
        if (cb == null) return@registerForActivityResult
        if (result.resultCode != RESULT_OK || result.data == null) {
            cb.onReceiveValue(null)
            return@registerForActivityResult
        }
        val data = result.data!!
        val clip = data.clipData
        val uris: Array<Uri>? = when {
            clip != null && clip.itemCount > 0 -> {
                Array(clip.itemCount) { i -> clip.getItemAt(i).uri }
            }
            data.data != null -> arrayOf(data.data!!)
            else -> WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
        }
        cb.onReceiveValue(uris)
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

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Modern Android 15/16 Edge-to-Edge without deprecated statusBarColor calls
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WebView.setWebContentsDebuggingEnabled(false)

        try { PDFBoxResourceLoader.init(applicationContext) } catch (_: Exception) {}
        tts = TextToSpeech(this, this)

        rootContainer = FrameLayout(this)
        rootContainer.setBackgroundColor(Color.parseColor("#FFFFFF"))

        webView = WebView(this)
        rootContainer.addView(
            webView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
        setContentView(rootContainer)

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
            allowFileAccess = false
            allowContentAccess = false
            cacheMode = WebSettings.LOAD_DEFAULT
            builtInZoomControls = false
            displayZoomControls = false
        }

        webView.addJavascriptInterface(OtlAndroidBridge(), "OtlAndroidBridge")
        webView.addJavascriptInterface(RemkAndroidBridge(), "RemkAndroidBridge")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? = assetLoader.shouldInterceptRequest(request.url)

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                webPageLoaded = true
                if (pendingWidgetStartDaily) {
                    pendingWidgetStartDaily = false
                    evalInApp("if(window.onNativeWidgetStartDaily){window.onNativeWidgetStartDaily();}", null)
                }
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
                            token.contains("/") -> listOf(token)
                            else -> emptyList()
                        }
                    }.distinct()
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = if (mimeList.size == 1) mimeList[0] else "*/*"
                        if (mimeList.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, mimeList.toTypedArray())
                        if (allowMulti) putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                    webFilePicker.launch(intent)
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

        if (intent?.getStringExtra(StudyWidgetProvider.EXTRA_WIDGET_ACTION) == StudyWidgetProvider.ACTION_START_DAILY) {
            pendingWidgetStartDaily = true
        }

        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (intent.getStringExtra(StudyWidgetProvider.EXTRA_WIDGET_ACTION) == StudyWidgetProvider.ACTION_START_DAILY) {
            if (webPageLoaded) {
                runOnUiThread {
                    evalInApp("if(window.onNativeWidgetStartDaily){window.onNativeWidgetStartDaily();}", null)
                }
            } else {
                pendingWidgetStartDaily = true
            }
        }
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            tts?.language = Locale.GERMAN
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {}
                override fun onDone(utteranceId: String?) {
                    val qId = JSONObject.quote(utteranceId ?: "")
                    runOnUiThread {
                        evalInApp(
                            "if(window.onNativeTtsDone){window.onNativeTtsDone($qId);}",
                            null
                        )
                    }
                }
                @Deprecated("Deprecated in Java")
                override fun onError(utteranceId: String?) {
                    onDone(utteranceId)
                }
            })
            ttsReady = true
        }
    }

    override fun onDestroy() {
        StudyAudioService.stateListener = null
        StudyAudioService.ttsStateListener = null
        closeCachedPdfDoc()
        try { tts?.stop(); tts?.shutdown() } catch (_: Exception) {}
        ioExecutor.shutdownNow()
        webView.destroy()
        super.onDestroy()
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
            .replace('­', ' ')
            .replace(Regex("[\u00A0\s]+"), " ")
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
                                    ' ' -> ' '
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

        @JavascriptInterface
        fun stopStudySpeech() {
            runOnUiThread {
                try { tts?.stop() } catch (_: Exception) {}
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
                try { StudyWidgetProvider.updateAll(this@MainActivity) } catch (_: Exception) {}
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
    // RE:MK Modularsystem v3.1 — Iframe-Aware JS Callback Dispatcher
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

    // =========================================================================
    // RE:MK 360° Native Bridge (v40.3 kompatibel — alle Methoden abgesichert)
    // =========================================================================
    inner class RemkAndroidBridge {
        private val prefs by lazy { getSharedPreferences("remk_360_hub_prefs", MODE_PRIVATE) }

        @JavascriptInterface
        fun isNativeApp(): Boolean = true

        @JavascriptInterface
        fun setLockscreenConfigJson(jsonPayload: String): Boolean {
            prefs.edit().putString("lockscreen_cfg", jsonPayload).apply()
            return true
        }

        @JavascriptInterface
        fun getLockscreenConfigJson(): String = prefs.getString("lockscreen_cfg", "{}") ?: "{}"

        @JavascriptInterface
        fun openLockscreenNow(mode: String, durationMinutes: Int) {}

        @JavascriptInterface
        fun stopLockscreenNow() {}

        @JavascriptInterface
        fun openAndroidLockscreenPermissions() {}

        @JavascriptInterface
        fun openNativeQuickInput(quickMode: String) {}

        @JavascriptInterface
        fun getShopListJson(): String = prefs.getString("shop_list_json", "[]") ?: "[]"

        @JavascriptInterface
        fun saveShopListJson(jsonStr: String) {
            prefs.edit().putString("shop_list_json", jsonStr).apply()
        }

        @JavascriptInterface
        fun setNativeThemeMode(isDark: Boolean) {
            runOnUiThread {
                val bgColor = Color.parseColor(if (isDark) "#070B12" else "#FFFFFF")
                rootContainer.setBackgroundColor(bgColor)
                val ctrl = WindowInsetsControllerCompat(window, window.decorView)
                ctrl.isAppearanceLightStatusBars = !isDark
                ctrl.isAppearanceLightNavigationBars = !isDark
            }
        }

        @JavascriptInterface
        fun saveAutoBackupPayload(jsonPayload: String): Boolean {
            return try {
                File(filesDir, "remk_auto_backup.json").writeText(jsonPayload, Charsets.UTF_8)
                true
            } catch (_: Exception) { false }
        }

        @JavascriptInterface
        fun loadAutoBackupPayload(): String {
            return try {
                val f = File(filesDir, "remk_auto_backup.json")
                if (f.exists()) f.readText(Charsets.UTF_8) else ""
            } catch (_: Exception) { "" }
        }

        @JavascriptInterface
        fun saveOrShareNativeFile(
            fileName: String,
            mimeType: String,
            contentOrBase64: String,
            isBase64: Boolean,
            openSaveDialog: Boolean
        ) {
            ioExecutor.execute {
                try {
                    val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
                    val shareDir = File(cacheDir, "shared_exports").apply { mkdirs() }
                    val outFile = File(shareDir, if (safeName.isBlank()) "remk_export.txt" else safeName)
                    if (isBase64) {
                        val pure = contentOrBase64.substringAfter(",", contentOrBase64)
                        outFile.writeBytes(Base64.decode(pure, Base64.DEFAULT))
                    } else {
                        outFile.writeText(contentOrBase64, Charsets.UTF_8)
                    }
                    val uri = FileProvider.getUriForFile(this@MainActivity, "$packageName.fileprovider", outFile)
                    val sendIntent = Intent(Intent.ACTION_SEND).apply {
                        type = if (mimeType.isBlank()) "*/*" else mimeType
                        putExtra(Intent.EXTRA_STREAM, uri)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    runOnUiThread {
                        startActivity(Intent.createChooser(sendIntent, "RE:MK Export teilen"))
                    }
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun saveWatchSyncPayloadNative(jsonPayload: String) {
            prefs.edit().putString("watch_sync_payload", jsonPayload).apply()
        }

        @JavascriptInterface
        fun loadWatchSyncPayloadNative(): String = prefs.getString("watch_sync_payload", "") ?: ""

        @JavascriptInterface
        fun saveNativeSession(jsonPayload: String) {
            prefs.edit().putString("native_session", jsonPayload).apply()
        }

        @JavascriptInterface
        fun loadNativeSession(): String = prefs.getString("native_session", "") ?: ""

        @JavascriptInterface
        fun clearNativeSession() {
            prefs.edit().remove("native_session").apply()
        }

        @JavascriptInterface
        fun setLockscreenGymMode(enabled: Boolean) {
            prefs.edit().putBoolean("gym_mode", enabled).apply()
        }

        @JavascriptInterface
        fun setNativeCoachMuted(muted: Boolean) {
            prefs.edit().putBoolean("coach_muted", muted).apply()
            if (muted) runOnUiThread { try { tts?.stop() } catch (_: Exception) {} }
        }

        @JavascriptInterface
        fun setWatchMirrorNotificationsEnabled(mirrorToWatch: Boolean) {
            prefs.edit().putBoolean("watch_mirror", mirrorToWatch).apply()
        }

        @JavascriptInterface
        fun isWatchMirrorNotificationsEnabled(): Boolean = prefs.getBoolean("watch_mirror", false)

        @JavascriptInterface
        fun setNativeStepsToday(manualSteps: Int) {
            prefs.edit().putInt("steps_today", manualSteps).apply()
        }

        @JavascriptInterface
        fun getNativeStepsToday(): Int = prefs.getInt("steps_today", 0)

        @JavascriptInterface
        fun speakCoachVoice(text: String, pitch: Float, rate: Float) {
            if (prefs.getBoolean("coach_muted", true)) return
            runOnUiThread {
                try {
                    if (ttsReady) {
                        tts?.setPitch(pitch.coerceIn(0.5f, 1.8f))
                        tts?.setSpeechRate(rate.coerceIn(0.5f, 2.0f))
                        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "remk_360_voice")
                    }
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun triggerHapticFeedback(style: String) {
            runOnUiThread {
                try {
                    val code = if (style.equals("heavy", true) || style.equals("success", true))
                        HapticFeedbackConstants.LONG_PRESS else HapticFeedbackConstants.KEYBOARD_TAP
                    webView.performHapticFeedback(code)
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun sendInstantWatchNotification(title: String, body: String) {}

        @JavascriptInterface
        fun updateLockscreenWorkoutCockpit(title: String, body: String, targetWeightStr: String, targetRepsStr: String) {}

        @JavascriptInterface
        fun dismissLockscreenWorkoutCockpit() {}

        @JavascriptInterface
        fun scheduleWatchNotification(title: String, body: String, delayMs: Long) {}

        @JavascriptInterface
        fun cancelWatchNotification() {}

        @JavascriptInterface
        fun updateHomescreenWidget(kcalStr: String, protStr: String, workoutTitle: String, stepsStr: String) {
            prefs.edit()
                .putString("w_kcal", kcalStr)
                .putString("w_prot", protStr)
                .putString("w_workout", workoutTitle)
                .putString("w_steps", stepsStr)
                .apply()
        }

        @JavascriptInterface
        fun updateAllWidgetsJson(jsonPayload: String) {
            prefs.edit().putString("all_widgets_json", jsonPayload).apply()
        }

        @JavascriptInterface
        fun hasCalendarPermission(): Boolean = false

        @JavascriptInterface
        fun requestCalendarPermission() {}

        @JavascriptInterface
        fun checkCalendarConflictsJson(eventsJson: String): String = "[]"

        @JavascriptInterface
        fun syncWorkoutCalendarEventsNative(eventsJson: String): String = "{\"synced\":0}"

        @JavascriptInterface
        fun clearRemkCalendarEventsNative(): String = "{\"cleared\":0}"

        @JavascriptInterface
        fun getApkSignatureSha256(): String = ""

        @JavascriptInterface
        fun getNativeBarometerAltitudeM(): Float = 0f

        @JavascriptInterface
        fun startAutoRunMonitor() {}

        @JavascriptInterface
        fun stopAutoRunMonitor() {}

        @JavascriptInterface
        fun isAutoRunMonitorActive(): Boolean = false

        @JavascriptInterface
        fun getHealthConnectStatus(): String = "{\"available\":false,\"granted\":false}"

        @JavascriptInterface
        fun requestHealthConnectPermissions() {}

        @JavascriptInterface
        fun syncHealthConnectLastDays(days: Int) {}
    }

}
