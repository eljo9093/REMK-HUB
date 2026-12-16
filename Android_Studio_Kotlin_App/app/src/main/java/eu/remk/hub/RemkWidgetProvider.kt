package eu.remk.hub

import android.app.Activity
import android.app.NotificationManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.Window
import android.widget.Button
import android.widget.LinearLayout
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import android.widget.TextView
import androidx.core.app.RemoteInput
import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale
import kotlin.math.roundToInt

/**
 * RE:MK v42.2 — 4 Modulare Android-Widgets + Zentraler Action-Receiver:
 * 1. RemkWidgetProvider (Quick-Capture & Fokus 4x1 + Broadcast-Receiver fuer Watch & Lockscreen)
 * 2. RemkScrollListWidgetProvider + RemkScrollListWidgetService (Scroll-Liste 4x3/4x4 mit Soft-Check & Undo)
 * 3. RemkGymCockpitWidgetProvider (Gym-Cockpit 4x3 mit nativem Chronometer-Countdown, 1RM, Undo & Ruhetag-Modus)
 * 4. RemkSmartCockpitWidgetProvider (360° Smart-Cockpit 4x4/4x5 mit 3D-Figur, 6 Achsen, gefixtem XP-Balken & JETZT DRAN)
 * + RemkWidgetConfigActivity (Instanz-Modus pro appWidgetId, rollensicher)
 */
class RemkWidgetProvider : AppWidgetProvider() {

