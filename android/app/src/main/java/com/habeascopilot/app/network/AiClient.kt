package com.habeascopilot.app.network

import com.habeascopilot.app.data.EndpointConfig
import com.habeascopilot.app.data.ProviderConfig
import com.habeascopilot.app.data.Providers
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.FormBody
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener
import java.io.IOException
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

class AiException(message: String) : Exception(message)

data class ChatTurn(
    val role: String,
    val text: String,
    val imageMime: String? = null,
    val imageBase64: String? = null
)

object AiClient {
    private val JSON_MEDIA = "application/json; charset=utf-8".toMediaType()

    private val client = OkHttpClient.Builder()
        .connectTimeout(25, TimeUnit.SECONDS)
        .readTimeout(180, TimeUnit.SECONDS)
        .writeTimeout(90, TimeUnit.SECONDS)
        .build()

    suspend fun fetchAllModels(config: ProviderConfig): List<String> = withContext(Dispatchers.IO) {
        try {
            if (config.baseUrl.isBlank()) throw AiException("Base URL is required.")
            if (config.apiKey.isBlank()) throw AiException("Add an API key first.")
            val url = resolveUrl(config.baseUrl, config.modelsPath.ifBlank { "/models" })
            val builder = Request.Builder().url(url).applyAuth(config)
            val method = config.modelsMethod.uppercase().ifBlank { "GET" }
            if (method == "POST") {
                builder.post("{}".toRequestBody(JSON_MEDIA))
            } else {
                builder.get()
            }
            val (code, body) = execute(builder.build())
            if (code !in 200..299) {
                throw AiException("Could not fetch models (HTTP $code): ${errorDetail(body)}")
            }
            val models = parseAllModels(body)
            if (models.isEmpty()) {
                throw AiException("The provider returned an empty model list. Check the models path and key.")
            }
            models
        } catch (e: AiException) {
            throw e
        } catch (e: Exception) {
            throw AiException(e.message ?: "Could not fetch models.")
        }
    }

    suspend fun complete(
        config: ProviderConfig,
        model: String,
        system: String,
        turns: List<ChatTurn>,
        json: Boolean = false,
        temperature: Double = 0.3,
        maxTokens: Int = 4096
    ): String = withContext(Dispatchers.IO) {
        try {
            if (config.baseUrl.isBlank()) throw AiException("Base URL is required in AI Providers settings.")
            if (config.apiKey.isBlank()) {
                throw AiException("No API key for ${config.name}. Add your key in AI Providers settings.")
            }
            if (model.isBlank()) {
                throw AiException("No model selected for ${config.name}. Pick a model in AI Providers settings.")
            }
            when (config.adapter.lowercase()) {
                Providers.ADAPTER_GEMINI -> callGemini(config, model, system, turns, json, temperature, maxTokens)
                Providers.ADAPTER_ANTHROPIC -> callAnthropic(config, model, system, turns, json, temperature, maxTokens)
                else -> callOpenAiCompatible(config, model, system, turns, json, temperature, maxTokens)
            }
        } catch (e: AiException) {
            throw e
        } catch (e: Exception) {
            throw AiException(e.message ?: "AI request failed.")
        }
    }

    suspend fun testEndpoint(config: ProviderConfig, endpoint: EndpointConfig): String =
        withContext(Dispatchers.IO) {
            try {
                if (config.baseUrl.isBlank()) throw AiException("Base URL is required.")
                if (config.apiKey.isBlank()) throw AiException("Add an API key first.")
                if (endpoint.path.isBlank()) throw AiException("Endpoint path is required.")
                val model = endpoint.model.ifBlank { config.primaryModel }
                val method = endpoint.method.uppercase().ifBlank { "POST" }
                val format = endpoint.format.lowercase()
                var url = resolveUrl(config.baseUrl, endpoint.path)
                url = url.replace("{model}", urlEncode(model))
                if (method == "GET" && format == "query") {
                    url = appendQuery(url, mapOf("model" to model, "input" to "test"))
                }

                val builder = Request.Builder().url(url).applyAuth(config)
                if (config.adapter == Providers.ADAPTER_ANTHROPIC) applyAnthropicVersion(builder, config)

                val body: RequestBody? = if (method == "GET" || method == "DELETE") null else {
                    when {
                        endpoint.bodyTemplate.isNotBlank() && format != "multipart" && format != "form" ->
                            fillTemplate(endpoint.bodyTemplate, model).toRequestBody(JSON_MEDIA)
                        format == "multipart" -> MultipartBody.Builder()
                            .setType(MultipartBody.FORM)
                            .addFormDataPart("model", model)
                            .addFormDataPart("input", "test")
                            .build()
                        format == "form" -> FormBody.Builder()
                            .add("model", model)
                            .add("input", "test")
                            .build()
                        format == "none" -> ByteArray(0).toRequestBody(null)
                        endpoint.task == "embeddings" -> JSONObject()
                            .put("model", model)
                            .put("input", "test")
                            .toString()
                            .toRequestBody(JSON_MEDIA)
                        endpoint.task == "images" -> JSONObject()
                            .put("model", model)
                            .put("prompt", "A simple test image")
                            .put("n", 1)
                            .toString()
                            .toRequestBody(JSON_MEDIA)
                        format == "raw_json" -> fillTemplate(
                            endpoint.bodyTemplate.ifBlank { """{"model":"{{model}}","input":"test"}""" },
                            model
                        ).toRequestBody(JSON_MEDIA)
                        else -> JSONObject()
                            .put("model", model)
                            .put("input", "test")
                            .toString()
                            .toRequestBody(JSON_MEDIA)
                    }
                }
                val request = builder.sendWith(method, body)
                val (code, responseBody) = execute(request)
                if (code !in 200..299) {
                    throw AiException("Endpoint test failed (HTTP $code): ${errorDetail(responseBody)}")
                }
                "HTTP $code: ${summarize(responseBody)}"
            } catch (e: AiException) {
                throw e
            } catch (e: Exception) {
                throw AiException(e.message ?: "Endpoint test failed.")
            }
        }

