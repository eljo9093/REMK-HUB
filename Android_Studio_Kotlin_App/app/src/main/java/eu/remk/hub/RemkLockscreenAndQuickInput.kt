package eu.remk.hub

import android.app.Activity
import android.app.AlarmManager
import android.app.KeyguardManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.Paint
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.speech.RecognizerIntent
import android.text.InputType
import android.view.Gravity
import android.view.ViewGroup
import android.view.Window
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.core.app.NotificationCompat
import java.net.HttpURLConnection
import java.net.URL
import java.util.Calendar
import java.util.Locale
import kotlin.concurrent.thread
import kotlin.math.max
import org.json.JSONArray
import org.json.JSONObject

// ============================================================================
// MERGED MODULE: RemkQuickInputActivity.kt
// ============================================================================
/**
 * RE:MK v36.5 – Schlankes, transparentes natives Mini-Popup OHNE WebView-Start!
 * Erlaubt direkte Eingaben aus Homescreen-Widgets & vom Sperrbildschirm:
 *  - Exaktes Trainingsgewicht / Wiederholungen
 *  - Einkaufsartikel per Schreiben, Sprechen (RecognizerIntent) oder EAN-Barcode (OpenFoodFacts)
 */
class RemkQuickInputActivity : Activity() {

    private fun closePopupCleanly() {
        try {
            finishAndRemoveTask()
        } catch (_: Exception) {
            finish()
        }
        @Suppress("DEPRECATION")
        overridePendingTransition(0, 0)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        closePopupCleanly()
    }

    private val REQ_VOICE = 7401
    private var mode: String = "weight"