    companion object {
        const val PREFS_NAME = "REMK_NATIVE_OS_VAULT"
        const val EXTRA_WIDGET_ACTION = "remk_study_widget_action"
        const val ACTION_START_DAILY = "start_daily"

        const val ACTION_ADD_WATER_250 = "eu.remk.hub.ACTION_ADD_WATER_250"
        const val ACTION_TOGGLE_MEAL_SLOT = "eu.remk.hub.ACTION_TOGGLE_MEAL_SLOT"
        const val ACTION_TOGGLE_SHOP_ITEM = "eu.remk.hub.ACTION_TOGGLE_SHOP_ITEM"
            const val ACTION_OPEN_LOCKSCREEN_QUICK = "eu.remk.hub.ACTION_OPEN_LOCKSCREEN_QUICK"
        const val ACTION_WORKOUT_STEP_WEIGHT = "eu.remk.hub.ACTION_WORKOUT_STEP_WEIGHT"
        const val ACTION_WORKOUT_STEP_REPS = "eu.remk.hub.ACTION_WORKOUT_STEP_REPS"
        const val ACTION_WORKOUT_COMPLETE_SET = "eu.remk.hub.ACTION_WORKOUT_COMPLETE_SET"
        const val ACTION_STARTER_WEIGHT_HELP = "eu.remk.hub.ACTION_STARTER_WEIGHT_HELP"
        const val ACTION_TOGGLE_COACH_MUTE = "eu.remk.hub.ACTION_TOGGLE_COACH_MUTE"
        const val ACTION_START_TIMER_90 = "eu.remk.hub.ACTION_START_TIMER_90"
        const val ACTION_COCKPIT_ROTATE_BODY = "eu.remk.hub.ACTION_COCKPIT_ROTATE_BODY"
            const val ACTION_COCKPIT_TOGGLE_QUEST = "eu.remk.hub.ACTION_COCKPIT_TOGGLE_QUEST"
        const val ACTION_WORKOUT_SWITCH_EX = "eu.remk.hub.ACTION_WORKOUT_SWITCH_EX"
        const val ACTION_NATIVE_REST_DONE = "eu.remk.hub.ACTION_NATIVE_REST_DONE"
        const val ACTION_REFRESH_WIDGETS = "eu.remk.hub.ACTION_REFRESH_WIDGETS"
        const val ACTION_WATCH_COMPLETE_SET = "eu.remk.hub.ACTION_WATCH_COMPLETE_SET"
        const val ACTION_WATCH_LOG_CUSTOM_SET = "eu.remk.hub.ACTION_WATCH_LOG_CUSTOM_SET"
        const val ACTION_WATCH_ADD_REST_30 = "eu.remk.hub.ACTION_WATCH_ADD_REST_30"
        const val ACTION_WEAR_SYNC_EVENT = "eu.remk.hub.ACTION_WEAR_SYNC_EVENT"
        const val ACTION_EXECUTE_WATCH_COMMAND = "eu.remk.hub.ACTION_EXECUTE_WATCH_COMMAND"
        const val KEY_WATCH_WEIGHT_REPS_INPUT = "remk_watch_weight_reps_input"

        const val ACTION_LIST_ITEM_TOGGLE = "eu.remk.hub.ACTION_LIST_ITEM_TOGGLE"
        const val ACTION_LIST_UNDO = "eu.remk.hub.ACTION_LIST_UNDO"
        const val ACTION_GYM_UNDO = "eu.remk.hub.ACTION_GYM_UNDO"
        const val ACTION_GYM_REST_SKIP = "eu.remk.hub.ACTION_GYM_REST_SKIP"
        const val ACTION_GYM_TOGGLE_RESTDAY = "eu.remk.hub.ACTION_GYM_TOGGLE_RESTDAY"

        fun enqueueCommandForWebView(context: Context, cmd: String, payload: String) {
            try {
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val rawQueue = prefs.getString("pending_commands_queue_v251", "[]") ?: "[]"
                val arr = try { JSONArray(rawQueue) } catch (_: Exception) { JSONArray() }
                arr.put(JSONObject().apply {
                    put("cmd", cmd)
                    put("payload", payload)
                    put("ts", System.currentTimeMillis())
                })
                prefs.edit()
                    .putString("pending_commands_queue_v251", arr.toString())
                    .putString("pending_watch_cmd", cmd)
                    .putString("pending_watch_payload", payload)
                    .apply()
                context.sendBroadcast(Intent(ACTION_EXECUTE_WATCH_COMMAND).setPackage(context.packageName))
            } catch (_: Exception) {}
        }

        fun enqueueHubWidgetAction(context: Context, actionObj: JSONObject) {
            try {
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val raw = prefs.getString("widget_pending_actions_v422", "[]") ?: "[]"
                val arr = try { JSONArray(raw) } catch (_: Exception) { JSONArray() }
                arr.put(actionObj)
                prefs.edit().putString("widget_pending_actions_v422", arr.toString()).apply()
            } catch (_: Exception) {}
        }

        fun ensureDailyWaterReset(context: Context) {
            try {
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val todayStr = java.text.SimpleDateFormat("yyyyMMdd", Locale.GERMANY).format(java.util.Date())
                val lastWaterDate = prefs.getString("water_date_stamp", "") ?: ""
                if (lastWaterDate != todayStr) {
                    val targetL = prefs.getString("widget_water_target_l", "2,8") ?: "2,8"
                    prefs.edit()
                        .putString("water_date_stamp", todayStr)
                        .putInt("widget_water_ml", 0)
                        .putInt("pending_widget_water_add_ml", 0)
                        .putString("widget_water", "💧 0,00 / $targetL L")
                        .putBoolean("meal_slot_done_0", false)
                        .putBoolean("meal_slot_done_1", false)
                        .putBoolean("meal_slot_done_2", false)
                        .putBoolean("meal_slot_done_3", false)
                        .apply()
                }
            } catch (_: Exception) {}
        }

        fun broadcastUpdateAllWidgets(context: Context) {
            try {
                val mgr = AppWidgetManager.getInstance(context)
                val providers = arrayOf(
                    RemkWidgetProvider::class.java,
                    RemkScrollListWidgetProvider::class.java,
                    RemkGymCockpitWidgetProvider::class.java,
                    RemkSmartCockpitWidgetProvider::class.java
                )
                for (cls in providers) {
                    val ids = mgr.getAppWidgetIds(ComponentName(context, cls))
                    if (ids != null && ids.isNotEmpty()) {
                        val intent = Intent(context, cls).apply {
                            action = AppWidgetManager.ACTION_APPWIDGET_UPDATE
                            putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
                        }
                        context.sendBroadcast(intent)
                        if (cls == RemkScrollListWidgetProvider::class.java) {
                            mgr.notifyAppWidgetViewDataChanged(ids, R.id.w2_list_view)
                        }
                    }
                }
            } catch (_: Exception) {}
        }

        fun buildLaunchPendingIntent(
            context: Context,
            mode: String,
            reqCode: Int,
            sportMode: String = ""
        ): PendingIntent {
            val intent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra("remk_widget_mode", mode)
                if (mode == "study") putExtra(EXTRA_WIDGET_ACTION, ACTION_START_DAILY)
                if (sportMode.isNotEmpty()) putExtra("remk_sport_mode", sportMode)
            }
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            } else PendingIntent.FLAG_UPDATE_CURRENT
            return PendingIntent.getActivity(context, reqCode, intent, flags)
        }

        fun buildQuickInputPendingIntent(context: Context, quickMode: String, reqCode: Int): PendingIntent {
            val intent = Intent(context, RemkQuickInputActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION
                putExtra("remk_quick_mode", quickMode)
            }
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            } else PendingIntent.FLAG_UPDATE_CURRENT
            return PendingIntent.getActivity(context, reqCode, intent, flags)
        }

        fun buildConfigPendingIntent(context: Context, widgetKind: String, appWidgetId: Int, reqCode: Int): PendingIntent {
            val intent = Intent(context, RemkWidgetConfigActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION
                putExtra("widget_kind", widgetKind)
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
            }
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            } else PendingIntent.FLAG_UPDATE_CURRENT
            return PendingIntent.getActivity(context, reqCode, intent, flags)
        }

        fun buildBroadcastPendingIntent(
            context: Context,
            actionStr: String,
            reqCode: Int,
            mutableForRemoteInput: Boolean = false,
            extraVal: String = ""
        ): PendingIntent {
            val intent = Intent(context, RemkWidgetProvider::class.java).apply {
                action = actionStr
                if (extraVal.isNotEmpty()) putExtra("remk_extra_val", extraVal)
            }
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                PendingIntent.FLAG_UPDATE_CURRENT or (if (mutableForRemoteInput) PendingIntent.FLAG_MUTABLE else PendingIntent.FLAG_IMMUTABLE)
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or (if (mutableForRemoteInput) 0 else PendingIntent.FLAG_IMMUTABLE)
            } else PendingIntent.FLAG_UPDATE_CURRENT
            return PendingIntent.getBroadcast(context, reqCode, intent, flags)
        }

        fun syncLegacyTop3ShopSlotsFromList(prefs: android.content.SharedPreferences, arr: JSONArray) {
            val openList = mutableListOf<String>()
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                if (!o.optBoolean("checked", false)) {
                    val q = o.optInt("qty", 1)
                    val t = o.optString("text", "").trim()
                    if (t.isNotEmpty()) openList.add(if (q > 1) "${q}× $t" else t)
                }
            }
            val ed = prefs.edit().putInt("widget_shop_open_count_v365", openList.size)
            for (k in 0..2) {
                val txt = openList.getOrNull(k)
                ed.putString("widget_shop_item_$k", if (txt != null) "☐ $txt" else "✓ Alle Artikel erledigt")
            }
            ed.apply()
        }

        fun safeKcalText(prefs: android.content.SharedPreferences): String {
            val raw = prefs.getString("widget_kcal", "2500 kcal") ?: "2500 kcal"
            val n = Regex("\\d+").find(raw)?.value?.toIntOrNull()
            return if (n != null && n > 6500) "2500 kcal" else raw
        }

        fun formatWaterLiters(ml: Int): String {
            return String.format(Locale.GERMANY, "%.2f L", ml / 1000.0)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val extraVal = intent.getStringExtra("remk_extra_val") ?: ""

        when (intent.action) {
            ACTION_ADD_WATER_250 -> {
                ensureDailyWaterReset(context)
                val curMl = prefs.getInt("widget_water_ml", 0) + 250
                val pendingAdd = prefs.getInt("pending_widget_water_add_ml", 0) + 250
                val targetL = prefs.getString("widget_water_target_l", "2,8") ?: "2,8"
                prefs.edit()
                    .putInt("widget_water_ml", curMl)
                    .putInt("pending_widget_water_add_ml", pendingAdd)
                    .putString("widget_water", "💧 ${formatWaterLiters(curMl)} / $targetL L")
                    .apply()
                enqueueHubWidgetAction(context, JSONObject().apply { put("cmd", "add_water"); put("ml", 250) })
                broadcastUpdateAllWidgets(context)
            }

            ACTION_TOGGLE_MEAL_SLOT -> {
                val slot = extraVal.toIntOrNull() ?: 0
                val key = "meal_slot_done_$slot"
                val nxt = !prefs.getBoolean(key, false)
                prefs.edit().putBoolean(key, nxt).apply()
                enqueueCommandForWebView(context, "TOGGLE_MEAL_SLOT", slot.toString())
                broadcastUpdateAllWidgets(context)
            }

            ACTION_TOGGLE_SHOP_ITEM -> {
                val clean = extraVal.trim()
                if (clean.isNotEmpty()) {
                    toggleShopByIdOrText(context, prefs, clean, "")
                    broadcastUpdateAllWidgets(context)
                }
            }

            ACTION_LIST_ITEM_TOGGLE -> {
                val mode = intent.getStringExtra("list_mode") ?: "shop"
                val itemId = intent.getStringExtra("item_id") ?: ""
                val itemTitle = intent.getStringExtra("item_title") ?: ""
                val slotIdx = intent.getIntExtra("slot_idx", 0)
                when (mode) {
                    "shop" -> {
                        toggleShopByIdOrText(context, prefs, itemTitle, itemId)
                        prefs.edit()
                            .putString("w2_last_undo_mode", "shop")
                            .putString("w2_last_undo_id", itemId)
                            .putString("w2_last_undo_title", itemTitle)
                            .apply()
                    }
                    "tasks" -> {
                        toggleHubTaskById(context, prefs, itemId)
                        prefs.edit()
                            .putString("w2_last_undo_mode", "tasks")
                            .putString("w2_last_undo_id", itemId)
                            .putString("w2_last_undo_title", itemTitle)
                            .apply()
                    }
                    "meals" -> {
                        val key = "meal_slot_done_$slotIdx"
                        val nxt = !prefs.getBoolean(key, false)
                        prefs.edit()
                            .putBoolean(key, nxt)
                            .putString("w2_last_undo_mode", "meals")
                            .putString("w2_last_undo_id", slotIdx.toString())
                            .putString("w2_last_undo_title", itemTitle)
                            .apply()
                        enqueueCommandForWebView(context, "TOGGLE_MEAL_SLOT", slotIdx.toString())
                    }
                    "plan" -> {
                        val launch = Intent(context, MainActivity::class.java).apply {
                            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
                            putExtra("remk_widget_mode", "workout")
                        }
                        context.startActivity(launch)
                    }
                }
                broadcastUpdateAllWidgets(context)
            }

            ACTION_LIST_UNDO -> {
                val mode = prefs.getString("w2_last_undo_mode", "") ?: ""
                val id = prefs.getString("w2_last_undo_id", "") ?: ""
                val title = prefs.getString("w2_last_undo_title", "") ?: ""
                when (mode) {
                    "shop" -> toggleShopByIdOrText(context, prefs, title, id)
                    "tasks" -> toggleHubTaskById(context, prefs, id)
                    "meals" -> {
                        val slot = id.toIntOrNull() ?: 0
                        val key = "meal_slot_done_$slot"
                        prefs.edit().putBoolean(key, !prefs.getBoolean(key, false)).apply()
                        enqueueCommandForWebView(context, "TOGGLE_MEAL_SLOT", slot.toString())
                    }
                }
                prefs.edit().remove("w2_last_undo_mode").remove("w2_last_undo_id").remove("w2_last_undo_title").apply()
                broadcastUpdateAllWidgets(context)
            }

            ACTION_WORKOUT_STEP_WEIGHT -> {
                val delta = extraVal.replace(",", ".").toDoubleOrNull() ?: 2.5
                val cur = (prefs.getString("watch_target_weight", "80") ?: "80").replace(",", ".").toDoubleOrNull() ?: 80.0
                val nxt = (cur + delta).coerceAtLeast(0.0)
                prefs.edit().putString("watch_target_weight", nxt.toString()).apply()
                enqueueCommandForWebView(context, "STEP_WORKOUT_WEIGHT", delta.toString())
                broadcastUpdateAllWidgets(context)
            }

            ACTION_WORKOUT_STEP_REPS -> {
                val delta = extraVal.toIntOrNull() ?: 1
                val cur = (prefs.getString("watch_target_reps", "10") ?: "10").toIntOrNull() ?: 10
                val nxt = (cur + delta).coerceIn(1, 50)
                prefs.edit().putString("watch_target_reps", nxt.toString()).apply()
                enqueueCommandForWebView(context, "STEP_WORKOUT_REPS", delta.toString())
                broadcastUpdateAllWidgets(context)
            }

            ACTION_WORKOUT_COMPLETE_SET, ACTION_WATCH_COMPLETE_SET -> {
                val curSet = prefs.getInt("gym_active_set_v422", 1)
                val endElapsed = SystemClock.elapsedRealtime() + 90_000L
                prefs.edit()
                    .putInt("gym_prev_set_v422", curSet)
                    .putInt("gym_active_set_v422", if (curSet >= 3) 1 else curSet + 1)
                    .putLong("gym_rest_end_elapsed_v422", endElapsed)
                    .apply()
                enqueueCommandForWebView(context, "COMPLETE_SET", extraVal.ifEmpty { "active" })
                dismissWatchNotification(context)
                broadcastUpdateAllWidgets(context)
            }

            ACTION_GYM_UNDO -> {
                val prev = prefs.getInt("gym_prev_set_v422", 1)
                prefs.edit()
                    .putInt("gym_active_set_v422", prev)
                    .putLong("gym_rest_end_elapsed_v422", 0L)
                    .apply()
                broadcastUpdateAllWidgets(context)
            }

            ACTION_START_TIMER_90 -> {
                val endElapsed = SystemClock.elapsedRealtime() + 90_000L
                prefs.edit().putLong("gym_rest_end_elapsed_v422", endElapsed).apply()
                enqueueCommandForWebView(context, "START_TIMER_90", "90")
                broadcastUpdateAllWidgets(context)
            }

            ACTION_WATCH_ADD_REST_30 -> {
                val curEnd = prefs.getLong("gym_rest_end_elapsed_v422", 0L)
                val base = if (curEnd > SystemClock.elapsedRealtime()) curEnd else SystemClock.elapsedRealtime()
                prefs.edit().putLong("gym_rest_end_elapsed_v422", base + 30_000L).apply()
                enqueueCommandForWebView(context, "ADD_REST_30", "30")
                broadcastUpdateAllWidgets(context)
            }

            ACTION_GYM_REST_SKIP, ACTION_NATIVE_REST_DONE -> {
                prefs.edit().putLong("gym_rest_end_elapsed_v422", 0L).apply()
                broadcastUpdateAllWidgets(context)
            }

            ACTION_GYM_TOGGLE_RESTDAY -> {
                val cur = prefs.getBoolean("gym_restday_mode_v422", false)
                prefs.edit().putBoolean("gym_restday_mode_v422", !cur).apply()
                broadcastUpdateAllWidgets(context)
            }

            ACTION_TOGGLE_COACH_MUTE -> {
                val muted = !prefs.getBoolean("coach_muted_v251", false)
                prefs.edit().putBoolean("coach_muted_v251", muted).apply()
                enqueueCommandForWebView(context, "SET_COACH_MUTE", if (muted) "off" else "on")
                broadcastUpdateAllWidgets(context)
            }

            ACTION_WORKOUT_SWITCH_EX -> {
                val d = extraVal.toIntOrNull() ?: 1
                enqueueCommandForWebView(context, "SWITCH_EXERCISE", d.toString())
                broadcastUpdateAllWidgets(context)
            }

            ACTION_STARTER_WEIGHT_HELP -> {
                enqueueCommandForWebView(context, "APPLY_STARTER_WEIGHT_HELP", "1")
                broadcastUpdateAllWidgets(context)
            }

            ACTION_WATCH_LOG_CUSTOM_SET -> {
                val remote = RemoteInput.getResultsFromIntent(intent)
                val custom = remote?.getCharSequence(KEY_WATCH_WEIGHT_REPS_INPUT)?.toString()?.trim() ?: extraVal
                if (custom.isNotEmpty()) {
                    enqueueCommandForWebView(context, "LOG_CUSTOM_SET", custom)
                    dismissWatchNotification(context)
                    broadcastUpdateAllWidgets(context)
                }
            }

            ACTION_COCKPIT_ROTATE_BODY -> {
                val nextAngle = (prefs.getInt("cockpit_body_angle_v368", 0) + 1) % 2
                prefs.edit().putInt("cockpit_body_angle_v368", nextAngle).apply()
                broadcastUpdateAllWidgets(context)
            }

            ACTION_COCKPIT_TOGGLE_QUEST -> {
                val slot = extraVal.toIntOrNull() ?: 0
                val key = "widget_m${slot + 1}_done_v379"
                val nextDone = !prefs.getBoolean(key, false)
                val curXpPct = prefs.getInt("widget_xp_pct_v368", 0)
                val nextXpPct = (curXpPct + if (nextDone) 10 else -10).coerceIn(0, 100)
                prefs.edit()
                    .putBoolean(key, nextDone)
                    .putInt("widget_xp_pct_v368", nextXpPct)
                    .apply()
                enqueueCommandForWebView(context, "TOGGLE_COCKPIT_QUEST", slot.toString())
                broadcastUpdateAllWidgets(context)
            }

            ACTION_OPEN_LOCKSCREEN_QUICK -> {
                val lockIntent = Intent(context, RemkLockscreenActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
                    putExtra("remk_lock_mode", extraVal.ifEmpty { "shopping" })
                }
                context.startActivity(lockIntent)
            }

            ACTION_REFRESH_WIDGETS, ACTION_WEAR_SYNC_EVENT -> {
                broadcastUpdateAllWidgets(context)
            }
        }
    }

    private fun toggleShopByIdOrText(context: Context, prefs: android.content.SharedPreferences, text: String, id: String) {
        try {
            val raw = prefs.getString("remk_shop_list_sync_v365", "[]") ?: "[]"
            val arr = try { JSONArray(raw) } catch (_: Exception) { JSONArray() }
            var matchedText = text
            var matchedId = id
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val oId = o.optString("id", "")
                val oTxt = o.optString("text", "")
                if ((id.isNotEmpty() && oId == id) || (text.isNotEmpty() && oTxt.equals(text, ignoreCase = true))) {
                    o.put("checked", !o.optBoolean("checked", false))
                    matchedText = oTxt
                    matchedId = oId
                    break
                }
            }
            prefs.edit().putString("remk_shop_list_sync_v365", arr.toString()).apply()
            syncLegacyTop3ShopSlotsFromList(prefs, arr)
            if (matchedId.isNotEmpty()) {
                enqueueHubWidgetAction(context, JSONObject().apply { put("cmd", "toggle_shop"); put("id", matchedId) })
            }
            if (matchedText.isNotEmpty()) {
                enqueueCommandForWebView(context, "TOGGLE_SHOP_ITEM_TEXT", matchedText)
            }
        } catch (_: Exception) {}
    }

    private fun toggleHubTaskById(context: Context, prefs: android.content.SharedPreferences, taskId: String) {
        if (taskId.isEmpty()) return
        try {
            val rawHub = prefs.getString("widget_unified_hub_json_v422", "") ?: ""
            if (rawHub.isNotBlank()) {
                val hubObj = JSONObject(rawHub)
                val heute = hubObj.optJSONObject("heute")
                val items = heute?.optJSONArray("items")
                if (items != null) {
                    for (i in 0 until items.length()) {
                        val t = items.optJSONObject(i) ?: continue
                        if (t.optString("id", "") == taskId) {
                            val curSt = t.optString("status", "open")
                            t.put("status", if (curSt == "done") "open" else "done")
                            break
                        }
                    }
                    prefs.edit().putString("widget_unified_hub_json_v422", hubObj.toString()).apply()
                }
            }
            enqueueHubWidgetAction(context, JSONObject().apply { put("cmd", "toggle_task"); put("id", taskId) })
        } catch (_: Exception) {}
    }

    private fun dismissWatchNotification(context: Context) {
        try {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.cancel(7701)
            nm.cancel(7702)
        } catch (_: Exception) {}
    }

    // WIDGET 1: RE:MK Quick-Capture & Fokus (4x1)
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        ensureDailyWaterReset(context)
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val role = prefs.getString("active_user_role_v422", "parent") ?: "parent"
        val teenMode = prefs.getBoolean("active_teen_mode_v427", false)
        val teenAllow360 = prefs.getBoolean("active_teen_allow_360_v427", false)
        val isKids = role == "child" && !teenMode
        val isTeen = role == "child" && teenMode
        val isGrand = role == "grandparent"
        val allow360 = (role != "child" && !isGrand) || (teenMode && teenAllow360)
        val waterMl = prefs.getInt("widget_water_ml", 0)
        val waterLbl = if (isKids) "Kids-Modus" else (if (isGrand) "Familien-Gast" else "💧 ${formatWaterLiters(waterMl)}")

        for (id in appWidgetIds) {
            val defaultMode = if (isKids || isGrand) "focus_hub" else (if (isTeen) "focus_study" else "quick_capture")
            val rawMode = prefs.getString("w1_mode_$id", defaultMode) ?: defaultMode
            val mode = when {
                isGrand -> "focus_hub"
                isKids && rawMode != "focus_hub" && rawMode != "focus_study" -> "focus_hub"
                !allow360 && (rawMode == "focus_macros" || rawMode == "focus_vital") -> "focus_study"
                else -> rawMode
            }
            val views = RemoteViews(context.packageName, R.layout.remk_w_quick_focus)
            views.setTextViewText(R.id.w1_water_stat, waterLbl)
            views.setOnClickPendingIntent(R.id.w1_btn_config, buildConfigPendingIntent(context, "w1", id, 1100 + id))

            if (mode == "quick_capture") {
                views.setTextViewText(R.id.w1_mode_badge, "⚡ RE:MK QUICK-CAPTURE")
                views.setViewVisibility(R.id.w1_capture_row, View.VISIBLE)
                views.setViewVisibility(R.id.w1_focus_row, View.GONE)
                views.setOnClickPendingIntent(R.id.w1_act_task, buildQuickInputPendingIntent(context, "hub_task_text", 1201))
                views.setOnClickPendingIntent(R.id.w1_act_voice, buildQuickInputPendingIntent(context, "hub_task_voice", 1202))
                views.setOnClickPendingIntent(R.id.w1_act_scan, buildLaunchPendingIntent(context, "hub_scan", 1203))
                views.setOnClickPendingIntent(R.id.w1_act_water, buildBroadcastPendingIntent(context, ACTION_ADD_WATER_250, 1204))
            } else {
                views.setViewVisibility(R.id.w1_capture_row, View.GONE)
                views.setViewVisibility(R.id.w1_focus_row, View.VISIBLE)
                when (mode) {
                    "focus_study" -> {
                        val course = prefs.getString("study_widget_course_v422", "RE:MK Study") ?: "RE:MK Study"
                        val due = prefs.getInt("study_widget_due_v422", 0)
                        val nextRemTitle = prefs.getString("active_next_rem_title_v427", "") ?: ""
                        val nextRemDays = prefs.getInt("active_next_rem_days_v427", -1)
                        views.setTextViewText(R.id.w1_mode_badge, if (isKids) "RE:MK KIDS · HEUTE LERNEN" else (if (isTeen) "RE:MK TEEN · STUDY" else "📚 STUDY FOKUS"))
                        views.setTextViewText(R.id.w1_focus_title, if (isTeen && nextRemTitle.isNotEmpty() && nextRemDays >= 0) "$nextRemTitle · in $nextRemDays T." else course)
                        views.setTextViewText(R.id.w1_focus_sub, if (isKids) "5-Min.-Runde (Ohne KI) · ${if (due > 0) "$due Karten" else "Bereit"}" else (if (due > 0) "$due fällige Lernkarten" else "Alle Karten aktuell"))
                        views.setTextViewText(R.id.w1_focus_cta, if (isKids) "Starten" else "▶ Lernen")
                        views.setOnClickPendingIntent(R.id.w1_focus_cta, buildLaunchPendingIntent(context, "study", 1301))
                    }
                    "focus_macros" -> {
                        val kcal = safeKcalText(prefs)
                        val prot = prefs.getString("widget_prot", "160g") ?: "160g"
                        views.setTextViewText(R.id.w1_mode_badge, "🍎 MAKROS & WASSER")
                        views.setTextViewText(R.id.w1_focus_title, "$kcal · EW $prot")
                        views.setTextViewText(R.id.w1_focus_sub, "Wasser heute: ${formatWaterLiters(waterMl)}")
                        views.setTextViewText(R.id.w1_focus_cta, "💧 +250ml")
                        views.setOnClickPendingIntent(R.id.w1_focus_cta, buildBroadcastPendingIntent(context, ACTION_ADD_WATER_250, 1302))
                    }
                    "focus_vital" -> {
                        val steps = prefs.getString("widget_steps", "0") ?: "0"
                        val pulse = prefs.getString("widget_pulse", "-- BPM") ?: "-- BPM"
                        views.setTextViewText(R.id.w1_mode_badge, "❤️ AUSDAUER & VITAL")
                        views.setTextViewText(R.id.w1_focus_title, "🚶 $steps Schritte")
                        views.setTextViewText(R.id.w1_focus_sub, "Puls: $pulse · GPS bereit")
                        views.setTextViewText(R.id.w1_focus_cta, "🏃 GPS")
                        views.setOnClickPendingIntent(R.id.w1_focus_cta, buildLaunchPendingIntent(context, "cardio", 1303))
                    }
                    else -> { // focus_hub
                        val rawHub = prefs.getString("widget_unified_hub_json_v422", "") ?: ""
                        var pinTxt = "Alles im grünen Bereich"
                        var subTxt = "RE:MK HUB bereit"
                        try {
                            if (rawHub.isNotBlank()) {
                                val h = JSONObject(rawHub).optJSONObject("heute")
                                if (h != null) {
                                    pinTxt = h.optString("pinText", pinTxt)
                                    subTxt = "${h.optInt("doneCount", 0)} / ${h.optInt("totalCount", 0)} erledigt"
                                }
                            }
                        } catch (_: Exception) {}
                        views.setTextViewText(R.id.w1_mode_badge, if (isKids) "RE:MK KIDS · MEINE MISSIONEN" else (if (isGrand) "RE:MK · TERMINE & BESUCHE" else "✓ HUB HEUTE"))
                        views.setTextViewText(R.id.w1_focus_title, pinTxt)
                        views.setTextViewText(R.id.w1_focus_sub, subTxt)
                        views.setTextViewText(R.id.w1_focus_cta, "+ Aufgabe")
                        views.setOnClickPendingIntent(R.id.w1_focus_cta, buildQuickInputPendingIntent(context, "hub_task_text", 1304))
                    }
                }
            }
            appWidgetManager.updateAppWidget(id, views)
        }
    }
}