    private fun callOpenAiCompatible(
        config: ProviderConfig,
        model: String,
        system: String,
        turns: List<ChatTurn>,
        json: Boolean,
        temperature: Double,
        maxTokens: Int
    ): String {
        val path = config.chatPath.ifBlank { "/chat/completions" }
        val url = withModel(resolveUrl(config.baseUrl, path), model)
        val messages = JSONArray()
        messages.put(JSONObject().put("role", "system").put("content", system))
        turns.forEach { turn ->
            val role = if (turn.role == "assistant" || turn.role == "model") "assistant" else "user"
            val content: Any = if (turn.imageMime != null && turn.imageBase64 != null) {
                JSONArray()
                    .put(JSONObject().put("type", "text").put("text", turn.text))
                    .put(
                        JSONObject().put("type", "image_url").put(
                            "image_url",
                            JSONObject().put("url", "data:${turn.imageMime};base64,${turn.imageBase64}")
                        )
                    )
            } else {
                turn.text
            }
            messages.put(JSONObject().put("role", role).put("content", content))
        }
        val payload = JSONObject()
            .put("model", model)
            .put("messages", messages)
            .put("temperature", temperature)
            .put("max_tokens", maxTokens)
        if (json) payload.put("response_format", JSONObject().put("type", "json_object"))

        val method = config.chatMethod.uppercase().ifBlank { "POST" }
        fun sendOnce(body: JSONObject): Pair<Int, String> {
            val request = Request.Builder()
                .url(url)
                .applyAuth(config)
                .sendWith(method, body.toString().toRequestBody(JSON_MEDIA))
            return execute(request)
        }
        var (code, responseBody) = sendOnce(payload)
        // Some OpenAI-style servers reject response_format, max_tokens or temperature.
        // Adjust the payload on HTTP 400 and retry a few times.
        var attempts = 0
        while (code == 400 && attempts < 4) {
            val lower = responseBody.lowercase()
            var changed = false
            if (json && payload.has("response_format") && (lower.contains("response_format") || lower.contains("json_object"))) {
                payload.remove("response_format")
                changed = true
            } else if (payload.has("max_tokens") && (lower.contains("max_tokens") || lower.contains("max_completion_tokens"))) {
                payload.remove("max_tokens")
                payload.put("max_completion_tokens", maxTokens)
                changed = true
            } else if (payload.has("temperature") && lower.contains("temperature")) {
                payload.remove("temperature")
                changed = true
            }
            if (!changed) break
            val retry = sendOnce(payload)
            code = retry.first
            responseBody = retry.second
            attempts += 1
        }
        if (code !in 200..299) throw AiException(httpError(config.name, code, responseBody, model))

        val root = JSONObject(responseBody)
        val content = root.optJSONArray("choices")
            ?.optJSONObject(0)
            ?.optJSONObject("message")
            ?.opt("content")
        val text = when (content) {
            is String -> content
            is JSONArray -> {
                val sb = StringBuilder()
                for (i in 0 until content.length()) {
                    val part = content.opt(i)
                    when (part) {
                        is String -> sb.append(part)
                        is JSONObject -> sb.append(part.optString("text"))
                    }
                }
                sb.toString()
            }
            else -> root.optString("output_text")
        }
        if (text.isBlank()) throw AiException("${config.name} returned an empty reply.")
        return text
    }