    override fun onCreate(savedInstanceState: Bundle?) {
        requestWindowFeature(Window.FEATURE_NO_TITLE)
        super.onCreate(savedInstanceState)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
        }
        window.setBackgroundDrawable(ColorDrawable(Color.parseColor("#B3020617")))
        window.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)

        mode = intent?.getStringExtra("remk_quick_mode") ?: "weight"

        if (mode == "shop_voice" || mode == "hub_task_voice") {
            launchNativeVoiceInput()
            return
        }
        buildDialogUi()
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    private fun roundedBg(fillHex: String, strokeHex: String = "#2A354B", radiusDp: Int = 14): GradientDrawable {
        return GradientDrawable().apply {
            setColor(Color.parseColor(fillHex))
            cornerRadius = dp(radiusDp).toFloat()
            setStroke(dp(1), Color.parseColor(strokeHex))
        }
    }

    private fun launchNativeVoiceInput() {
        try {
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "de-DE")
                putExtra(RecognizerIntent.EXTRA_PROMPT, if (mode == "hub_task_voice") "Aufgabe oder Notiz diktieren…" else "Artikel nennen (z. B. Hafermilch und Bananen)")
            }
            @Suppress("DEPRECATION")
            startActivityForResult(intent, REQ_VOICE)
        } catch (e: Exception) {
            Toast.makeText(this, "Spracheingabe nicht verfügbar – bitte tippen", Toast.LENGTH_SHORT).show()
            mode = if (mode == "hub_task_voice") "hub_task_text" else "shop_text"
            buildDialogUi()
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_VOICE) {
            if (resultCode == RESULT_OK && data != null) {
                val results = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
                val spoken = results?.firstOrNull()?.trim() ?: ""
                if (spoken.isNotEmpty()) {
                    if (mode == "hub_task_voice") {
                        addHubTaskFromQuickInput(this, spoken)
                        Toast.makeText(this, "🎤 Aufgabe gespeichert: $spoken", Toast.LENGTH_SHORT).show()
                    } else {
                        val added = addItemsToSharedShoppingList(this, spoken)
                        Toast.makeText(this, "🎤 $added Artikel hinzugefügt", Toast.LENGTH_SHORT).show()
                    }
                }
            }
            closePopupCleanly()
        }
    }

    private fun buildDialogUi() {
        val prefs = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
        val isDark = prefs.getBoolean("remk_native_theme_is_dark", true)
        val cardHex = if (isDark) "#111824" else "#FFFFFF"
        val textHex = if (isDark) "#F8FAFC" else "#0F172A"
        val mutedHex = if (isDark) "#94A3B8" else "#475569"
        val inpHex = if (isDark) "#090D14" else "#F1F5F9"

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(20), dp(20), dp(20), dp(20))
            setOnClickListener { closePopupCleanly() }
        }

        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundedBg(cardHex, "#FF5E00", 20)
            setPadding(dp(18), dp(16), dp(18), dp(16))
            isClickable = true
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        }

        val titleTv = TextView(this).apply {
            textSize = 16f
            setTextColor(Color.parseColor(textHex))
            setTypeface(null, android.graphics.Typeface.BOLD)
            text = when (mode) {
                "weight" -> "⚖️ Trainingsgewicht ändern (kg)"
                "reps" -> "🔁 Wiederholungen ändern"
                "shop_scan" -> "📷 Produkt-Barcode (EAN) eintragen"
                "hub_task_text", "hub_task_voice" -> "✓ Neue HUB-Aufgabe / Notiz"
                else -> "🛒 Einkaufs-Artikel hinzufügen"
            }
        }
        card.addView(titleTv)

        val hintTv = TextView(this).apply {
            textSize = 12f
            setTextColor(Color.parseColor(mutedHex))
            setPadding(0, dp(4), 0, dp(10))
            text = when (mode) {
                "weight" -> "Direkt im Widget speichern – ohne die Haupt-App zu öffnen."
                "reps" -> "Exakte Wiederholungszahl für den aktuellen Satz."
                "shop_scan" -> "EAN-Nummer eingeben (z. B. 4008400401621) – OpenFoodFacts erkennt das Produkt automatisch!"
                "hub_task_text", "hub_task_voice" -> "Landet sofort in deinem RE:MK HUB & im Aufgaben-Widget."
                else -> "Mehrere Artikel einfach mit Komma oder „und“ trennen (z. B. Milch, Bananen und Spüli)."
            }
        }
        card.addView(hintTv)

        val edit = EditText(this).apply {
            background = roundedBg(inpHex, "#334155", 12)
            setTextColor(Color.parseColor(textHex))
            setHintTextColor(Color.parseColor(mutedHex))
            setPadding(dp(14), dp(12), dp(14), dp(12))
            textSize = 17f
            when (mode) {
                "weight" -> {
                    inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL
                    setText((prefs.getString("watch_target_weight", "77.5") ?: "77.5").replace(".", ","))
                    selectAll()
                }
                "reps" -> {
                    inputType = InputType.TYPE_CLASS_NUMBER
                    setText(prefs.getString("watch_target_reps", "10") ?: "10")
                    selectAll()
                }
                "shop_scan" -> {
                    inputType = InputType.TYPE_CLASS_NUMBER
                    hint = "EAN-Barcode (8–14 Ziffern)..."
                }
                else -> {
                    inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
                    hint = if (mode == "hub_task_text" || mode == "hub_task_voice") "z. B. Filter prüfen, Arzt anrufen…" else "z. B. Hafermilch, Äpfel, Spüli..."
                }
            }
        }
        card.addView(edit)

        // Schnell-Step-Buttons bei Gewicht & Wiederholungen
        if (mode == "weight" || mode == "reps") {
            val stepRow = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                setPadding(0, dp(10), 0, dp(4))
            }
            val deltas = if (mode == "weight") listOf(-5.0, -2.5, 2.5, 5.0) else listOf(-2.0, -1.0, 1.0, 2.0)
            deltas.forEach { dVal ->
                val b = Button(this).apply {
                    text = if (dVal > 0) "+${if (dVal % 1.0 == 0.0) dVal.toInt() else dVal.toString().replace(".", ",")}"
                           else "${if (dVal % 1.0 == 0.0) dVal.toInt() else dVal.toString().replace(".", ",")}"
                    textSize = 13f
                    setTextColor(Color.parseColor(textHex))
                    background = roundedBg(inpHex, "#334155", 10)
                    layoutParams = LinearLayout.LayoutParams(0, dp(40), 1f).apply { setMargins(dp(3), 0, dp(3), 0) }
                    setOnClickListener {
                        val cur = edit.text.toString().replace(",", ".").toDoubleOrNull() ?: 0.0
                        val nxt = (cur + dVal).coerceAtLeast(if (mode == "reps") 1.0 else 0.0)
                        edit.setText(if (nxt % 1.0 == 0.0) nxt.toInt().toString() else nxt.toString().replace(".", ","))
                        edit.setSelection(edit.text.length)
                    }
                }
                stepRow.addView(b)
            }
            card.addView(stepRow)
        }

        // Action-Leiste: Abbrechen & Speichern
        val btnRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(14), 0, 0)
        }
        val cancelBtn = Button(this).apply {
            text = "Abbrechen"
            setTextColor(Color.parseColor(mutedHex))
            background = roundedBg(inpHex, "#334155", 12)
            layoutParams = LinearLayout.LayoutParams(0, dp(44), 1f).apply { setMargins(0, 0, dp(6), 0) }
            setOnClickListener { closePopupCleanly() }
        }
        val saveBtn = Button(this).apply {
            text = if (mode == "shop_scan") "🔍 Suchen & Hinzufügen" else "✓ Speichern"
            setTextColor(Color.WHITE)
            background = roundedBg("#FF5E00", "#FF5E00", 12)
            layoutParams = LinearLayout.LayoutParams(0, dp(44), 1.4f).apply { setMargins(dp(6), 0, 0, 0) }
            setOnClickListener {
                val raw = edit.text.toString().trim()
                if (raw.isEmpty()) {
                    closePopupCleanly()
                    return@setOnClickListener
                }
                when (mode) {
                    "weight" -> {
                        val wVal = raw.replace(",", ".").toDoubleOrNull()
                        if (wVal != null && wVal >= 0.0) {
                            val wFmt = if (wVal % 1.0 == 0.0) wVal.toInt().toString() else wVal.toString().replace(".", ",")
                            val curR = prefs.getString("watch_target_reps", "10") ?: "10"
                            prefs.edit()
                                .putString("watch_target_weight", wVal.toString())
                                .putString("widget_next_ex", "⚖️ Aktueller Satz: $wFmt kg × $curR Wdh.")
                                .apply()
                            RemkWidgetProvider.enqueueCommandForWebView(this@RemkQuickInputActivity, "SET_WORKOUT_WEIGHT", wVal.toString())
                            RemkWidgetProvider.broadcastUpdateAllWidgets(this@RemkQuickInputActivity)
                            Toast.makeText(this@RemkQuickInputActivity, "⚖️ $wFmt kg gespeichert", Toast.LENGTH_SHORT).show()
                        }
                        closePopupCleanly()
                    }
                    "reps" -> {
                        val rVal = raw.toIntOrNull()?.coerceIn(1, 50)
                        if (rVal != null) {
                            val curW = (prefs.getString("watch_target_weight", "77.5") ?: "77.5").replace(",", ".").toDoubleOrNull() ?: 77.5
                            val wFmt = if (curW % 1.0 == 0.0) curW.toInt().toString() else curW.toString().replace(".", ",")
                            prefs.edit()
                                .putString("watch_target_reps", rVal.toString())
                                .putString("widget_next_ex", "⚖️ Aktueller Satz: $wFmt kg × $rVal Wdh.")
                                .apply()
                            RemkWidgetProvider.enqueueCommandForWebView(this@RemkQuickInputActivity, "SET_WORKOUT_REPS", rVal.toString())
                            RemkWidgetProvider.broadcastUpdateAllWidgets(this@RemkQuickInputActivity)
                            Toast.makeText(this@RemkQuickInputActivity, "🔁 $rVal Wdh. gespeichert", Toast.LENGTH_SHORT).show()
                        }
                        closePopupCleanly()
                    }
                    "shop_scan" -> {
                        isEnabled = false
                        text = "⏳ Suche Produkt..."
                        lookupOpenFoodFactsAndAdd(raw)
                    }
                    "hub_task_text", "hub_task_voice" -> {
                        addHubTaskFromQuickInput(this@RemkQuickInputActivity, raw)
                        Toast.makeText(this@RemkQuickInputActivity, "✓ Aufgabe gespeichert", Toast.LENGTH_SHORT).show()
                        closePopupCleanly()
                    }
                    else -> {
                        val cnt = addItemsToSharedShoppingList(this@RemkQuickInputActivity, raw)
                        Toast.makeText(this@RemkQuickInputActivity, "🛒 $cnt Artikel hinzugefügt", Toast.LENGTH_SHORT).show()
                        closePopupCleanly()
                    }
                }
            }
        }
        btnRow.addView(cancelBtn)
        btnRow.addView(saveBtn)
        card.addView(btnRow)
        root.addView(card)
        setContentView(root)
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE)
        edit.requestFocus()
    }

    private fun lookupOpenFoodFactsAndAdd(ean: String) {
        thread {
            var productName = ""
            val candidates = mutableListOf(ean)
            if (ean.length == 12) candidates.add("0$ean")
            else if (ean.length == 13 && ean.startsWith("0")) candidates.add(ean.substring(1))
            val bases = listOf(
                "https://world.openfoodfacts.org/api/v2/product/",
                "https://de.openfoodfacts.org/api/v0/product/"
            )
            outer@ for (code in candidates) {
                for (base in bases) {
                    try {
                        val url = URL("$base$code.json")
                        val conn = (url.openConnection() as HttpURLConnection).apply {
                            connectTimeout = 4000
                            readTimeout = 4000
                            setRequestProperty("User-Agent", "REMK-Coaching-Android/37.8")
                        }
                        if (conn.responseCode == 200) {
                            val body = conn.inputStream.bufferedReader().use { it.readText() }
                            val obj = JSONObject(body)
                            val prod = obj.optJSONObject("product")
                            if (prod != null && obj.optInt("status", 1) != 0) {
                                val nm = prod.optString("product_name_de").ifEmpty { prod.optString("product_name") }.trim()
                                val brand = prod.optString("brands").split(",").firstOrNull()?.trim().orEmpty()
                                val qty = prod.optString("quantity").trim()
                                if (nm.isNotEmpty()) {
                                    val fullNm = if (brand.isNotEmpty() && !nm.contains(brand, ignoreCase = true)) "$brand $nm" else nm
                                    productName = if (qty.isNotEmpty()) "$fullNm ($qty)" else fullNm
                                    conn.disconnect()
                                    break@outer
                                }
                            }
                        }
                        conn.disconnect()
                    } catch (e: Exception) {}
                }
            }

            runOnUiThread {
                val finalLabel = if (productName.isNotEmpty()) productName else "Produkt EAN $ean"
                addItemsToSharedShoppingList(this@RemkQuickInputActivity, finalLabel)
                Toast.makeText(this@RemkQuickInputActivity, "📷 $finalLabel hinzugefügt", Toast.LENGTH_SHORT).show()
                closePopupCleanly()
            }
        }
    }

    companion object {
        fun addHubTaskFromQuickInput(context: Context, rawText: String) {
            try {
                val clean = rawText.trim()
                if (clean.isEmpty()) return
                val prefs = context.getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
                RemkWidgetProvider.enqueueHubWidgetAction(
                    context,
                    JSONObject().apply {
                        put("cmd", "add_note")
                        put("text", clean)
                        put("isPin", false)
                    }
                )
                val rawHub = prefs.getString("widget_unified_hub_json_v422", "") ?: ""
                val hubObj = try { if (rawHub.isNotBlank()) JSONObject(rawHub) else JSONObject() } catch (_: Exception) { JSONObject() }
                val heuteObj = hubObj.optJSONObject("heute") ?: JSONObject()
                val items = heuteObj.optJSONArray("items") ?: JSONArray()
                val nextItems = JSONArray()
                nextItems.put(JSONObject().apply {
                    put("id", "qt_" + System.currentTimeMillis())
                    put("kind", "task")
                    put("title", clean)
                    put("sub", "Quick-Input")
                    put("status", "open")
                    put("badge", "Heute")
                })
                for (i in 0 until items.length()) nextItems.put(items.get(i))
                heuteObj.put("items", nextItems)
                heuteObj.put("totalCount", heuteObj.optInt("totalCount", 0) + 1)
                hubObj.put("heute", heuteObj)
                prefs.edit().putString("widget_unified_hub_json_v422", hubObj.toString()).apply()
                RemkWidgetProvider.broadcastUpdateAllWidgets(context)
            } catch (_: Exception) {}
        }

        fun addItemsToSharedShoppingList(context: Context, rawInput: String): Int {
            val prefs = context.getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
            val arr = try { JSONArray(prefs.getString("remk_shop_list_sync_v365", "[]") ?: "[]") } catch (e: Exception) { JSONArray() }
            val parts = rawInput.split(Regex("\\s*(?:,|;|\\bund\\b|\\n)\\s*", RegexOption.IGNORE_CASE))
                .map { it.trim() }
                .filter { it.isNotEmpty() }

            var addedCount = 0
            for (itemText in parts) {
                val norm = itemText.lowercase(Locale.GERMANY)
                var merged = false
                for (i in 0 until arr.length()) {
                    val o = arr.optJSONObject(i) ?: continue
                    val existing = o.optString("text", "").trim()
                    if (!o.optBoolean("checked", false) && existing.lowercase(Locale.GERMANY).contains(norm)) {
                        val qty = o.optInt("qty", 1) + 1
                        o.put("qty", qty)
                        merged = true
                        break
                    }
                }
                if (!merged) {
                    arr.put(JSONObject().apply {
                        put("id", "nat_${System.currentTimeMillis()}_$addedCount")
                        put("text", itemText)
                        put("qty", 1)
                        put("checked", false)
                        put("custom", true)
                    })
                }
                addedCount++
                RemkWidgetProvider.enqueueCommandForWebView(context, "ADD_SHOP_ITEM_TEXT", itemText)
            }
            prefs.edit().putString("remk_shop_list_sync_v365", arr.toString()).apply()
            RemkWidgetProvider.syncLegacyTop3ShopSlotsFromList(prefs, arr)
            RemkWidgetProvider.broadcastUpdateAllWidgets(context)
            return addedCount
        }
    }
}

