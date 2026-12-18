package com.habeascopilot.app.data

object Providers {
    const val ADAPTER_OPENAI = "openai"
    const val ADAPTER_GEMINI = "gemini"
    const val ADAPTER_ANTHROPIC = "anthropic"

    val BUILTIN_IDS = listOf(
        "openai",
        "gemini",
        "anthropic",
        "openrouter",
        "groq",
        "nvidia",
        "deepseek",
        "xai",
        "mistral"
    )

    fun defaultEndpoints(): List<EndpointConfig> = listOf(
        EndpointConfig(
            task = "embeddings",
            label = "Embeddings",
            path = "/embeddings",
            method = "POST",
            format = "openai_json",
            enabled = false
        ),
        EndpointConfig(
            task = "images",
            label = "Images",
            path = "/images/generations",
            method = "POST",
            format = "openai_json",
            enabled = false
        ),
        EndpointConfig(
            task = "audio",
            label = "Audio transcription",
            path = "/audio/transcriptions",
            method = "POST",
            format = "multipart",
            enabled = false
        )
    )

    fun builtins(): List<ProviderConfig> = listOf(
        ProviderConfig(
            id = "openai",
            name = "OpenAI",
            adapter = ADAPTER_OPENAI,
            baseUrl = "https://api.openai.com/v1",
            modelsPath = "/models",
            chatPath = "/chat/completions",
            keyUrl = "https://platform.openai.com/api-keys",
            endpoints = defaultEndpoints()
        ),
        ProviderConfig(
            id = "gemini",
            name = "Google Gemini",
            adapter = ADAPTER_GEMINI,
            baseUrl = "https://generativelanguage.googleapis.com/v1beta",
            authHeader = "x-goog-api-key",
            authPrefix = "",
            modelsPath = "/models?pageSize=1000",
            chatPath = "/models/{model}:generateContent",
            keyUrl = "https://aistudio.google.com/app/apikey",
            endpoints = defaultEndpoints()
        ),
        ProviderConfig(
            id = "anthropic",
            name = "Anthropic Claude",
            adapter = ADAPTER_ANTHROPIC,
            baseUrl = "https://api.anthropic.com/v1",
            authHeader = "x-api-key",
            authPrefix = "",
            extraHeaders = "anthropic-version: 2023-06-01",
            modelsPath = "/models?limit=1000",
            chatPath = "/messages",
            keyUrl = "https://console.anthropic.com/settings/keys",
            endpoints = defaultEndpoints()
        ),
        ProviderConfig(
            id = "openrouter",
            name = "OpenRouter",
            adapter = ADAPTER_OPENAI,
            baseUrl = "https://openrouter.ai/api/v1",
            extraHeaders = "HTTP-Referer: https://github.com/justfukkinoff-oss/ai-court-assistant\nX-Title: Habeas Copilot",
            modelsPath = "/models",
            chatPath = "/chat/completions",
            keyUrl = "https://openrouter.ai/keys",
            endpoints = defaultEndpoints()
        ),
        ProviderConfig(
            id = "groq",
            name = "Groq",
            adapter = ADAPTER_OPENAI,
            baseUrl = "https://api.groq.com/openai/v1",
            modelsPath = "/models",
            chatPath = "/chat/completions",
            keyUrl = "https://console.groq.com/keys",
            endpoints = defaultEndpoints()
        ),
        ProviderConfig(
            id = "nvidia",
            name = "NVIDIA NIM",
            adapter = ADAPTER_OPENAI,
            baseUrl = "https://integrate.api.nvidia.com/v1",
            modelsPath = "/models",
            chatPath = "/chat/completions",
            keyUrl = "https://build.nvidia.com/settings/api-keys",
            endpoints = defaultEndpoints()
        ),
        ProviderConfig(
            id = "deepseek",
            name = "DeepSeek",
            adapter = ADAPTER_OPENAI,
            baseUrl = "https://api.deepseek.com/v1",
            modelsPath = "/models",
            chatPath = "/chat/completions",
            keyUrl = "https://platform.deepseek.com/api_keys",
            endpoints = defaultEndpoints()
        ),
        ProviderConfig(
            id = "xai",
            name = "xAI Grok",
            adapter = ADAPTER_OPENAI,
            baseUrl = "https://api.x.ai/v1",
            modelsPath = "/models",
            chatPath = "/chat/completions",
            keyUrl = "https://console.x.ai",
            endpoints = defaultEndpoints()
        ),
        ProviderConfig(
            id = "mistral",
            name = "Mistral AI",
            adapter = ADAPTER_OPENAI,
            baseUrl = "https://api.mistral.ai/v1",
            modelsPath = "/models",
            chatPath = "/chat/completions",
            keyUrl = "https://console.mistral.ai/api-keys",
            endpoints = defaultEndpoints()
        )
    )

    fun newCustom(index: Int): ProviderConfig = ProviderConfig(
        id = "custom-${System.currentTimeMillis()}",
        name = "Custom provider $index",
        isCustom = true,
        adapter = ADAPTER_OPENAI,
        baseUrl = "",
        authHeader = "Authorization",
        authPrefix = "Bearer ",
        modelsPath = "/models",
        modelsMethod = "GET",
        chatPath = "/chat/completions",
        chatMethod = "POST",
        endpoints = defaultEndpoints()
    )
}
