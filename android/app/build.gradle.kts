import java.util.Properties

plugins {
    id("com.android.application")
}

val versionFile = rootProject.file("../VERSION")
val appVersionName = providers.gradleProperty("versionName")
    .orElse(versionFile.readText().trim())
    .get()
val appVersionCode = providers.gradleProperty("versionCode")
    .orElse("20")
    .get()
    .toInt()

val keystorePropertiesFile = rootProject.file("../.secrets/android/keystore.properties")
val keystoreProperties = Properties().apply {
    if (keystorePropertiesFile.isFile) {
        keystorePropertiesFile.inputStream().use { load(it) }
    }
}
val releaseSigningReady = keystorePropertiesFile.isFile &&
    listOf("storeFile", "storePassword", "keyAlias", "keyPassword")
        .all { !keystoreProperties.getProperty(it).isNullOrBlank() }

android {
    namespace = "com.zhou.virtualchemistrylab"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.zhou.virtualchemistrylab"
        minSdk = 23
        targetSdk = 35
        versionCode = appVersionCode
        versionName = appVersionName
    }

    signingConfigs {
        if (releaseSigningReady) {
            create("release") {
                storeFile = rootProject.file(keystoreProperties.getProperty("storeFile"))
                storePassword = keystoreProperties.getProperty("storePassword")
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            isShrinkResources = false
            if (releaseSigningReady) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    sourceSets {
        getByName("main") {
            // 由 syncWebAssets 从仓库根目录的 web/ 复制，避免 Android 工程里再存一份网页。
            assets.srcDir(layout.buildDirectory.dir("generated/vclAssets"))
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        abortOnError = false
    }
}

val syncWebAssets by tasks.registering(Copy::class) {
    from(rootProject.file("../web"))
    into(layout.buildDirectory.dir("generated/vclAssets/www"))
}

tasks.named("preBuild").configure {
    dependsOn(syncWebAssets)
}
