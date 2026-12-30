# Coco_Dense Android

这是独立安装的 Android 12+ 客户端。正式包名为 `io.github.kingcoco999.cocodense`，调试包名为 `io.github.kingcoco999.cocodense.qa`。可以和原版同时安装，各自保存本机数据。切换前先导出加密备份，确认导入和解锁成功后再处理原应用。

## 先用测试数据验证

1. 从旧版导出加密备份，确认备份可以解锁，并额外保留一份离线副本。
2. 首次安装可以创建本机保险箱。试用时使用虚构记录，给 WebDAV 设置与正式数据不同的测试路径，避免覆盖已有云端文件。
3. 在「设置 → 备份与迁移」中可以导入加密文件。导入前会备份本机保险箱，导入后需重新配置安全问题、图案及生物识别。导入已有云端保险箱仅允许在本机没有记录、回收站内容和分组时进行。
4. 用相同的主密码及数据钥匙在测试设备上验证新增、编辑、移动、回收站恢复、跨端同步和离线冲突。核对分组、用途别名、账号和备注。确认兼容前保留原应用。

## 0.3.0 的账号切换

同名站点的详情右上方提供「切换账号」。多于四条时允许搜索，范围限定在同站，忽略备注和密码。列表标出当前账号，打开选择页会收起已显示的密码。返回后保留主列表原来的搜索和位置。同步改动当前记录时重新读取最新版本，已删除的记录自动退出详情。

「同站多账号」和「待补用途」可与检索和分组组合。列表按用途、标签和遮罩区分记录，无法区分时显示短编号。切换页面后仍可回到原来的筛选。健康页仅在本机内存里检查重复、过短或单一密码及一年未改的记录，旧数据按可用时间估算。

导入本机加密文件后，重新核对原有同步关联。遇到版本冲突时逐条选择本机或云端，选择页不展示密码和备注明文。已关联文件从云端消失时，需要手动确认重建。云端版本变化时会重新检查。旧版偏好按键保留，双方改同一选项时按保险箱时间处理。

## 日常使用

- 从欢迎页直接输入关键词，或点「查看全部记录」。可在记录编辑页添加用途别名，例如「团队开发」和「正式发布」。列表与回收站展示脱敏账号，详情页可查看完整账号。
- 试试 `github 发布`。所有关键词须分别匹配名称、用途别名、账号、网址、标签、分组名或备注。搜索忽略大小写，支持全半角匹配。备注只在需要时临时匹配，密码字段不参与检索。安卓当前不支持拼音首字母检索。
- 长按分组可以修改名称和优先级。全部、收藏、分组及四种优先级可组合筛选。点「清除筛选」保留搜索词。
- 复制内容会带敏感标记。应用在 30 秒后或用户手动锁定时尝试清除本次复制的内容。如果系统限制后台剪贴板访问，应用重新获得焦点后会再试。进程被结束时不能保证清除。应用阻止常规截图及系统最近任务缩略图。
- 当前版本对导入、写入和同步的加密保险箱设 32 MiB 上限，头像文件限 3 MB。文件损坏、记录标识缺失或重复时保留原文件并停止导入。

## WebDAV

默认服务器为 `https://dav.jianguoyun.com/dav/`，默认路径为 `/CocoDense/vault.json`。可配置支持 HTTPS 的其他服务端。使用服务端最终地址，客户端不会跟随重定向。保存服务器、用户名与应用密码后，编辑记录或分组会自动发起同步。首页可下拉刷新，设置页可单独下载或合并上传。

下载只更新本机。上传读取云端后合并，已有文件必须提供强 ETag，写入使用 `If-Match`。初次创建使用 `If-None-Match: *`。冲突选择对应用户看到的云端版本，如果云端再次改变则重新确认。上传后重新读取并核对字节。备份、本机快捷解锁、头像及安全问题留在本设备。

## 构建与验证

在 Android Studio 打开本目录，准备 JDK 17、Android SDK 36 和 Node.js 24。命令行在 `android/` 下执行。

```sh
./gradlew :app:testDebugUnitTest :app:assembleDebug
node fixtures/verify-android.js
./gradlew :app:connectedDebugAndroidTest
```

最后一步需要可用的 Android 12+ 模拟器或测试设备，会重置调试包内的测试保险箱，请勿在调试包保存真实资料。Windows 项目路径含中文时可在仓库根目录执行。

```powershell
powershell -ExecutionPolicy Bypass -File .\android\build-local.ps1
powershell -ExecutionPolicy Bypass -File .\android\build-local.ps1 -DeviceTest
powershell -ExecutionPolicy Bypass -File .\android\build-local.ps1 -Release
```

`-DeviceTest` 完成后会卸载调试包。Gradle 单元测试会调用 Node 在 `app/build/test-fixtures/` 下生成 V2、V3 两个虚构的桌面样本，写回加密文件，Node 检查桌面端能否读取密码、别名与分组。需要重新生成虚构样本时可用 `node fixtures/generate-desktop.js`，密文每次都会变化。

只验证检索逻辑时可用普通 JDK，无需 Android SDK。

```sh
mkdir -p app/build/check
javac -encoding UTF-8 -d app/build/check app/src/main/java/com/coco/dense/AccountIndex.java app/src/test/java/com/coco/dense/AccountIndexChecks.java
java -cp app/build/check com.coco.dense.AccountIndexChecks
```

## 签名与更新

本地签名材料放在 Git 忽略的 `android/signing/`。请离线备份密钥及口令。发布流程需要 `ANDROID_KEYSTORE_BASE64`、`ANDROID_STORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD` 四项 GitHub Secrets。切勿提交这些值。

更新检查面向 `kingcoco999/Coco_Dense` 的 `v0.3.0` 形式标签，兼容旧的 `android-v0.3.0` 形式。两个标签都对应 `Coco_Dense-android-v0.3.0.apk`。下载后验证发布页提供的 SHA-256，缺失或不一致会停止。

界面使用 Tabler Icons，MIT 许可见 `third-party/Tabler-Icons-LICENSE.txt`。