// ============================================================================
// MERGED MODULE: RemkLockscreenActivity.kt
// ============================================================================
/**
 * RE:MK v36.5 – Nativer Sperrbildschirm-Modus für JEDEN Bereich (auch bei geschlossener App!):
 *  - 🛒 Einkaufsliste (alle Artikel scroll- & abhakbar + Tippen / Sprechen / Barcode-Scan)
 *  - 🏋️ Training (±2,5 kg, ±1 Wdh., exakte Zahl per Mini-Popup, ✓ Satz abhaken & Pausen-Timer)
 *  - 🍲 Ernährung / Heute (Mahlzeiten abhaken + +250 ml Wasser + Makros)
 *  - 🧘 Mobility / Timer (30s / 60s / 90s Halte-Timer)
 */
class RemkLockscreenActivity : Activity() {

    private fun closeLockscreenCleanly() {
        try {
            finishAndRemoveTask()
        } catch (_: Exception) {
            finish()
        }
    }

    private var activeMode: String = "shopping"
    private lateinit var contentHost: LinearLayout
    private lateinit var headerSubTv: TextView
    private val uiHandler = Handler(Looper.getMainLooper())
    private var timerSecLeft: Int = 0
    private var timerRunning: Boolean = false
    private val tickRunnable = object : Runnable {
        override fun run() {
            if (timerRunning && timerSecLeft > 0) {
                timerSecLeft--
                renderModeContent()
                if (timerSecLeft > 0) uiHandler.postDelayed(this, 1000L)
                else timerRunning = false
            }
            updateCountdownHeader()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        requestWindowFeature(Window.FEATURE_NO_TITLE)
        super.onCreate(savedInstanceState)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
            )
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val prefs = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
        activeMode = intent?.getStringExtra("remk_lock_mode")
            ?: RemkLockscreenManager.getActiveMode(this)

        buildShellUi(prefs.getBoolean("remk_native_theme_is_dark", true))
    }

