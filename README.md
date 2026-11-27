# Fitness+ 通义千问中文字幕（Shadowrocket）

将 Apple Fitness+ 英文 WebVTT 字幕发给阿里云百炼的 Qwen 模型翻译，并把中文译文追加在英文字幕下方。脚本只发送字幕文字，不发送视频或音频。

## 安装

在 Apple TV 的 Shadowrocket 中打开“配置 → 模块 → +”，添加此模块地址：

```text
https://raw.githubusercontent.com/eliukirito-create/fitness-plus-qwen-shadowrocket/main/FitnessPlus-Qwen.module
```

下载并启用模块后，在模块参数中填入你自己的百炼 API Key。默认模型为 `qwen3.7-flash`；`bilingual=true` 显示英文和中文，改为 `false` 只显示中文。API Key 只在 Shadowrocket 本地参数中填写，不要放到公开文件或截图里。

## Apple TV 设置

1. 在 Shadowrocket 的当前配置中启用 HTTPS 解密，并安装、信任 Shadowrocket 自己生成的 CA 证书。
2. 全局路由使用“配置”（Config）。模块的规则会让 `media.apple.com` 字幕流量和 `dashscope.aliyuncs.com` 百炼 API 直连，不经过代理节点；其他流量仍按当前配置规则处理。
3. 打开 Fitness+，播放课程并选择英文字幕。

Shadowrocket 必须保持连接状态，才能在设备本地拦截和解密字幕响应。模块的 `DIRECT` 规则表示目标直接连接互联网，不经过远程代理节点；关闭 Shadowrocket 连接则不会拦截字幕。

HTTPS 解密依赖系统信任的根证书，只导入并信任自己生成的证书。字幕文字会发送至阿里云百炼完成翻译。

## 免费额度

默认调用北京地域 `qwen3.7-flash`。百炼新人免费额度受地域、实名认证、账号状态和有效期限制；官方当前说明的免费额度通常仅适用于华北 2（北京），并在 90 天后失效。免费额度用完后可能产生费用；建议在百炼控制台开启“免费额度用完即停”，并查看当前模型的剩余额度。具体以[百炼免费额度说明](https://help.aliyun.com/zh/model-studio/new-free-quota)为准。

## 限制

- 当前只处理 `*.media.apple.com` 上以 `.vtt` 或 `.webvtt` 结尾的字幕响应。
- 单次最多翻译 28 条字幕；同一字幕片段会缓存在本机，减少重复请求。
- 翻译接口不可用时保留原始英文字幕。
- Fitness+ 或百炼 API 必须能从当前网络直连；模块不会自动改走代理。
- 模块脚本托管在本仓库的 Raw HTTPS 地址。GitHub 仓库公开，但 API Key 不包含在仓库文件里。
