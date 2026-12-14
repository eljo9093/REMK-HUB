plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "eu.remk.hub"
    compileSdk = 36

    defaultConfig {
        applicationId = "eu.remk.hub"
        minSdk = 26
        targetSdk = 36
        versionCode = 443
        versionName = "44.1.0-vollapk"

        val rcApiKey = (System.getenv("REVENUECAT_ANDROID_API_KEY") ?: "")
            .trim()
            .replace("\\", "")
            .replace("\"", "")
        buildConfigField("String", "REVENUECAT_ANDROID_API_KEY", "\"$rcApiKey\"")
    }

    buildFeatures {
        buildConfig = true
    }

    signingConfigs {
        create("release") {
            val ksPath = System.getenv("HUB_KEYSTORE_PATH") ?: "remk_hub_upload.jks"
            val ksFile = file(ksPath)
            if (ksFile.exists()) {
                storeFile = ksFile
                storePassword = System.getenv("HUB_KEYSTORE_PASS")?.takeIf { it.isNotBlank() } ?: "RemkHub2026!"
                keyAlias = System.getenv("HUB_KEY_ALIAS")?.takeIf { it.isNotBlank() } ?: "remk_hub_key"
                keyPassword = System.getenv("HUB_KEY_PASS")?.takeIf { it.isNotBlank() } ?: "RemkHub2026!"
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            val relCfg = signingConfigs.getByName("release")
            if (relCfg.storeFile != null && relCfg.storeFile!!.exists()) {
                signingConfig = relCfg
            }
        }
        debug {
            isMinifyEnabled = false
        }
    }

    packaging {
        resources {
            excludes += listOf(
                "META-INF/DEPENDENCIES",
                "META-INF/LICENSE",
                "META-INF/LICENSE.txt",
                "META-INF/NOTICE",
                "META-INF/NOTICE.txt",
                "META-INF/*.SF",
                "META-INF/*.DSA",
                "META-INF/*.RSA"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("com.tom-roush:pdfbox-android:2.0.27.0")
    implementation("androidx.health.connect:connect-client:1.1.0-alpha07")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
    implementation(platform("com.google.firebase:firebase-bom:33.7.0"))
    implementation("com.google.firebase:firebase-messaging-ktx")
    implementation("com.revenuecat.purchases:purchases:8.14.0")
}

if (file("google-services.json").exists()) {
    apply(plugin = "com.google.gms.google-services")
}