    override fun onResume() {
        super.onResume()
        updateCountdownHeader()
        renderModeContent()
    }

    override fun onDestroy() {
        uiHandler.removeCallbacks(tickRunnable)
        super.onDestroy()
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    private fun roundedBg(fillHex: String, strokeHex: String = "#2A354B", radiusDp: Int = 14): GradientDrawable {
        return GradientDrawable().apply {
            setColor(Color.parseColor(fillHex))
            cornerRadius = dp(radiusDp).toFloat()
            setStroke(dp(1), Color.parseColor(strokeHex))
        }
    }

    private fun buildShellUi(isDark: Boolean) {
        val bgHex = if (isDark) "#090D14" else "#F3F6FB"
        val cardHex = if (isDark) "#111824" else "#FFFFFF"
        val textHex = if (isDark) "#F8FAFC" else "#0F172A"
        val mutedHex = if (isDark) "#94A3B8" else "#475569"

        window.statusBarColor = Color.parseColor(bgHex)
        window.navigationBarColor = Color.parseColor(bgHex)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor(bgHex))
            setPadding(dp(14), dp(18), dp(14), dp(16))
        }

        // Top Bar
        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = roundedBg(cardHex, "#FF5E00", 16)
            setPadding(dp(14), dp(10), dp(12), dp(10))
        }
        val titleBox = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }
        titleBox.addView(TextView(this).apply {
            text = "🔒 RE:MK SPERRBILDSCHIRM"
            textSize = 13f
            setTextColor(Color.parseColor("#FF5E00"))
            setTypeface(null, android.graphics.Typeface.BOLD)
        })
        headerSubTv = TextView(this).apply {
            text = "Direkt bedienbar ohne Entsperren"
            textSize = 11.5f
            setTextColor(Color.parseColor(mutedHex))
        }
        titleBox.addView(headerSubTv)
        topBar.addView(titleBox)

        val stopBtn = Button(this).apply {
            text = "✕ Aus"
            textSize = 12f
            setTextColor(Color.WHITE)
            background = roundedBg("#EF4444", "#EF4444", 10)
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(36))
            setOnClickListener {
                RemkLockscreenManager.stopLockscreenMode(this@RemkLockscreenActivity)
                closeLockscreenCleanly()
            }
        }
        topBar.addView(stopBtn)
        root.addView(topBar)

        // Mode Switcher Bar (4 Modi)
        val modeRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(10), 0, dp(10))
        }
        val modes = listOf(
            "shopping" to "🛒 Einkauf",
            "workout" to "🏋️ Training",
            "nutrition" to "🍲 Heute",
            "mobility" to "🧘 Timer"
        )
        modes.forEach { (mKey, mLbl) ->
            val b = Button(this).apply {
                text = mLbl
                textSize = 11.5f
                setTextColor(Color.parseColor(if (activeMode == mKey) "#FFFFFF" else textHex))
                background = roundedBg(if (activeMode == mKey) "#FF5E00" else cardHex, if (activeMode == mKey) "#FF5E00" else "#334155", 12)
                layoutParams = LinearLayout.LayoutParams(0, dp(38), 1f).apply { setMargins(dp(3), 0, dp(3), 0) }
                setOnClickListener {
                    activeMode = mKey
                    buildShellUi(isDark)
                    renderModeContent()
                }
            }
            modeRow.addView(b)
        }
        root.addView(modeRow)

        // Scrollable Content Host
        val scroll = ScrollView(this).apply {
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f)
        }
        contentHost = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, dp(4), 0, dp(12))
        }
        scroll.addView(contentHost)
        root.addView(scroll)

        // Bottom Safe Open Main App Button (verlangt Entsperren -> Datenschutz!)
        val openAppBtn = Button(this).apply {
            text = "🔓 Entsperren & Haupt-App öffnen"
            textSize = 12.5f
            setTextColor(Color.parseColor(textHex))
            background = roundedBg(cardHex, "#334155", 14)
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(44)).apply {
                topMargin = dp(8)
            }
            setOnClickListener {
                val km = getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
                val launch = Intent(this@RemkLockscreenActivity, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                    putExtra("remk_widget_mode", activeMode)
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && km != null && km.isKeyguardLocked) {
                    km.requestDismissKeyguard(this@RemkLockscreenActivity, object : KeyguardManager.KeyguardDismissCallback() {
                        override fun onDismissSucceeded() {
                            startActivity(launch)
                            closeLockscreenCleanly()
                        }
                    })
                } else {
                    startActivity(launch)
                    closeLockscreenCleanly()
                }
            }
        }
        root.addView(openAppBtn)

        setContentView(root)
        updateCountdownHeader()
        renderModeContent()
    }

    private fun updateCountdownHeader() {
        val remMin = RemkLockscreenManager.getRemainingMinutes(this)
        headerSubTv.text = when {
            remMin > 0 -> "⏱️ Aktiv auf Sperrbildschirm • noch $remMin Min."
            else -> "Direkt bedienbar ohne Entsperren"
        }
    }

    private fun renderModeContent() {
        if (!::contentHost.isInitialized) return
        contentHost.removeAllViews()
        val prefs = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
        val isDark = prefs.getBoolean("remk_native_theme_is_dark", true)
        val cardHex = if (isDark) "#111824" else "#FFFFFF"
        val textHex = if (isDark) "#F8FAFC" else "#0F172A"
        val mutedHex = if (isDark) "#94A3B8" else "#475569"

        when (activeMode) {
            "shopping" -> renderShoppingLockView(prefs, cardHex, textHex, mutedHex)
            "workout" -> renderWorkoutLockView(prefs, cardHex, textHex, mutedHex)
            "nutrition" -> renderNutritionLockView(prefs, cardHex, textHex, mutedHex)
            else -> renderMobilityLockView(cardHex, textHex, mutedHex)
        }
    }

    private fun renderShoppingLockView(prefs: android.content.SharedPreferences, cardHex: String, textHex: String, mutedHex: String) {
        // Schnell-Eingabe-Leiste: Schreiben, Sprechen, Barcode-Scan, Erledigte leeren
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, 0, 0, dp(10))
        }
        listOf(
            Triple("✏️ +Text", "shop_text", "#10B981"),
            Triple("🎤 Sprechen", "shop_voice", "#38BDF8"),
            Triple("📷 Scan", "shop_scan", "#FF5E00")
        ).forEach { (lbl, qMode, col) ->
            bar.addView(Button(this).apply {
                text = lbl
                textSize = 12f
                setTextColor(Color.WHITE)
                background = roundedBg(col, col, 12)
                layoutParams = LinearLayout.LayoutParams(0, dp(42), 1f).apply { setMargins(dp(3), 0, dp(3), 0) }
                setOnClickListener {
                    startActivity(Intent(this@RemkLockscreenActivity, RemkQuickInputActivity::class.java).apply {
                        putExtra("remk_quick_mode", qMode)
                    })
                }
            })
        }
        contentHost.addView(bar)

        val arr = try { JSONArray(prefs.getString("remk_shop_list_sync_v365", "[]") ?: "[]") } catch (e: Exception) { JSONArray() }
        val openIndices = mutableListOf<Int>()
        val doneIndices = mutableListOf<Int>()
        for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            if (o.optBoolean("checked", false)) doneIndices.add(i) else openIndices.add(i)
        }

        if (openIndices.isEmpty() && doneIndices.isEmpty()) {
            contentHost.addView(TextView(this).apply {
                text = "🛒 Deine Einkaufsliste ist noch leer.\nNutze oben ✏️ +Text, 🎤 Sprechen oder 📷 Scan!"
                textSize = 14f
                setTextColor(Color.parseColor(mutedHex))
                gravity = Gravity.CENTER
                setPadding(dp(16), dp(28), dp(16), dp(28))
            })
            return
        }

        val ordered = openIndices + doneIndices
        ordered.forEach { idx ->
            val obj = arr.optJSONObject(idx) ?: return@forEach
            val checked = obj.optBoolean("checked", false)
            val qty = obj.optInt("qty", 1)
            val txt = obj.optString("text", "")
            val prefix = if (checked) "☑ " else "☐ "
            val qtyPrefix = if (qty > 1) "${qty}× " else ""

            val row = TextView(this).apply {
                text = "$prefix$qtyPrefix$txt"
                textSize = 15f
                setTextColor(Color.parseColor(if (checked) mutedHex else textHex))
                setTypeface(null, android.graphics.Typeface.BOLD)
                if (checked) paintFlags = paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
                background = roundedBg(if (checked) "#132922" else cardHex, if (checked) "#10B981" else "#334155", 13)
                setPadding(dp(14), dp(13), dp(14), dp(13))
                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                    bottomMargin = dp(7)
                }
                setOnClickListener {
                    obj.put("checked", !checked)
                    prefs.edit().putString("remk_shop_list_sync_v365", arr.toString()).apply()
                    RemkWidgetProvider.syncLegacyTop3ShopSlotsFromList(prefs, arr)
                    RemkWidgetProvider.enqueueCommandForWebView(this@RemkLockscreenActivity, "TOGGLE_SHOP_ITEM_TEXT", txt)
                    RemkWidgetProvider.broadcastUpdateAllWidgets(this@RemkLockscreenActivity)
                    renderModeContent()
                }
            }
            contentHost.addView(row)
        }

        if (doneIndices.isNotEmpty()) {
            contentHost.addView(Button(this).apply {
                text = "🧹 ${doneIndices.size} erledigte Artikel entfernen"
                textSize = 12.5f
                setTextColor(Color.parseColor("#EF4444"))
                background = roundedBg(cardHex, "#EF4444", 12)
                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(42)).apply { topMargin = dp(6) }
                setOnClickListener {
                    val kept = JSONArray()
                    for (i in 0 until arr.length()) {
                        val o = arr.optJSONObject(i) ?: continue
                        if (!o.optBoolean("checked", false)) kept.put(o)
                    }
                    prefs.edit().putString("remk_shop_list_sync_v365", kept.toString()).apply()
                    RemkWidgetProvider.syncLegacyTop3ShopSlotsFromList(prefs, kept)
                    RemkWidgetProvider.enqueueCommandForWebView(this@RemkLockscreenActivity, "CLEAR_DONE_SHOP_ITEMS", "1")
                    RemkWidgetProvider.broadcastUpdateAllWidgets(this@RemkLockscreenActivity)
                    renderModeContent()
                }
            })
        }
    }

    private fun renderWorkoutLockView(prefs: android.content.SharedPreferences, cardHex: String, textHex: String, mutedHex: String) {
        val title = prefs.getString("widget_workout", "Bankdrücken • Satz 1") ?: "Bankdrücken • Satz 1"
        val curW = (prefs.getString("watch_target_weight", "77.5") ?: "77.5").replace(",", ".").toDoubleOrNull() ?: 77.5
        val curR = (prefs.getString("watch_target_reps", "10") ?: "10").toIntOrNull() ?: 10
        val wStr = if (curW % 1.0 == 0.0) curW.toInt().toString() else curW.toString().replace(".", ",")

        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundedBg(cardHex, "#FF5E00", 18)
            setPadding(dp(16), dp(16), dp(16), dp(16))
        }
        card.addView(TextView(this).apply {
            text = "🏋️ $title"
            textSize = 18f
            setTextColor(Color.parseColor(textHex))
            setTypeface(null, android.graphics.Typeface.BOLD)
        })
        card.addView(TextView(this).apply {
            text = if (timerRunning && timerSecLeft > 0) "⏱️ Pausen-Timer läuft: ${timerSecLeft}s" else "Antippen für exakte Zahl oder ± direkt ändern"
            textSize = 12.5f
            setTextColor(Color.parseColor(if (timerRunning) "#10B981" else mutedHex))
            setPadding(0, dp(4), 0, dp(14))
        })

        // Gewicht-Zeile: -2.5 | [80,0 kg] | +2.5
        val wRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, 0, 0, dp(10)) }
        wRow.addView(Button(this).apply {
            text = "−2,5"
            setTextColor(Color.parseColor(textHex))
            background = roundedBg("#232D40", "#334155", 12)
            layoutParams = LinearLayout.LayoutParams(0, dp(48), 1f)
            setOnClickListener { stepWeight(-2.5) }
        })
        wRow.addView(Button(this).apply {
            text = "⚖️ $wStr kg ✏️"
            textSize = 15f
            setTextColor(Color.parseColor("#FF5E00"))
            background = roundedBg("#090D14", "#FF5E00", 12)
            layoutParams = LinearLayout.LayoutParams(0, dp(48), 1.6f).apply { setMargins(dp(6), 0, dp(6), 0) }
            setOnClickListener {
                startActivity(Intent(this@RemkLockscreenActivity, RemkQuickInputActivity::class.java).apply { putExtra("remk_quick_mode", "weight") })
            }
        })
        wRow.addView(Button(this).apply {
            text = "+2,5"
            setTextColor(Color.parseColor("#38BDF8"))
            background = roundedBg("#132538", "#38BDF8", 12)
            layoutParams = LinearLayout.LayoutParams(0, dp(48), 1f)
            setOnClickListener { stepWeight(2.5) }
        })
        card.addView(wRow)

        // Wdh-Zeile: -1 | [10 Wdh.] | +1
        val rRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, 0, 0, dp(14)) }
        rRow.addView(Button(this).apply {
            text = "−1"
            setTextColor(Color.parseColor(textHex))
            background = roundedBg("#232D40", "#334155", 12)
            layoutParams = LinearLayout.LayoutParams(0, dp(48), 1f)
            setOnClickListener { stepReps(-1) }
        })
        rRow.addView(Button(this).apply {
            text = "🔁 $curR Wdh. ✏️"
            textSize = 15f
            setTextColor(Color.parseColor("#10B981"))
            background = roundedBg("#090D14", "#10B981", 12)
            layoutParams = LinearLayout.LayoutParams(0, dp(48), 1.6f).apply { setMargins(dp(6), 0, dp(6), 0) }
            setOnClickListener {
                startActivity(Intent(this@RemkLockscreenActivity, RemkQuickInputActivity::class.java).apply { putExtra("remk_quick_mode", "reps") })
            }
        })
        rRow.addView(Button(this).apply {
            text = "+1"
            setTextColor(Color.parseColor("#10B981"))
            background = roundedBg("#0E2922", "#10B981", 12)
            layoutParams = LinearLayout.LayoutParams(0, dp(48), 1f)
            setOnClickListener { stepReps(1) }
        })
        card.addView(rRow)

        // Satz abhaken CTA
        card.addView(Button(this).apply {
            text = "✓ SATZ ABHAKEN & 90s PAUSE STARTEN"
            textSize = 14.5f
            setTextColor(Color.WHITE)
            background = roundedBg("#10B981", "#10B981", 14)
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(52))
            setOnClickListener {
                sendBroadcast(Intent(this@RemkLockscreenActivity, RemkWidgetProvider::class.java).apply {
                    action = RemkWidgetProvider.ACTION_WORKOUT_COMPLETE_SET
                })
                timerSecLeft = 90
                timerRunning = true
                uiHandler.removeCallbacks(tickRunnable)
                uiHandler.postDelayed(tickRunnable, 1000L)
                Toast.makeText(this@RemkLockscreenActivity, "✓ Satz geloggt! 90s Pause läuft", Toast.LENGTH_SHORT).show()
                uiHandler.postDelayed({ renderModeContent() }, 200L)
            }
        })
        contentHost.addView(card)
    }

    private fun stepWeight(delta: Double) {
        val prefs = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
        val cur = (prefs.getString("watch_target_weight", "77.5") ?: "77.5").replace(",", ".").toDoubleOrNull() ?: 77.5
        val nxt = max(0.0, cur + delta)
        prefs.edit().putString("watch_target_weight", nxt.toString()).apply()
        RemkWidgetProvider.enqueueCommandForWebView(this, "STEP_WORKOUT_WEIGHT", delta.toString())
        RemkWidgetProvider.broadcastUpdateAllWidgets(this)
        renderModeContent()
    }

    private fun stepReps(delta: Int) {
        val prefs = getSharedPreferences("REMK_NATIVE_OS_VAULT", Context.MODE_PRIVATE)
        val cur = (prefs.getString("watch_target_reps", "10") ?: "10").toIntOrNull() ?: 10
        val nxt = (cur + delta).coerceIn(1, 50)
        prefs.edit().putString("watch_target_reps", nxt.toString()).apply()
        RemkWidgetProvider.enqueueCommandForWebView(this, "STEP_WORKOUT_REPS", delta.toString())
        RemkWidgetProvider.broadcastUpdateAllWidgets(this)
        renderModeContent()
    }

    private fun renderNutritionLockView(prefs: android.content.SharedPreferences, cardHex: String, textHex: String, mutedHex: String) {
        val kcal = prefs.getString("widget_kcal", "2.450 kcal") ?: "2.450 kcal"
        val prot = prefs.getString("widget_prot", "165 g P") ?: "165 g P"
        val waterMl = prefs.getInt("widget_water_ml", 0)
        val waterL = String.format("%.2f", waterMl / 1000.0).replace(".", ",")
        val targetL = prefs.getString("widget_water_target_l", "2,8") ?: "2,8"

        val top = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundedBg(cardHex, "#10B981", 16)
            setPadding(dp(16), dp(14), dp(16), dp(14))
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(10) }
        }
        top.addView(TextView(this).apply {
            text = "🍲 $kcal  •  $prot"
            textSize = 16.5f
            setTextColor(Color.parseColor(textHex))
            setTypeface(null, android.graphics.Typeface.BOLD)
        })
        top.addView(TextView(this).apply {
            text = "💧 Wasser heute: $waterL / $targetL L"
            textSize = 14f
            setTextColor(Color.parseColor("#38BDF8"))
            setPadding(0, dp(6), 0, dp(10))
        })
        top.addView(Button(this).apply {
            text = "💧 +250 ml Wasser trinken"
            setTextColor(Color.WHITE)
            background = roundedBg("#0284C7", "#38BDF8", 12)
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(46))
            setOnClickListener {
                sendBroadcast(Intent(this@RemkLockscreenActivity, RemkWidgetProvider::class.java).apply {
                    action = RemkWidgetProvider.ACTION_ADD_WATER_250
                })
                uiHandler.postDelayed({ renderModeContent() }, 180L)
            }
        })
        contentHost.addView(top)

        val mealLabels = listOf("🌅 Frühstück", "☀️ Mittagessen", "🍎 Snack", "🌙 Abendessen")
        mealLabels.forEachIndexed { idx, lbl ->
            val done = prefs.getBoolean("meal_slot_done_$idx", false)
            val mKcal = prefs.getString("widget_meal${idx}_kcal", "") ?: ""
            contentHost.addView(TextView(this).apply {
                text = "${if (done) "☑" else "☐"} $lbl  ${if (mKcal.isNotEmpty()) "• $mKcal" else ""}"
                textSize = 14.5f
                setTextColor(Color.parseColor(if (done) "#10B981" else textHex))
                setTypeface(null, android.graphics.Typeface.BOLD)
                background = roundedBg(if (done) "#0E2922" else cardHex, if (done) "#10B981" else "#334155", 13)
                setPadding(dp(14), dp(13), dp(14), dp(13))
                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(7) }
                setOnClickListener {
                    sendBroadcast(Intent(this@RemkLockscreenActivity, RemkWidgetProvider::class.java).apply {
                        action = RemkWidgetProvider.ACTION_TOGGLE_MEAL_SLOT
                        putExtra("remk_extra_val", idx.toString())
                    })
                    uiHandler.postDelayed({ renderModeContent() }, 180L)
                }
            })
        }
    }

    private fun renderMobilityLockView(cardHex: String, textHex: String, mutedHex: String) {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            background = roundedBg(cardHex, "#38BDF8", 18)
            setPadding(dp(18), dp(22), dp(18), dp(22))
        }
        card.addView(TextView(this).apply {
            text = "🧘 MOBILITY & HALTE-TIMER"
            textSize = 13f
            setTextColor(Color.parseColor("#38BDF8"))
            setTypeface(null, android.graphics.Typeface.BOLD)
        })
        card.addView(TextView(this).apply {
            val mm = timerSecLeft / 60
            val ss = timerSecLeft % 60
            text = String.format("%02d:%02d", mm, ss)
            textSize = 46f
            setTextColor(Color.parseColor(textHex))
            setTypeface(null, android.graphics.Typeface.BOLD)
            setPadding(0, dp(10), 0, dp(16))
        })
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        listOf(30 to "30s", 60 to "60s", 90 to "90s", 120 to "2 Min").forEach { (sec, lbl) ->
            row.addView(Button(this).apply {
                text = lbl
                setTextColor(Color.WHITE)
                background = roundedBg("#0284C7", "#38BDF8", 12)
                layoutParams = LinearLayout.LayoutParams(0, dp(44), 1f).apply { setMargins(dp(3), 0, dp(3), 0) }
                setOnClickListener {
                    timerSecLeft = sec
                    timerRunning = true
                    uiHandler.removeCallbacks(tickRunnable)
                    uiHandler.postDelayed(tickRunnable, 1000L)
                    renderModeContent()
                }
            })
        }
        card.addView(row)
        if (timerRunning) {
            card.addView(Button(this).apply {
                text = "⏸️ Stoppen"
                setTextColor(Color.WHITE)
                background = roundedBg("#EF4444", "#EF4444", 12)
                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(44)).apply { topMargin = dp(10) }
                setOnClickListener {
                    timerRunning = false
                    uiHandler.removeCallbacks(tickRunnable)
                    renderModeContent()
                }
            })
        }
        contentHost.addView(card)
    }
}

