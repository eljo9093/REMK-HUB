# ============================================================================
# RE:MK Modularsystem v41.6 Voll-APK – R8 Keep Rules (eu.remk.hub)
# ============================================================================

-keepattributes JavascriptInterface, *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class eu.remk.hub.MainActivity$OtlAndroidBridge { *; }
-keep class eu.remk.hub.RemkNativeBridge { *; }

# Keep all Manifest Entry Points (Activities, Services, Receivers, 7 Widgets)
-keep public class eu.remk.hub.MainActivity { *; }
-keep public class eu.remk.hub.RemkQuickInputActivity { *; }
-keep public class eu.remk.hub.RemkLockscreenActivity { *; }
-keep public class eu.remk.hub.RemkLockscreenService { *; }
-keep public class eu.remk.hub.RemkLockscreenReceiver { *; }
-keep public class eu.remk.hub.RemkBootReceiver { *; }
-keep public class eu.remk.hub.RemkWidgetProvider { *; }
-keep public class eu.remk.hub.RemkWorkoutWidgetProvider { *; }
-keep public class eu.remk.hub.RemkEnduranceWidgetProvider { *; }
-keep public class eu.remk.hub.RemkHealthWidgetProvider { *; }
-keep public class eu.remk.hub.RemkCockpitWidgetProvider { *; }
-keep public class eu.remk.hub.RemkCalendarWidgetProvider { *; }
-keep public class eu.remk.hub.StudyAudioService { *; }
-keep public class eu.remk.hub.StudyReminderReceiver { *; }
-keep public class eu.remk.hub.StudyWidgetProvider { *; }

# Keep AndroidX WebKit, Core FileProvider, Health Connect, PDFBox & JSON
-keep class androidx.webkit.** { *; }
-keep class androidx.core.content.FileProvider { *; }
-keep class org.json.** { *; }
-keep class androidx.health.connect.** { *; }
-keep class androidx.health.platform.** { *; }
-keep class com.tom_roush.pdfbox.** { *; }
-dontwarn androidx.health.connect.**
-dontwarn com.tom_roush.pdfbox.**
-dontwarn org.bouncycastle.**

# Firebase Cloud Messaging (v41.8 Echtzeit-Push)
-keep public class eu.remk.hub.RemkFirebaseMessagingService { *; }
-keep class com.google.firebase.messaging.** { *; }
-dontwarn com.google.firebase.**