// =============================================================================
// WIDGET 2: RE:MK Scroll-Liste (4x3 / 4x4) — RemoteViewsService + Soft-Check Undo
// =============================================================================
class RemkScrollListWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        val prefs = context.getSharedPreferences(RemkWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
        val hasUndo = !(prefs.getString("w2_last_undo_mode", "") ?: "").isNullOrEmpty()

        val role = prefs.getString("active_user_role_v422", "parent") ?: "parent"
        val teenMode = prefs.getBoolean("active_teen_mode_v427", false)
        val isGrand = role == "grandparent"
        val allowShop = (role != "child" && !isGrand) || (teenMode && prefs.getBoolean("active_teen_allow_shop_v427", true))
        val allow360 = (role != "child" && !isGrand) || (teenMode && prefs.getBoolean("active_teen_allow_360_v427", false))
        val isKids = role == "child" && !teenMode

        for (id in appWidgetIds) {
            val rawMode = prefs.getString("w2_mode_$id", if (isKids || isGrand) "tasks" else "shop") ?: (if (isKids || isGrand) "tasks" else "shop")
            val mode = when {
                isGrand -> "tasks"
                !allowShop && rawMode == "shop" -> "tasks"
                !allow360 && (rawMode == "meals" || rawMode == "plan") -> "tasks"
                else -> rawMode
            }
            val views = RemoteViews(context.packageName, R.layout.remk_w_scroll_list)

            val (titleTxt, subTxt) = when (mode) {
                "tasks" -> (if (isKids) "MEINE MISSIONEN" else (if (isGrand) "FÜR UNS · FAMILIE" else "✓ AUFGABEN (HUB)")) to "Antippen zum Abhaken"
                "meals" -> "🍎 MAHLZEITEN" to "${RemkWidgetProvider.safeKcalText(prefs)} · EW ${prefs.getString("widget_prot", "--")}"
                "plan" -> "📅 TRAININGSPLAN" to (prefs.getString("widget_cal_today_title", "Wochenplan bereit") ?: "Wochenplan bereit")
                else -> "🛒 EINKAUFSLISTE" to "${prefs.getInt("widget_shop_open_count_v365", 0)} Artikel offen"
            }
            views.setTextViewText(R.id.w2_title, titleTxt)
            views.setTextViewText(R.id.w2_sub, subTxt)
            views.setViewVisibility(R.id.w2_btn_undo, if (hasUndo) View.VISIBLE else View.GONE)
            views.setOnClickPendingIntent(R.id.w2_btn_undo, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_LIST_UNDO, 2100 + id))
            views.setOnClickPendingIntent(R.id.w2_btn_config, RemkWidgetProvider.buildConfigPendingIntent(context, "w2", id, 2200 + id))

            val svcIntent = Intent(context, RemkScrollListWidgetService::class.java).apply {
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                putExtra("list_mode", mode)
                data = android.net.Uri.parse("remk://scroll/$id/$mode")
            }
            views.setRemoteAdapter(R.id.w2_list_view, svcIntent)
            views.setEmptyView(R.id.w2_list_view, R.id.w2_empty_view)

            val tplIntent = Intent(context, RemkWidgetProvider::class.java).apply {
                action = RemkWidgetProvider.ACTION_LIST_ITEM_TOGGLE
            }
            val tplFlags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
            } else PendingIntent.FLAG_UPDATE_CURRENT
            val tplPi = PendingIntent.getBroadcast(context, 2300 + id, tplIntent, tplFlags)
            views.setPendingIntentTemplate(R.id.w2_list_view, tplPi)

            when (mode) {
                "tasks" -> {
                    views.setTextViewText(R.id.w2_foot_1, "+ Aufgabe")
                    views.setTextViewText(R.id.w2_foot_2, "🎤 Diktat")
                    views.setTextViewText(R.id.w2_foot_3, "Alle öffnen")
                    views.setOnClickPendingIntent(R.id.w2_foot_1, RemkWidgetProvider.buildQuickInputPendingIntent(context, "hub_task_text", 2401))
                    views.setOnClickPendingIntent(R.id.w2_foot_2, RemkWidgetProvider.buildQuickInputPendingIntent(context, "hub_task_voice", 2402))
                    views.setOnClickPendingIntent(R.id.w2_foot_3, RemkWidgetProvider.buildLaunchPendingIntent(context, "hub_tasks", 2403))
                }
                "meals" -> {
                    views.setTextViewText(R.id.w2_foot_1, "💧 +250ml")
                    views.setTextViewText(R.id.w2_foot_2, "Plan")
                    views.setTextViewText(R.id.w2_foot_3, "360° Track")
                    views.setOnClickPendingIntent(R.id.w2_foot_1, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_ADD_WATER_250, 2411))
                    views.setOnClickPendingIntent(R.id.w2_foot_2, RemkWidgetProvider.buildLaunchPendingIntent(context, "nutrition", 2412))
                    views.setOnClickPendingIntent(R.id.w2_foot_3, RemkWidgetProvider.buildLaunchPendingIntent(context, "nutrition", 2413))
                }
                "plan" -> {
                    views.setTextViewText(R.id.w2_foot_1, "▶ Training")
                    views.setTextViewText(R.id.w2_foot_2, "🏃 Cardio")
                    views.setTextViewText(R.id.w2_foot_3, "Kalender")
                    views.setOnClickPendingIntent(R.id.w2_foot_1, RemkWidgetProvider.buildLaunchPendingIntent(context, "workout", 2421))
                    views.setOnClickPendingIntent(R.id.w2_foot_2, RemkWidgetProvider.buildLaunchPendingIntent(context, "cardio", 2422))
                    views.setOnClickPendingIntent(R.id.w2_foot_3, RemkWidgetProvider.buildLaunchPendingIntent(context, "hub_calendar", 2423))
                }
                else -> {
                    views.setTextViewText(R.id.w2_foot_1, "+ Artikel")
                    views.setTextViewText(R.id.w2_foot_2, "🎤 Diktat")
                    views.setTextViewText(R.id.w2_foot_3, "📷 Scan")
                    views.setOnClickPendingIntent(R.id.w2_foot_1, RemkWidgetProvider.buildQuickInputPendingIntent(context, "shop_text", 2431))
                    views.setOnClickPendingIntent(R.id.w2_foot_2, RemkWidgetProvider.buildQuickInputPendingIntent(context, "shop_voice", 2432))
                    views.setOnClickPendingIntent(R.id.w2_foot_3, RemkWidgetProvider.buildLaunchPendingIntent(context, "hub_scan", 2433))
                }
            }
            appWidgetManager.updateAppWidget(id, views)
            appWidgetManager.notifyAppWidgetViewDataChanged(id, R.id.w2_list_view)
        }
    }
}