    private fun callAnthropic(
        config: ProviderConfig,
        model: String,
        system: String,
        turns: List<ChatTurn>,
        json: Boolean,
        temperature: Double,
        maxTokens: Int
    ): String {
        val path = config.chatPath.ifBlank { "/messages" }
        val url = withModel(resolveUrl(config.baseUrl, path), model)
        val messages = JSONArray()
        turns.forEach { turn ->
            val role = if (turn.role == "assistant" || turn.role == "model") "assistant" else "user"
            val content: Any = if (turn.imageMime != null && turn.imageBase64 != null) {
                JSONArray()
                    .put(
                        JSONObject().put("type", "image").put(
                            "source",
                            JSONObject()
                                .put("type", "base64")
                                .put("media_type", turn.imageMime)
                                .put("data", turn.imageBase64)
                        )
                    )
                    .put(JSONObject().put("type", "text").put("text", turn.text))
            } else {
                turn.text
            }
            messages.put(JSONObject().put("role", role).put("content", content))
        }
        val systemText = if (json) "$system\nReturn valid JSON only. No markdown fences." else system
        val payload = JSONObject()
            .put("model", model)
            .put("max_tokens", maxTokens)
            .put("temperature", temperature)
            .put("system", systemText)
            .put("messages", messages)

        val builder = Request.Builder()
            .url(url)
            .applyAuth(config)
        applyAnthropicVersion(builder, config)
        val method = config.chatMethod.uppercase().ifBlank { "POST" }
        val (code, responseBody) = execute(builder.sendWith(method, payload.toString().toRequestBody(JSON_MEDIA)))
        if (code !in 200..299) throw AiException(httpError(config.name, code, responseBody, model))
        val root = JSONObject(responseBody)
        val contentArray = root.optJSONArray("content")
        val sb = StringBuilder()
        if (contentArray != null) {
            for (i in 0 until contentArray.length()) {
                val block = contentArray.optJSONObject(i) ?: continue
                if (block.optString("type") == "text") sb.append(block.optString("text"))
            }
        }
        val text = sb.toString()
        if (text.isBlank()) throw AiException("${config.name} returned an empty reply.")
        return text
    }

    private fun callGemini(
        config: ProviderConfig,
        model: String,
        system: String,
        turns: List<ChatTurn>,
        json: Boolean,
        temperature: Double,
        maxTokens: Int
    ): String {
        val path = config.chatPath.ifBlank { "/models/{model}:generateContent" }
        val url = withModel(resolveUrl(config.baseUrl, path), model)
        val contents = JSONArray()
        turns.forEach { turn ->
            val parts = JSONArray()
            if (turn.imageMime != null && turn.imageBase64 != null) {
                parts.put(
                    JSONObject().put(
                        "inline_data",
                        JSONObject()
                            .put("mime_type", turn.imageMime)
                            .put("data", turn.imageBase64)
                    )
                )
            }
            if (turn.text.isNotBlank()) parts.put(JSONObject().put("text", turn.text))
            contents.put(
                JSONObject()
                    .put("role", if (turn.role == "assistant" || turn.role == "model") "model" else "user")
                    .put("parts", parts)
            )
        }
        val generationConfig = JSONObject()
            .put("temperature", temperature)
            .put("maxOutputTokens", maxTokens)
        if (json) generationConfig.put("responseMimeType", "application/json")
        val payload = JSONObject()
            .put(
                "system_instruction",
                JSONObject().put("parts", JSONArray().put(JSONObject().put("text", system)))
            )
            .put("contents", contents)
            .put("generation_config", generationConfig)

        val builder = Request.Builder().url(url).applyAuth(config)
        val method = config.chatMethod.uppercase().ifBlank { "POST" }
        val (code, responseBody) = execute(builder.sendWith(method, payload.toString().toRequestBody(JSON_MEDIA)))
        if (code !in 200..299) throw AiException(httpError(config.name, code, responseBody, model))
        val root = JSONObject(responseBody)
        val parts = root.optJSONArray("candidates")
            ?.optJSONObject(0)
            ?.optJSONObject("content")
            ?.optJSONArray("parts")
        val sb = StringBuilder()
        if (parts != null) {
            for (i in 0 until parts.length()) {
                val part = parts.optJSONObject(i) ?: continue
                sb.append(part.optString("text"))
            }
        }
        val text = sb.toString()
        if (text.isBlank()) {
            val blocked = root.optJSONObject("promptFeedback")?.optString("blockReason").orEmpty()
            if (blocked.isNotBlank()) throw AiException("Request blocked by provider: $blocked")
            throw AiException("${config.name} returned an empty reply.")
        }
        return text
    }

