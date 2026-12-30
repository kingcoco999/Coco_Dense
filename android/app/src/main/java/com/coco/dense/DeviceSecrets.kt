package com.coco.dense

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import java.security.KeyStore

/** Small local-only store for WebDAV credentials and optionally remembered data key. */
class DeviceSecrets(context: Context) {
    private val prefs = context.getSharedPreferences("device-secrets", Context.MODE_PRIVATE)
    private val alias = "coco-dense-device"
    private fun key(): SecretKey {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey(alias, null) as? SecretKey)?.let { return it }
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        generator.init(KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build())
        return generator.generateKey()
    }
    fun contains(name: String) = prefs.contains(name)
    fun put(name: String, value: String?) = putAll(mapOf(name to value))

    // A failed credential update must not pair a new host with an old password.
    fun putAll(values: Map<String, String?>) {
        val editor = prefs.edit()
        val deviceKey by lazy { key() }
        for ((name, value) in values) {
            if (value == null) {
                editor.remove(name)
            } else {
                val cipher = Cipher.getInstance("AES/GCM/NoPadding")
                cipher.init(Cipher.ENCRYPT_MODE, deviceKey)
                val data = cipher.iv + cipher.doFinal(value.toByteArray(Charsets.UTF_8))
                editor.putString(name, Base64.encodeToString(data, Base64.NO_WRAP))
            }
        }
        editor.apply()
    }
    fun get(name: String): String? {
        val stored = prefs.getString(name, null) ?: return null
        return try {
            val data = Base64.decode(stored, Base64.DEFAULT)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, data.copyOfRange(0, 12)))
            String(cipher.doFinal(data.copyOfRange(12, data.size)), Charsets.UTF_8)
        } catch (_: Exception) { null }
    }
}