class RemkScrollListWidgetService : RemoteViewsService() {
    override fun onGetViewFactory(intent: Intent): RemoteViewsFactory {
        val appWidgetId = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
        return RemkScrollListFactory(applicationContext, appWidgetId)
    }
}

private data class ScrollRowItem(
    val id: String,
    val title: String,
    val sub: String,
    val badge: String,
    val done: Boolean,
    val slotIdx: Int = 0
)

private class RemkScrollListFactory(
    private val context: Context,
    private val appWidgetId: Int
) : RemoteViewsService.RemoteViewsFactory {

    private var mode: String = "shop"
    private val rows = mutableListOf<ScrollRowItem>()

    override fun onCreate() { loadRows() }
    override fun onDataSetChanged() { loadRows() }
    override fun onDestroy() { rows.clear() }
    override fun getCount(): Int = rows.size
    override fun getLoadingView(): RemoteViews? = null
    override fun getViewTypeCount(): Int = 1
    override fun getItemId(position: Int): Long = position.toLong()
    override fun hasStableIds(): Boolean = false

    private fun loadRows() {
        rows.clear()
        val prefs = context.getSharedPreferences(RemkWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
        mode = prefs.getString("w2_mode_$appWidgetId", "shop") ?: "shop"

        when (mode) {
            "tasks" -> {
                try {
                    val raw = prefs.getString("widget_unified_hub_json_v422", "") ?: ""
                    if (raw.isNotBlank()) {
                        val items = JSONObject(raw).optJSONObject("heute")?.optJSONArray("items")
                        if (items != null) {
                            for (i in 0 until items.length()) {
                                val t = items.optJSONObject(i) ?: continue
                                val st = t.optString("status", "open")
                                rows.add(ScrollRowItem(
                                    id = t.optString("id", ""),
                                    title = t.optString("title", "Aufgabe"),
                                    sub = t.optString("sub", ""),
                                    badge = t.optString("badge", ""),
                                    done = st == "done"
                                ))
                            }
                        }
                    }
                } catch (_: Exception) {}
            }
            "meals" -> {
                val labels = arrayOf("Frühstück", "Mittagessen", "Snack", "Abendessen")
                for (i in 0..3) {
                    val kcal = prefs.getString("widget_meal${i}_kcal", "-- kcal") ?: "-- kcal"
                    val done = prefs.getBoolean("meal_slot_done_$i", false)
                    rows.add(ScrollRowItem(id = "m$i", title = labels[i], sub = kcal, badge = if (done) "✓" else "Offen", done = done, slotIdx = i))
                }
            }
            "plan" -> {
                val entries = listOf(
                    prefs.getString("widget_cal_today_title", "Heute: Training bereit") ?: "Heute: Training bereit",
                    prefs.getString("widget_cal_next1", "Nächster Tag im Plan") ?: "",
                    prefs.getString("widget_cal_next2", "") ?: "",
                    prefs.getString("widget_cal_next3", "") ?: ""
                ).filter { it.isNotBlank() }
                entries.forEachIndexed { idx, txt ->
                    rows.add(ScrollRowItem(id = "p$idx", title = txt, sub = if (idx == 0) "Heute" else "Kommend", badge = "▶", done = false, slotIdx = idx))
                }
            }
            else -> {
                try {
                    val raw = prefs.getString("remk_shop_list_sync_v365", "[]") ?: "[]"
                    val arr = JSONArray(raw)
                    for (i in 0 until arr.length()) {
                        val o = arr.optJSONObject(i) ?: continue
                        val txt = o.optString("text", "").trim()
                        if (txt.isEmpty()) continue
                        val checked = o.optBoolean("checked", false)
                        if (checked) continue
                        rows.add(ScrollRowItem(
                            id = o.optString("id", ""),
                            title = txt,
                            sub = o.optString("dept", "Einkauf"),
                            badge = o.optString("amount", ""),
                            done = false
                        ))
                    }
                } catch (_: Exception) {}
            }
        }
    }

    override fun getViewAt(position: Int): RemoteViews {
        val rv = RemoteViews(context.packageName, R.layout.remk_w_scroll_item)
        val item = rows.getOrNull(position) ?: return rv
        rv.setTextViewText(R.id.w2_row_title, item.title)
        rv.setTextViewText(R.id.w2_row_sub, item.sub)
        rv.setTextViewText(R.id.w2_row_badge, item.badge)
        rv.setTextViewText(R.id.w2_row_check, if (item.done) "✓" else "☐")
        rv.setInt(R.id.w2_row_check, "setBackgroundResource", if (item.done) R.drawable.remk_w_check_green_sq else R.drawable.remk_w_check_dim_sq)
        rv.setInt(R.id.w2_row_root, "setBackgroundResource", if (item.done) R.drawable.remk_w_row_done_bg else R.drawable.remk_w_row_inactive_bg)

        val fillIn = Intent().apply {
            putExtra("list_mode", mode)
            putExtra("item_id", item.id)
            putExtra("item_title", item.title)
            putExtra("slot_idx", item.slotIdx)
        }
        rv.setOnClickFillInIntent(R.id.w2_row_root, fillIn)
        return rv
    }
}

// =============================================================================
// WIDGET 3: RE:MK Gym-Cockpit (4x3) — Chronometer Countdown, 1RM, Undo & Ruhetag
// =============================================================================
class RemkGymCockpitWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        val prefs = context.getSharedPreferences(RemkWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
        val role = prefs.getString("active_user_role_v422", "parent") ?: "parent"
        val isGrand = role == "grandparent"
        val allow360 = (role != "child" && !isGrand) || (prefs.getBoolean("active_teen_mode_v427", false) && prefs.getBoolean("active_teen_allow_360_v427", false))
        if (!allow360) {
            for (id in appWidgetIds) {
                val safeV = RemoteViews(context.packageName, R.layout.remk_w_quick_focus)
                val due = prefs.getInt("study_widget_due_v422", 0)
                safeV.setTextViewText(R.id.w1_mode_badge, if (isGrand) "RE:MK · TERMINE & BESUCHE" else "RE:MK KIDS · LERNEN & MISSIONEN")
                safeV.setTextViewText(R.id.w1_water_stat, if (isGrand) "Familien-Gast" else "Kids-Modus")
                safeV.setViewVisibility(R.id.w1_btn_config, View.GONE)
                safeV.setViewVisibility(R.id.w1_capture_row, View.GONE)
                safeV.setViewVisibility(R.id.w1_focus_row, View.VISIBLE)
                safeV.setTextViewText(R.id.w1_focus_title, if (isGrand) "Termine & Enkel-Fotos" else (if (due > 0) "$due Lernkarten bereit" else "Meine Missionen"))
                safeV.setTextViewText(R.id.w1_focus_sub, if (isGrand) "Tippen zum Öffnen" else "5-Min.-Runde · Ohne KI")
                safeV.setTextViewText(R.id.w1_focus_cta, if (isGrand) "Öffnen" else "Starten")
                safeV.setOnClickPendingIntent(R.id.w1_focus_cta, RemkWidgetProvider.buildLaunchPendingIntent(context, if (isGrand) "hub_cal" else "study", 3801 + id))
                safeV.setOnClickPendingIntent(R.id.w1_focus_row, RemkWidgetProvider.buildLaunchPendingIntent(context, if (isGrand) "hub_cal" else "hub_tasks", 3851 + id))
                appWidgetManager.updateAppWidget(id, safeV)
            }
            return
        }
        val exTitle = prefs.getString("widget_next_ex", "🏋️ Bankdrücken") ?: "🏋️ Bankdrücken"
        val weightVal = (prefs.getString("watch_target_weight", "80") ?: "80").replace(",", ".").toDoubleOrNull() ?: 80.0
        val repsVal = (prefs.getString("watch_target_reps", "10") ?: "10").toIntOrNull() ?: 10
        val oneRm = (weightVal * (1.0 + repsVal / 30.0)).roundToInt()
        val activeSet = prefs.getInt("gym_active_set_v422", 1).coerceIn(1, 3)
        val coachMuted = prefs.getBoolean("coach_muted_v251", false)
        val restDay = prefs.getBoolean("gym_restday_mode_v422", false)
        val restEnd = prefs.getLong("gym_rest_end_elapsed_v422", 0L)
        val restRunning = restEnd > SystemClock.elapsedRealtime()
        val wFmt = if (weightVal % 1.0 == 0.0) "${weightVal.toInt()} kg" else "${weightVal.toString().replace(".", ",")} kg"

        for (id in appWidgetIds) {
            val views = RemoteViews(context.packageName, R.layout.remk_w_gym_cockpit)
            views.setTextViewText(R.id.w3_ex_title, exTitle)
            views.setTextViewText(R.id.w3_ex_sub, "Satz $activeSet / 3 · 1RM ~$oneRm kg")
            views.setTextViewText(R.id.w3_w_val, wFmt)
            views.setTextViewText(R.id.w3_r_val, "$repsVal Wdh")
            views.setTextViewText(R.id.w3_btn_coach, if (coachMuted) "🔇 Aus" else "🗣️ Coach AN")

            if (restRunning) {
                views.setViewVisibility(R.id.w3_timer_label, View.GONE)
                views.setViewVisibility(R.id.w3_chronometer, View.VISIBLE)
                views.setViewVisibility(R.id.w3_btn_skip, View.VISIBLE)
                views.setChronometer(R.id.w3_chronometer, restEnd, "PAUSE %s", true)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    views.setChronometerCountDown(R.id.w3_chronometer, true)
                }
            } else {
                views.setViewVisibility(R.id.w3_timer_label, View.VISIBLE)
                views.setViewVisibility(R.id.w3_chronometer, View.GONE)
                views.setViewVisibility(R.id.w3_btn_skip, View.GONE)
            }

            if (restDay) {
                val acwr = prefs.getString("widget_acwr_text_v365", "ACWR 1.0") ?: "ACWR 1.0"
                val steps = prefs.getString("widget_steps", "0") ?: "0"
                val pulse = prefs.getString("widget_pulse", "-- BPM") ?: "-- BPM"
                views.setViewVisibility(R.id.w3_workout_panel, View.GONE)
                views.setViewVisibility(R.id.w3_restday_panel, View.VISIBLE)
                views.setTextViewText(R.id.w3_rest_vitals, "🌿 Ruhetag · $acwr · 🚶 $steps · ❤️ $pulse")
            } else {
                views.setViewVisibility(R.id.w3_workout_panel, View.VISIBLE)
                views.setViewVisibility(R.id.w3_restday_panel, View.GONE)
            }

            views.setOnClickPendingIntent(R.id.w3_btn_prev, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_WORKOUT_SWITCH_EX, 3101, extraVal = "-1"))
            views.setOnClickPendingIntent(R.id.w3_btn_next, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_WORKOUT_SWITCH_EX, 3102, extraVal = "1"))
            views.setOnClickPendingIntent(R.id.w3_timer_label, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_START_TIMER_90, 3103))
            views.setOnClickPendingIntent(R.id.w3_btn_plus30, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_WATCH_ADD_REST_30, 3104))
            views.setOnClickPendingIntent(R.id.w3_btn_skip, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_GYM_REST_SKIP, 3105))
            views.setOnClickPendingIntent(R.id.w3_btn_coach, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_TOGGLE_COACH_MUTE, 3106))
            views.setOnClickPendingIntent(R.id.w3_btn_restday_toggle, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_GYM_TOGGLE_RESTDAY, 3107))

            views.setOnClickPendingIntent(R.id.w3_w_minus, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_WORKOUT_STEP_WEIGHT, 3110, extraVal = "-2.5"))
            views.setOnClickPendingIntent(R.id.w3_w_plus, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_WORKOUT_STEP_WEIGHT, 3111, extraVal = "2.5"))
            views.setOnClickPendingIntent(R.id.w3_w_val, RemkWidgetProvider.buildQuickInputPendingIntent(context, "weight", 3112))
            views.setOnClickPendingIntent(R.id.w3_r_minus, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_WORKOUT_STEP_REPS, 3113, extraVal = "-1"))
            views.setOnClickPendingIntent(R.id.w3_r_plus, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_WORKOUT_STEP_REPS, 3114, extraVal = "1"))
            views.setOnClickPendingIntent(R.id.w3_r_val, RemkWidgetProvider.buildQuickInputPendingIntent(context, "reps", 3115))
            views.setOnClickPendingIntent(R.id.w3_btn_complete, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_WORKOUT_COMPLETE_SET, 3116))
            views.setOnClickPendingIntent(R.id.w3_btn_undo, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_GYM_UNDO, 3117))
            views.setOnClickPendingIntent(R.id.w3_btn_gps, RemkWidgetProvider.buildLaunchPendingIntent(context, "cardio", 3118))
            views.setOnClickPendingIntent(R.id.w3_btn_mobility, RemkWidgetProvider.buildLaunchPendingIntent(context, "mobility", 3119))

            appWidgetManager.updateAppWidget(id, views)
        }
    }
}

