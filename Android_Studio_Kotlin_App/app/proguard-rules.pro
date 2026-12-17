# ============================================================================
# RE:MK Modularsystem v44.1 Voll-APK – R8 Keep Rules (eu.remk.hub)
# ============================================================================

-keepattributes JavascriptInterface, *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class eu.remk.hub.MainActivity$OtlAndroidBridge { *; }
-keep class eu.remk.hub.RemkNativeBridge { *; }

# Keep all Manifest Entry Points (Activities, Services, Receivers, 4 Modular Widgets)
-keep public class eu.remk.hub.MainActivity { *; }
-keep public class eu.remk.hub.RemkQuickInputActivity { *; }
-keep public class eu.remk.hub.RemkWidgetConfigActivity { *; }
-keep public class eu.remk.hub.RemkLockscreenActivity { *; }
-keep public class eu.remk.hub.RemkLockscreenService { *; }
-keep public class eu.remk.hub.RemkLockscreenReceiver { *; }
-keep public class eu.remk.hub.RemkBootReceiver { *; }
-keep public class eu.remk.hub.RemkWidgetProvider { *; }
-keep public class eu.remk.hub.RemkScrollListWidgetProvider { *; }
-keep public class eu.remk.hub.RemkScrollListWidgetService { *; }
-keep public class eu.remk.hub.RemkGymCockpitWidgetProvider { *; }
-keep public class eu.remk.hub.RemkSmartCockpitWidgetProvider { *; }
-keep public class eu.remk.hub.StudyAudioService { *; }
-keep public class eu.remk.hub.StudyReminderReceiver { *; }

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

# RevenueCat Android SDK & Google Play Billing (v44.1)
-keep class com.revenuecat.purchases.** { *; }
-keep class com.android.billingclient.** { *; }
-dontwarn com.revenuecat.purchases.**
-dontwarn com.android.billingclient.**