    private fun parseAllModels(body: String): List<String> {
        val root: Any = JSONTokener(body).nextValue()
        val found = linkedSetOf<String>()
        fun visit(value: Any?) {
            when (value) {
                is JSONArray -> for (i in 0 until value.length()) visit(value.opt(i))
                is JSONObject -> {
                    val id = value.optString("id").ifBlank {
                        value.optString("name").ifBlank { value.optString("model") }
                    }
                    if (id.isNotBlank()) found.add(id.removePrefix("models/"))
                    listOf("data", "models", "result", "results", "available_models").forEach { key ->
                        val child = value.opt(key)
                        if (child is JSONArray || child is JSONObject) visit(child)
                    }
                }
                is String -> if (value.isNotBlank()) found.add(value.removePrefix("models/"))
            }
        }
        visit(root)
        return found.filter { it.isNotBlank() }.sorted()
    }

    private fun Request.Builder.applyAuth(config: ProviderConfig): Request.Builder {
        val key = config.apiKey.trim()
        if (key.isNotEmpty()) {
            val headerName = config.authHeader.trim().ifEmpty { "Authorization" }
            header(headerName, normalizedPrefix(config.authPrefix) + key)
        }
        config.extraHeaders.lines().forEach { rawLine ->
            val line = rawLine.trim()
            if (line.isNotEmpty()) {
                val idx = line.indexOf(':')
                if (idx > 0) {
                    val name = line.substring(0, idx).trim()
                    val value = line.substring(idx + 1).trim()
                    if (name.isNotEmpty() && value.isNotEmpty()) header(name, value)
                }
            }
        }
        return this
    }

    private fun normalizedPrefix(raw: String): String =
        if (raw.isNotBlank() && !raw.endsWith(" ") && !raw.contains("=") && !raw.contains(":")) "$raw " else raw

    private fun applyAnthropicVersion(builder: Request.Builder, config: ProviderConfig) {
        val alreadySet = config.extraHeaders.lines().any {
            it.trim().lowercase().startsWith("anthropic-version:")
        }
        if (!alreadySet) builder.header("anthropic-version", "2023-06-01")
    }

    private fun Request.Builder.sendWith(method: String, body: RequestBody?): Request {
        return when (method.uppercase()) {
            "GET" -> get()
            "DELETE" -> delete()
            "PUT" -> put(body ?: ByteArray(0).toRequestBody(null))
            "PATCH" -> patch(body ?: ByteArray(0).toRequestBody(null))
            else -> post(body ?: ByteArray(0).toRequestBody(null))
        }.build()
    }

    private fun execute(request: Request): Pair<Int, String> {
        try {
            client.newCall(request).execute().use { response ->
                return response.code to (response.body?.string() ?: "")
            }
        } catch (e: IOException) {
            throw AiException("Could not reach ${request.url.host}: ${e.message ?: "network error"}")
        }
    }

    private fun resolveUrl(base: String, path: String): String {
        val p = path.trim()
        if (p.startsWith("http://") || p.startsWith("https://")) return p
        val b = base.trim().trimEnd('/')
        if (b.isEmpty()) throw AiException("Base URL is required.")
        return if (p.startsWith("/")) b + p else "$b/$p"
    }

    private fun withModel(url: String, model: String): String = url.replace("{model}", urlEncode(model))

    private fun urlEncode(value: String): String = URLEncoder.encode(value, "UTF-8").replace("+", "%20")

    private fun appendQuery(url: String, params: Map<String, String>): String {
        val query = params.entries.joinToString("&") { (k, v) -> "${urlEncode(k)}=${urlEncode(v)}" }
        if (query.isEmpty()) return url
        return url + (if (url.contains("?")) "&" else "?") + query
    }

    private fun fillTemplate(template: String, model: String): String {
        val escapedModel = model.replace("\\", "\\\\").replace("\"", "\\\"")
        return template
            .replace("{{model}}", escapedModel)
            .replace("{{prompt}}", "A simple test prompt")
            .replace("{{input}}", "test")
    }

    private fun httpError(providerName: String, code: Int, body: String, model: String): String {
        val detail = errorDetail(body)
        val hint = if (code == 404) " Check the model \"$model\" and the endpoint path in AI Providers settings." else ""
        return "${providerName} request failed (HTTP $code): $detail.$hint".replace("..", ".")
    }

    private fun errorDetail(body: String): String {
        val trimmed = body.trim()
        if (trimmed.isEmpty()) return "empty response"
        val detail = try {
            val obj = JSONObject(trimmed)
            val err = obj.opt("error")
            when (err) {
                is JSONObject -> err.optString("message").ifBlank { err.toString() }
                is String -> err
                else -> obj.optString("message").ifBlank { obj.optString("detail").ifBlank { trimmed } }
            }
        } catch (_: Exception) {
            trimmed
        }
        return detail.replace(Regex("\\s+"), " ").take(400)
    }

    private fun summarize(body: String): String {
        val flat = body.trim().replace(Regex("\\s+"), " ")
        return if (flat.isEmpty()) "empty response" else flat.take(500)
    }
}
