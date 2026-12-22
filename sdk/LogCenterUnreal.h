// LogCenterUnreal.h — 日志中心 Unreal Engine 5 接入（C++，单头文件）
// 依赖模块：HTTP、Json（在 .Build.cs 的 PublicDependencyModuleNames 里加 "HTTP", "Json"）
// 用法：#include "LogCenterUnreal.h"
//       FLogCenter::Init(TEXT("lc_app_你的密钥"), TEXT("1.0.0"));
//       FLogCenter::Info(TEXT("app"), TEXT("启动完成"));
//       FLogCenter::Error(TEXT("net"), TEXT("请求超时"));
#pragma once

#include "CoreMinimal.h"
#include "HttpModule.h"
#include "Interfaces/IHttpRequest.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"
#include "Misc/Guid.h"
#include "Misc/App.h"

class FLogCenter
{
public:
	static void Init(const FString& InApiKey, const FString& InVersion = TEXT(""))
	{
		ApiKey = InApiKey;
		AppVersion = InVersion;
		SessionId = FGuid::NewGuid().ToString(EGuidFormats::Digits).Left(8);
	}

	static void Log(const FString& Level, const FString& Tag, const FString& Message,
		const FString& Stack = TEXT(""))
	{
		if (ApiKey.IsEmpty()) return;
		TSharedPtr<FJsonObject> Body = MakeShared<FJsonObject>();
		Body->SetStringField(TEXT("level"), Level);
		Body->SetStringField(TEXT("tag"), Tag);
		Body->SetStringField(TEXT("message"), Message);
		if (!Stack.IsEmpty()) Body->SetStringField(TEXT("stack"), Stack);
		Body->SetStringField(TEXT("app_version"), AppVersion);
		Body->SetStringField(TEXT("session_id"), SessionId);
		Body->SetStringField(TEXT("os"), FPlatformProperties::PlatformName());
		Body->SetStringField(TEXT("device_model"), FPlatformMisc::GetDeviceMakeAndModel());

		FString Payload;
		TSharedRef<TJsonWriter<>> Writer = TJsonWriterFactory<>::Create(&Payload);
		FJsonSerializer::Serialize(Body.ToSharedRef(), Writer);

		TSharedRef<IHttpRequest, ESPMode::ThreadSafe> Request = FHttpModule::Get().CreateRequest();
		Request->SetURL(TEXT("https://log.700370.xyz/api/v1/ingest"));
		Request->SetVerb(TEXT("POST"));
		Request->SetHeader(TEXT("Authorization"), FString::Printf(TEXT("Bearer %s"), *ApiKey));
		Request->SetHeader(TEXT("Content-Type"), TEXT("application/json"));
		Request->SetHeader(TEXT("User-Agent"), TEXT("LogCenter-SDK/1.0 (Unreal)"));
		Request->SetContentAsString(Payload);
		Request->ProcessRequest(); // 异步发送，失败静默，不阻塞游戏
	}

	static void Debug(const FString& Tag, const FString& Msg) { Log(TEXT("debug"), Tag, Msg); }
	static void Info(const FString& Tag, const FString& Msg) { Log(TEXT("info"), Tag, Msg); }
	static void Warn(const FString& Tag, const FString& Msg) { Log(TEXT("warn"), Tag, Msg); }
	static void Error(const FString& Tag, const FString& Msg, const FString& Stack = TEXT(""))
		{ Log(TEXT("error"), Tag, Msg, Stack); }
	static void Fatal(const FString& Tag, const FString& Msg, const FString& Stack = TEXT(""))
		{ Log(TEXT("fatal"), Tag, Msg, Stack); }

private:
	inline static FString ApiKey;
	inline static FString AppVersion;
	inline static FString SessionId;
};