// =============================================================================
// WIDGET 4: RE:MK 360° Smart-Cockpit (4x4 / 4x5) — Gefixter XP-Balken + JETZT DRAN
// =============================================================================
class RemkSmartCockpitWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        RemkWidgetProvider.ensureDailyWaterReset(context)
        val prefs = context.getSharedPreferences(RemkWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
        val role = prefs.getString("active_user_role_v422", "parent") ?: "parent"
        val isGrand = role == "grandparent"
        val allow360 = (role != "child" && !isGrand) || (prefs.getBoolean("active_teen_mode_v427", false) && prefs.getBoolean("active_teen_allow_360_v427", false))
        if (!allow360) {
            for (id in appWidgetIds) {
                val safeV = RemoteViews(context.packageName, R.layout.remk_w_quick_focus)
                val due = prefs.getInt("study_widget_due_v422", 0)
                val streak = prefs.getInt("active_streak_days_v427", 1)
                safeV.setTextViewText(R.id.w1_mode_badge, if (isGrand) "RE:MK · TERMINE & BESUCHE" else "RE:MK KIDS · MEIN START")
                safeV.setTextViewText(R.id.w1_water_stat, if (isGrand) "Familien-Gast" else "$streak Tage Serie")
                safeV.setViewVisibility(R.id.w1_btn_config, View.GONE)
                safeV.setViewVisibility(R.id.w1_capture_row, View.GONE)
                safeV.setViewVisibility(R.id.w1_focus_row, View.VISIBLE)
                safeV.setTextViewText(R.id.w1_focus_title, if (isGrand) "Einladungen & Enkel-Fotos" else "Meine Missionen & Study")
                safeV.setTextViewText(R.id.w1_focus_sub, if (isGrand) "Tippen zum Öffnen" else (if (due > 0) "$due Lernkarten · 5-Min.-Runde" else "Heute lernen & Missionen"))
                safeV.setTextViewText(R.id.w1_focus_cta, "Öffnen")
                safeV.setOnClickPendingIntent(R.id.w1_focus_cta, RemkWidgetProvider.buildLaunchPendingIntent(context, if (isGrand) "hub_cal" else "study", 4801 + id))
                safeV.setOnClickPendingIntent(R.id.w1_focus_row, RemkWidgetProvider.buildLaunchPendingIntent(context, if (isGrand) "hub_cal" else "hub_tasks", 4851 + id))
                appWidgetManager.updateAppWidget(id, safeV)
            }
            return
        }
        val lv = prefs.getInt("widget_level_num_v365", 1)
        val rank = prefs.getString("widget_rank_title_v365", "RE:MK 360°") ?: "RE:MK 360°"
        // Bugfix 2: Einheitlicher XP-Key + Default 0 statt 25!
        val xpPct = prefs.getInt("widget_xp_pct_v368", 0).coerceIn(0, 100)
        val xpText = prefs.getString("widget_xp_text_v368", null)
            ?: prefs.getString("widget_xp_text_v365", "0 / 475 XP")
            ?: "0 / 475 XP"

        val strV = prefs.getInt("widget_str_v368", 50)
        val endV = prefs.getInt("widget_end_v368", 50)
        val vitV = prefs.getInt("widget_vit_v368", 50)
        val recV = prefs.getInt("widget_rec_v368", 75)
        val athV = prefs.getInt("widget_ath_v379", 55)
        val mobV = prefs.getInt("widget_mob_v379", 55)
        val isFemale = (prefs.getString("widget_gender_v368", "m") ?: "m") == "w"
        val angleIdx = prefs.getInt("cockpit_body_angle_v368", 0)
        val kcal = RemkWidgetProvider.safeKcalText(prefs)
        val waterL = RemkWidgetProvider.formatWaterLiters(prefs.getInt("widget_water_ml", 0))

        // Adaptive "JETZT DRAN" 2 Prioritaeten (HUB Aufgabe + Mission/Study)
        var now1 = prefs.getString("widget_m1_v368", "☐ Tages-Mission bereit") ?: "☐ Tages-Mission bereit"
        var now2 = prefs.getString("widget_m2_v368", "☐ RE:MK Study / Aktivität") ?: "☐ RE:MK Study / Aktivität"
        try {
            val rawHub = prefs.getString("widget_unified_hub_json_v422", "") ?: ""
            if (rawHub.isNotBlank()) {
                val items = JSONObject(rawHub).optJSONObject("heute")?.optJSONArray("items")
                if (items != null && items.length() > 0) {
                    val t0 = items.optJSONObject(0)
                    if (t0 != null && t0.optString("status", "open") != "done") {
                        now1 = "☐ ${t0.optString("title", "")}"
                    }
                }
            }
            val due = prefs.getInt("study_widget_due_v422", 0)
            if (due > 0) now2 = "📚 $due Study-Karten fällig"
        } catch (_: Exception) {}

        for (id in appWidgetIds) {
            val views = RemoteViews(context.packageName, R.layout.remk_w_smart_cockpit)
            views.setTextViewText(R.id.w4_rank_title, "⚡ LV. $lv · $rank")
            views.setTextViewText(R.id.w4_xp_text, xpText)
            views.setProgressBar(R.id.w4_xp_bar, 100, xpPct, false)
            views.setImageViewResource(R.id.w4_body_img, if (isFemale) R.drawable.remk_w_cockpit_body_w else R.drawable.remk_w_cockpit_body_m)
            views.setTextViewText(R.id.w4_rotate_hint, if (angleIdx == 0) "↻ Vorne" else "↻ Hinten")
            views.setTextViewText(R.id.w4_axes_line1, "STR $strV · END $endV · VIT $vitV")
            views.setTextViewText(R.id.w4_axes_line2, "REC $recV · ATH $athV · MOB $mobV")
            views.setTextViewText(R.id.w4_kcal_line, "🔥 $kcal · 💧 $waterL")
            views.setTextViewText(R.id.w4_now_1, now1)
            views.setTextViewText(R.id.w4_now_2, now2)

            views.setOnClickPendingIntent(R.id.w4_body_box, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_COCKPIT_ROTATE_BODY, 4101))
            views.setOnClickPendingIntent(R.id.w4_now_1, RemkWidgetProvider.buildLaunchPendingIntent(context, "hub_tasks", 4102))
            views.setOnClickPendingIntent(R.id.w4_now_2, RemkWidgetProvider.buildLaunchPendingIntent(context, "study", 4103))
            views.setOnClickPendingIntent(R.id.w4_btn_water, RemkWidgetProvider.buildBroadcastPendingIntent(context, RemkWidgetProvider.ACTION_ADD_WATER_250, 4104))
            views.setOnClickPendingIntent(R.id.w4_btn_note, RemkWidgetProvider.buildQuickInputPendingIntent(context, "hub_task_voice", 4105))
            views.setOnClickPendingIntent(R.id.w4_btn_activity, RemkWidgetProvider.buildLaunchPendingIntent(context, "cockpit", 4106))
            appWidgetManager.updateAppWidget(id, views)
        }
    }
}