// ============================================================================
// MERGED MODULE: RemkLockscreenManager.kt
// ============================================================================
/**
 * RE:MK v36.5 – Sperrbildschirm-Manager (An/Aus, Countdown-Timer & Wochen-Routinen)
 * Arbeitet auch bei komplett geschlossener App über AlarmManager + BootReceiver + leichten Service!
 */
object RemkLockscreenManager {
    const val PREFS = "REMK_NATIVE_OS_VAULT"
    const val KEY_CFG = "remk_v365_lockscreen_cfg_json"
    const val ACTION_ROUTINE_START = "eu.remk.hub.ACTION_LOCK_ROUTINE_START"
    const val ACTION_ROUTINE_STOP = "eu.remk.hub.ACTION_LOCK_ROUTINE_STOP"
    const val CHANNEL_ID = "remk_lockscreen_service_v365"
    const val NOTIF_ID = 9365

    fun getConfigJson(context: Context): String {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_CFG, "") ?: ""
    }

    fun getActiveMode(context: Context): String {
        val raw = getConfigJson(context)
        return try { JSONObject(raw).optString("mode", "shopping") } catch (e: Exception) { "shopping" }
    }

    fun getRemainingMinutes(context: Context): Int {
        val raw = getConfigJson(context)
        return try {
            val endMs = JSONObject(raw).optLong("endTimestampMs", 0L)
            if (endMs > System.currentTimeMillis()) ((endMs - System.currentTimeMillis()) / 60000L).toInt() + 1 else 0
        } catch (e: Exception) { 0 }
    }

    fun saveAndApplyConfig(context: Context, jsonStr: String) {
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        prefs.edit().putString(KEY_CFG, jsonStr).apply()
        val obj = try { JSONObject(jsonStr) } catch (e: Exception) { return }
        val enabled = obj.optBoolean("enabled", false)
        val mode = obj.optString("mode", "shopping")
        val endMs = obj.optLong("endTimestampMs", 0L)

        scheduleAllRoutines(context, obj.optJSONArray("routines"))

        if (enabled && (endMs == 0L || endMs > System.currentTimeMillis())) {
            startLockscreenService(context, mode, endMs)
        } else {
            stopLockscreenService(context)
        }
    }

    fun startLockscreenNow(context: Context, mode: String, durationMinutes: Int) {
        val endMs = if (durationMinutes > 0) System.currentTimeMillis() + durationMinutes * 60000L else 0L
        val obj = try { JSONObject(getConfigJson(context).ifEmpty { "{}" }) } catch (e: Exception) { JSONObject() }
        obj.put("enabled", true)
        obj.put("mode", mode)
        obj.put("endTimestampMs", endMs)
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_CFG, obj.toString()).apply()
        startLockscreenService(context, mode, endMs)
    }

    fun stopLockscreenMode(context: Context) {
        val obj = try { JSONObject(getConfigJson(context).ifEmpty { "{}" }) } catch (e: Exception) { JSONObject() }
        obj.put("enabled", false)
        obj.put("endTimestampMs", 0L)
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_CFG, obj.toString()).apply()
        cancelAlarm(context, 9501, ACTION_ROUTINE_STOP)
        stopLockscreenService(context)
    }

    fun startLockscreenService(context: Context, mode: String, endTimestampMs: Long) {
        try {
            if (endTimestampMs > System.currentTimeMillis()) {
                scheduleExactAlarm(context, endTimestampMs, 9501, ACTION_ROUTINE_STOP, mode, 0L)
            }
            val svc = Intent(context, RemkLockscreenService::class.java).apply {
                putExtra("remk_lock_mode", mode)
                putExtra("remk_lock_end_ms", endTimestampMs)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(svc)
            } else {
                context.startService(svc)
            }
        } catch (e: Exception) {}
    }

    fun stopLockscreenService(context: Context) {
        try {
            context.stopService(Intent(context, RemkLockscreenService::class.java))
        } catch (e: Exception) {}
    }

    fun rescheduleFromStorage(context: Context) {
        val raw = getConfigJson(context)
        if (raw.isEmpty()) return
        try {
            val obj = JSONObject(raw)
            scheduleAllRoutines(context, obj.optJSONArray("routines"))
            val enabled = obj.optBoolean("enabled", false)
            val endMs = obj.optLong("endTimestampMs", 0L)
            if (enabled && (endMs == 0L || endMs > System.currentTimeMillis())) {
                startLockscreenService(context, obj.optString("mode", "shopping"), endMs)
            }
        } catch (e: Exception) {}
    }

    private fun scheduleAllRoutines(context: Context, routines: JSONArray?) {
        if (routines == null) return
        val now = System.currentTimeMillis()
        for (i in 0 until routines.length()) {
            val r = routines.optJSONObject(i) ?: continue
            val reqStart = 9600 + i * 2
            val reqStop = 9601 + i * 2
            if (!r.optBoolean("enabled", false)) {
                cancelAlarm(context, reqStart, ACTION_ROUTINE_START)
                cancelAlarm(context, reqStop, ACTION_ROUTINE_STOP)
                continue
            }
            val jsDay = r.optInt("dayOfWeek", 6) // 0=So..6=Sa -> Calendar.SUNDAY=1..SATURDAY=7
            val calDay = (jsDay % 7) + 1
            val startMin = r.optInt("startMin", 16 * 60)
            val endMin = r.optInt("endMin", 17 * 60 + 30)
            val mode = r.optString("mode", "shopping")

            val startCal = Calendar.getInstance().apply {
                set(Calendar.DAY_OF_WEEK, calDay)
                set(Calendar.HOUR_OF_DAY, startMin / 60)
                set(Calendar.MINUTE, startMin % 60)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
                if (timeInMillis <= now) add(Calendar.WEEK_OF_YEAR, 1)
            }
            val durMs = ((endMin - startMin).coerceAtLeast(15)) * 60000L
            val endMs = startCal.timeInMillis + durMs

            scheduleExactAlarm(context, startCal.timeInMillis, reqStart, ACTION_ROUTINE_START, mode, endMs)
            scheduleExactAlarm(context, endMs, reqStop, ACTION_ROUTINE_STOP, mode, 0L)
        }
    }

    private fun scheduleExactAlarm(context: Context, triggerAtMs: Long, reqCode: Int, actionStr: String, mode: String, endMs: Long) {
        try {
            val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val i = Intent(context, RemkLockscreenReceiver::class.java).apply {
                action = actionStr
                putExtra("remk_lock_mode", mode)
                putExtra("remk_lock_end_ms", endMs)
            }
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            } else PendingIntent.FLAG_UPDATE_CURRENT
            val pi = PendingIntent.getBroadcast(context, reqCode, i, flags)

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
            }
        } catch (e: Exception) {}
    }

    private fun cancelAlarm(context: Context, reqCode: Int, actionStr: String) {
        try {
            val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val i = Intent(context, RemkLockscreenReceiver::class.java).apply { action = actionStr }
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            } else PendingIntent.FLAG_UPDATE_CURRENT
            am.cancel(PendingIntent.getBroadcast(context, reqCode, i, flags))
        } catch (e: Exception) {}
    }
}

class RemkLockscreenReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            RemkLockscreenManager.ACTION_ROUTINE_START -> {
                val mode = intent.getStringExtra("remk_lock_mode") ?: "shopping"
                val endMs = intent.getLongExtra("remk_lock_end_ms", 0L)
                val durMin = if (endMs > System.currentTimeMillis()) ((endMs - System.currentTimeMillis()) / 60000L).toInt().coerceAtLeast(1) else 60
                RemkLockscreenManager.startLockscreenNow(context, mode, durMin)
            }
            RemkLockscreenManager.ACTION_ROUTINE_STOP -> {
                RemkLockscreenManager.stopLockscreenMode(context)
                RemkLockscreenManager.rescheduleFromStorage(context)
            }
        }
    }
}

class RemkBootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) {
            RemkLockscreenManager.rescheduleFromStorage(context)
        }
    }
}

class RemkLockscreenService : Service() {
    private var activeMode: String = "shopping"
    private var endMs: Long = 0L
    private var screenReceiverRegistered = false

    private val screenReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            if (endMs > 0L && System.currentTimeMillis() >= endMs) {
                RemkLockscreenManager.stopLockscreenMode(context)
                stopSelf()
                return
            }
            if (intent.action == Intent.ACTION_SCREEN_ON) {
                val km = context.getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
                if (km != null && km.isKeyguardLocked) {
                    try {
                        val open = Intent(context, RemkLockscreenActivity::class.java).apply {
                            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
                            putExtra("remk_lock_mode", activeMode)
                        }
                        context.startActivity(open)
                    } catch (e: Exception) {}
                }
            }
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        activeMode = intent?.getStringExtra("remk_lock_mode") ?: RemkLockscreenManager.getActiveMode(this)
        endMs = intent?.getLongExtra("remk_lock_end_ms", 0L) ?: 0L
        startForegroundNotif()

