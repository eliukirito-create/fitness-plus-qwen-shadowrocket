# Fitness+ 通义千问中文字幕（Shadowrocket）

将 Apple Fitness+ 英文 WebVTT 字幕发给阿里云百炼的 Qwen 模型翻译，并把中文译文追加在英文字幕下方。脚本只发送字幕文字，不发送视频或音频。

## 安装

在 Apple TV 的 Shadowrocket 中打开“配置 → 模块 → +”，添加此模块地址：

```text
https://raw.githubusercontent.com/eliukirito-create/fitness-plus-qwen-shadowrocket/main/FitnessPlus-Qwen.module
```

下载并启用模块后，在模块参数中填入你自己的百炼 API Key。默认模型为 `qwen3.7-flash`；`bilingual=true` 显示英文和中文，改为 `false` 只显示中文。API Key 只在 Shadowrocket 本地参数中填写，不要放到公开文件或截图里。

## 必做：开启 HTTPS 解密并信任证书

**只导入模块还不够。** 模块的 `[MITM]` 部分只把 `media.apple.com` 加入 Shadowrocket 的解密主机列表；它不会替你开启 HTTPS 解密，也不会安装或信任证书。没有完成下面步骤，Shadowrocket 看不到加密连接里的字幕正文，翻译脚本就无法处理。

1. 在**实际处理 Apple TV 流量的那台设备**上打开 Shadowrocket，进入“配置”，点当前配置右侧的 **ⓘ**，打开“HTTPS 解密”并启用。
2. 在同一页面的“证书”处生成并安装 Shadowrocket 自己的 CA 证书。
3. 按设备提示到系统设置中安装证书，并对这张 Shadowrocket 证书开启“完全信任”。只在 iPhone 上信任，不会自动让 Apple TV 信任；如果 Apple TV 上运行 Shadowrocket，就要在 Apple TV 上完成。
4. 确认 Shadowrocket 已连接；全局路由使用“配置”（Config）。然后重新打开 Fitness+，播放课程并选择英文字幕。

证书是 Shadowrocket 用于本机 HTTPS 解密的 CA。模块没有内置证书；已在同一设备、当前配置中完成证书安装和信任的用户通常不需要重复安装。Shadowrocket 的 HTTPS 解密设置会影响当前配置，切换配置后需重新确认解密已启用。

模块中的 `DIRECT` 规则只表示字幕地址和百炼 API 直接连接互联网、不经过远程代理节点；它不代表关闭 Shadowrocket。Shadowrocket 必须保持连接，才能拦截字幕。字幕文字会发送至阿里云百炼完成翻译。

## 免费额度

默认调用北京地域 `qwen3.7-flash`。百炼新人免费额度受地域、实名认证、账号状态和有效期限制；官方当前说明的免费额度通常仅适用于华北 2（北京），并在 90 天后失效。免费额度用完后可能产生费用；建议在百炼控制台开启“免费额度用完即停”，并查看当前模型的剩余额度。具体以[百炼免费额度说明](https://help.aliyun.com/zh/model-studio/new-free-quota)为准。

## 限制

- 当前只处理 `*.media.apple.com` 上以 `.vtt` 或 `.webvtt` 结尾的字幕响应。
- 单次最多翻译 28 条字幕；同一字幕片段会缓存在本机，减少重复请求。
- 翻译接口不可用时保留原始英文字幕。
- Fitness+ 或百炼 API 必须能从当前网络直连；模块不会自动改走代理。
- 模块脚本托管在本仓库的 Raw HTTPS 地址。GitHub 仓库公开，但 API Key 不包含在仓库文件里。

## 仍显示英文时

- 先确认本节所述的 HTTPS 解密已启用，且 Shadowrocket 证书已在处理流量的设备上安装并完全信任。
- 字幕菜单仍会显示“英语”或“英语听障人士字幕”；模块是在该英文字幕轨道下追加中文，不会创建单独的“中文”轨道。成功时应看到英文下方出现中文。
- 证书已就绪但仍是英文时，检查模块参数中的 API Key、百炼模型额度以及 Shadowrocket 日志。API Key 缺失、额度不可用或请求失败时，脚本会保留原英文字幕。
