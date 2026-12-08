# Keep JavaScript Bridge methods exposed to the offline 2D CAD engine
-keepattributes *Annotation*
-keepclassmembers class com.engmohammad.electricalsimulator.bridge.AndroidNativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.engmohammad.electricalsimulator.bridge.AndroidNativeBridge { *; }

# Keep Room entities & Gson DTOs for reliable offline persistence across app updates
-keep class com.engmohammad.electricalsimulator.data.local.** { *; }
-keep class com.engmohammad.electricalsimulator.data.repository.** { *; }

# Keep Gson generic signatures
-keepattributes Signature
-keep class com.google.gson.** { *; }

# Keep Google Play Billing v7 & ELAPPRO Billing Manager for signed Release AAB
-keep class com.engmohammad.electricalsimulator.billing.** { *; }
-keep class com.android.billingclient.api.** { *; }
-dontwarn com.android.billingclient.api.**