        if (!screenReceiverRegistered) {
            val f = IntentFilter().apply {
                addAction(Intent.ACTION_SCREEN_ON)
                addAction(Intent.ACTION_SCREEN_OFF)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(screenReceiver, f, Context.RECEIVER_NOT_EXPORTED)
            } else {
                registerReceiver(screenReceiver, f)
            }
            screenReceiverRegistered = true
        }
        return START_STICKY
    }

    private fun startForegroundNotif() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val ch = NotificationChannel(
                RemkLockscreenManager.CHANNEL_ID,
                "RE:MK Aktiver Sperrbildschirm-Modus",
                NotificationManager.IMPORTANCE_LOW
            )
            nm.createNotificationChannel(ch)
        }
        val modeLabel = when (activeMode) {
            "workout" -> "🏋️ Training"
            "nutrition" -> "🍲 Ernährung"
            "mobility" -> "🧘 Mobility"
            else -> "🛒 Einkaufsliste"
        }
        val openPi = PendingIntent.getActivity(
            this, 9366,
            Intent(this, RemkLockscreenActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra("remk_lock_mode", activeMode)
            },
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE else PendingIntent.FLAG_UPDATE_CURRENT
        )
        val stopPi = PendingIntent.getBroadcast(
            this, 9367,
            Intent(this, RemkLockscreenReceiver::class.java).apply { action = RemkLockscreenManager.ACTION_ROUTINE_STOP },
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE else PendingIntent.FLAG_UPDATE_CURRENT
        )
        val remMin = RemkLockscreenManager.getRemainingMinutes(this)
        val notif = NotificationCompat.Builder(this, RemkLockscreenManager.CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .setContentTitle("🔒 RE:MK Sperrbildschirm aktiv: $modeLabel")
            .setContentText(if (remMin > 0) "Automatisch aus in ca. $remMin Min. • Tippen zum Öffnen" else "Tippen zum direkten Öffnen ohne Entsperren")
            .setOngoing(true)
            .setLocalOnly(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(openPi)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Ausschalten", stopPi)
            .build()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(RemkLockscreenManager.NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(RemkLockscreenManager.NOTIF_ID, notif)
        }
    }

    override fun onDestroy() {
        if (screenReceiverRegistered) {
            try { unregisterReceiver(screenReceiver) } catch (e: Exception) {}
            screenReceiverRegistered = false
        }
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
