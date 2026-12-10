-keepattributes *Annotation*
-keepclassmembers class eu.remk.hub.MainActivity$OtlAndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# PDFBox-Android (v6.3 Native PDF Textmarker)
-dontwarn com.gemalto.jp2.**
-dontwarn org.bouncycastle.**
-dontwarn org.spongycastle.**
-dontwarn java.awt.**
-dontwarn javax.imageio.**
-dontwarn com.tom_roush.**
-keep class com.tom_roush.pdfbox.** { *; }
-keep class com.tom_roush.fontbox.** { *; }

-keepclassmembers class eu.remk.hub.MainActivity$RemkAndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}