// =============================================================================
// KONFIGURATIONS-OVERLAY PRO WIDGET-INSTANZ (⚙ Button auf Widget 1 & Widget 2)
// =============================================================================
class RemkWidgetConfigActivity : Activity() {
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
    override fun onCreate(savedInstanceState: Bundle?) {
        requestWindowFeature(Window.FEATURE_NO_TITLE)
        super.onCreate(savedInstanceState)
        window.setBackgroundDrawable(ColorDrawable(Color.parseColor("#B3020617")))
        window.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)

        val kind = intent?.getStringExtra("widget_kind") ?: "w1"
        val widgetId = intent?.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID) ?: AppWidgetManager.INVALID_APPWIDGET_ID
        val prefs = getSharedPreferences(RemkWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
        val role = prefs.getString("active_user_role_v422", "parent") ?: "parent"
        val teenMode = prefs.getBoolean("active_teen_mode_v427", false)
        val isGrand = role == "grandparent"
        val allowShop = (role != "child" && !isGrand) || (teenMode && prefs.getBoolean("active_teen_allow_shop_v427", true))
        val allow360 = (role != "child" && !isGrand) || (teenMode && prefs.getBoolean("active_teen_allow_360_v427", false))
        val isKids = role == "child" && !teenMode

        val density = resources.displayMetrics.density
        fun dp(v: Int) = (v * density).toInt()

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(20), dp(20), dp(20), dp(20))
            setOnClickListener { closePopupCleanly() }
        }
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#0F172A"))
                cornerRadius = dp(18).toFloat()
                setStroke(dp(1), Color.parseColor("#1E3A5F"))
            }
            setPadding(dp(16), dp(16), dp(16), dp(16))
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            setOnClickListener {}
        }
        card.addView(TextView(this).apply {
            text = if (kind == "w1") "⚙ Quick-Capture & Fokus wählen" else "⚙ Listen-Quelle wählen"
            textSize = 16f
            setTextColor(Color.WHITE)
            setTypeface(null, android.graphics.Typeface.BOLD)
            setPadding(0, 0, 0, dp(10))
        })

        val options: List<Pair<String, String>> = if (kind == "w1") {
            val all = mutableListOf<Pair<String, String>>()
            if (!isKids && !isGrand) all.add("quick_capture" to "⚡ Quick-Capture (+ Aufgabe, 🎤, 📷, 💧)")
            all.add("focus_hub" to (if (isKids) "✓ Meine Missionen" else "✓ Tages-Fokus: HUB Heute"))
            if (!isGrand) all.add("focus_study" to (if (isKids) "📚 Heute lernen (5-Min.-Runde)" else "📚 Tages-Fokus: RE:MK Study"))
            if (allow360) {
                all.add("focus_macros" to "🍎 Tages-Fokus: Makros & Wasser")
                all.add("focus_vital" to "❤️ Tages-Fokus: Ausdauer & Vital")
            }
            all
        } else {
            val all = mutableListOf<Pair<String, String>>()
            if (allowShop) all.add("shop" to "🛒 Einkaufsliste")
            all.add("tasks" to (if (isKids) "✓ Meine Missionen" else "✓ Aufgaben (HUB)"))
            if (allow360) {
                all.add("meals" to "🍎 Mahlzeiten & Makros")
                all.add("plan" to "📅 Trainingsplan")
            }
            all
        }

        val prefKey = if (kind == "w1") "w1_mode_$widgetId" else "w2_mode_$widgetId"
        options.forEach { (key, label) ->
            card.addView(Button(this).apply {
                text = label
                textSize = 13f
                isAllCaps = false
                setTextColor(Color.WHITE)
                background = GradientDrawable().apply {
                    setColor(Color.parseColor("#162030"))
                    cornerRadius = dp(12).toFloat()
                    setStroke(dp(1), Color.parseColor("#334155"))
                }
                layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(46)).apply {
                    bottomMargin = dp(8)
                }
                setOnClickListener {
                    prefs.edit().putString(prefKey, key).apply()
                    RemkWidgetProvider.broadcastUpdateAllWidgets(this@RemkWidgetConfigActivity)
                    closePopupCleanly()
                }
            })
        }

        root.addView(card)
        setContentView(root)
    }
}
