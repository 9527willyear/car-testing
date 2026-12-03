# adb shell 命令详解：pm / am / dumpsys / input

> `adb shell` 后面可以跟一大堆 Android 系统命令。这章挑出**车机测试真正天天用**的四组：pm（管应用）、am（启动组件）、dumpsys（看系统状态）、input（模拟操作），再加上截图录屏等杂项。每组都讲清楚"干什么用、怎么用、输出怎么看"。

## 1. pm：包管理器（Package Manager）

管设备上所有 APP 的"管家"。车机上经常要确认"装了哪些应用、版本对不对"。

```bash
# 列出所有应用包名（最常用）
adb shell pm list packages

# 过滤查找（找导航、音乐相关的包）
adb shell pm list packages | grep navi

# 只看第三方应用（排除系统应用，看新装了什么）
adb shell pm list packages -3

# 查看某个 APP 的详细信息（版本、安装时间、权限等）
adb shell dumpsys package com.example.navi

# 查版本号（验证升级是否成功，高频！）
adb shell dumpsys package com.example.navi | grep version

# 清除 APP 数据和缓存（相当于"恢复出厂"这个 APP，测试前重置状态用）
adb shell pm clear com.example.navi

# 查看 APP 的安装路径
adb shell pm path com.example.navi
```

**典型场景**：软件升级后验证版本

```bash
adb install -r navi_v2.3.apk
adb shell dumpsys package com.example.navi | grep versionName
# 输出 versionName=2.3.0 → 升级成功
```

> **坑**：`pm clear` 会把 APP 的登录态、设置、缓存全清掉，等于刚安装的状态。做"首次启动"测试很有用，但别在需要保数据的测试里误用。

## 2. am：活动管理器（Activity Manager）

让 APP"动起来"的命令：启动界面、发广播、杀进程。自动化脚本里大量使用。

```bash
# 启动某个 APP 的主界面（最常用）
adb shell am start -n com.example.navi/.MainActivity

# 启动时传参数（深链接测试，比如让导航直接搜索目的地）
adb shell am start -n com.example.navi/.MainActivity -d "navi://search?keyword=加油站"

# 强制停止 APP（模拟"杀掉后台"，测重启恢复用）
adb shell am force-stop com.example.navi

# 发送广播（测系统事件响应，如模拟开机广播）
adb shell am broadcast -a android.intent.action.BOOT_COMPLETED

# 查看当前正在运行的服务
adb shell am startservice -n com.example.navi/.SyncService
```

**"包名/类名"怎么找？** `-n` 后面跟的是 `包名/Activity类名`：

```bash
# 方法①：先启动 APP，再查当前界面（最实用）
adb shell dumpsys window | grep mCurrentFocus
# 输出：mCurrentFocus=Window{... com.example.navi/.MapActivity}
#       ↑ 这就是包名/类名
```

> **车机实战**：写自动化脚本拉起车机上的导航、音乐、空调界面，全靠 `am start`。配合 `sleep` 和 `am force-stop` 就能写"反复启动-退出"的稳定性脚本。

## 3. dumpsys：系统状态大全 ⭐

`dumpsys` 是把 Android 系统服务的内部状态"倒"出来的命令，**性能测试和问题排查的核心**。它后面可以跟几十种子命令，记住这几个就够应付 90% 场景：

### ① meminfo —— 内存（内存泄漏测试核心）

```bash
adb shell dumpsys meminfo com.example.navi
```

输出里重点看这一行：

```
                   Pss  Total  Private Dirty  ...
TOTAL:              152340     ...
```

**`TOTAL Pss`（单位 KB）就是这个 APP 实际占用的内存**。内存泄漏测试方法：

```bash
# 每隔一段时间采一次样，连续跑几小时
adb shell dumpsys meminfo com.example.navi | grep TOTAL >> mem_log.txt
sleep 300    # 5 分钟后再采一次，循环
```

**判断标准**：长时间运行后 Pss 持续上涨不回落 → 内存泄漏。正常 APP 应该是波动但总体平稳。

### ② cpuinfo —— CPU 占用

```bash
adb shell dumpsys cpuinfo
```

输出每个进程的 CPU 占用率：

```
12% 5678/com.example.navi: 10% user + 2% kernel
 3% 1234/system_server: 2% user + 1% kernel
```

**车机场景**：用户反馈"车机卡顿"→ 先看 cpuinfo 是不是有进程占满 CPU；或者用 `adb shell top -m 10` 实时看占用前 10 的进程。

### ③ gfxinfo —— 帧率（卡顿分析）

```bash
adb shell dumpsys gfxinfo com.example.navi
```

输出最近 120 帧的渲染耗时。**超过 16.6ms 的帧就是掉帧**（60fps 屏幕每帧预算 16.6ms），掉帧多 = 界面卡顿。

### ④ window —— 当前界面

```bash
adb shell dumpsys window | grep mCurrentFocus   # 当前显示的 Activity
```

自动化脚本里用来断言"点击后页面真的跳转了"。

### ⑤ power / battery —— 电源与电池

```bash
adb shell dumpsys power | grep -i "wakefulness\|display"   # 亮屏/休眠状态
adb shell dumpsys battery                                   # 电量、充电状态
```

车机休眠唤醒测试时确认状态用。

### ⑥ activity —— 进程与任务栈

```bash
adb shell dumpsys activity activities | grep -i "resumed"   # 当前前台 Activity
adb shell dumpsys activity processes | grep -i "oom"        # 各进程优先级
```

## 4. input：模拟人手操作

不需要任何自动化框架，就能模拟点击、滑动、按键——写简易自动化脚本的神器。

```bash
# 点击坐标 (500, 800)
adb shell input tap 500 800

# 滑动：从 (300,1000) 滑到 (300,300)，耗时 300ms（上滑翻页）
adb shell input swipe 300 1000 300 300 300

# 输入文本（仅支持英文/数字，不支持中文！）
adb shell input text "hello123"

# 按键（keyevent 键值）
adb shell input keyevent 3     # HOME 键
adb shell input keyevent 4     # 返回键
adb shell input keyevent 26    # 电源键（亮屏/熄屏）
adb shell input keyevent 24    # 音量加
adb shell input keyevent 25    # 音量减
```

**坐标怎么知道？** 车机开发者选项里打开"指针位置"，手指点到哪屏幕顶部就显示坐标；或者用 `adb shell uiautomator dump` 导出界面 XML 查控件坐标。

**一个真实的简易自动化脚本**（反复开关导航 100 次）：

```bash
#!/bin/bash
for i in $(seq 1 100); do
    adb shell am start -n com.example.navi/.MainActivity
    sleep 5
    adb shell am force-stop com.example.navi
    sleep 2
    echo "第 $i 轮完成"
    adb shell dumpsys meminfo com.example.navi | grep TOTAL >> mem.txt
done
```

> **坑**：`input tap` 的坐标是写死的，车机换分辨率或界面改版就失效。正经自动化还是用 Appium（按控件找元素），input 适合临时脚本和压测。

## 5. 截图与录屏

```bash
# 截图：先存到设备，再拉回电脑
adb shell screencap -p /sdcard/bug.png
adb pull /sdcard/bug.png C:\log\

# 一步截图到电脑（Git Bash 下用）
adb exec-out screencap -p > bug.png

# 录屏（最长 180 秒，复现问题时录操作过程）
adb shell screenrecord /sdcard/bug.mp4
# 操作复现问题，然后 Ctrl+C 停止
adb pull /sdcard/bug.mp4
```

> **提 bug 标配**：logcat 日志 + 截图/录屏 + 操作步骤，三件套齐了开发没法打回。

## 6. 其他高频杂项

```bash
# 查设备属性（型号、Android 版本、序列号——写测试报告要填）
adb shell getprop ro.product.model          # 设备型号
adb shell getprop ro.build.version.release  # Android 版本
adb shell getprop ro.serialno               # 序列号

# 查看设备存储空间（日志/地图数据写满会导致各种怪问题）
adb shell df -h

# 查看当前运行的进程
adb shell ps -A | grep navi

# 网络状态
adb shell ifconfig
adb shell ping -c 4 192.168.1.1

# 设置系统属性（如改屏幕亮度）
adb shell settings put system screen_brightness 100
```

## 7. 命令速查表

| 目的 | 命令 |
| --- | --- |
| 列出所有 APP | `adb shell pm list packages` |
| 清空 APP 数据 | `adb shell pm clear <包名>` |
| 启动 APP | `adb shell am start -n <包名>/<类名>` |
| 强制停止 | `adb shell am force-stop <包名>` |
| 查当前界面 | `adb shell dumpsys window \| grep mCurrentFocus` |
| 查内存 | `adb shell dumpsys meminfo <包名>` |
| 查 CPU | `adb shell dumpsys cpuinfo` |
| 查帧率 | `adb shell dumpsys gfxinfo <包名>` |
| 点击 | `adb shell input tap x y` |
| 滑动 | `adb shell input swipe x1 y1 x2 y2` |
| 按键 | `adb shell input keyevent <键值>` |
| 截图 | `adb shell screencap -p /sdcard/a.png` |
| 录屏 | `adb shell screenrecord /sdcard/a.mp4` |

## 8. 面试高频问答

**Q：怎么查看 APP 的内存占用？怎么判断内存泄漏？**

`adb shell dumpsys meminfo <包名>` 看 TOTAL Pss。判断泄漏：长时间运行/反复操作过程中定时采样，Pss 持续上涨不回落就是泄漏。

**Q：怎么启动一个 APP？不知道类名怎么办？**

`adb shell am start -n 包名/类名`。不知道类名就先手动打开 APP，再 `adb shell dumpsys window | grep mCurrentFocus` 查当前界面。

**Q：怎么模拟用户操作做自动化？**

`adb shell input tap/swipe/keyevent` 模拟点击、滑动、按键。适合临时脚本；正式自动化用 Appium 按控件定位，不受分辨率影响。

**Q：ANR 日志在哪看？**

logcat 搜 `ANR in`，详细堆栈在 `/data/anr/traces.txt`。

**Q：怎么验证 OTA/软件升级成功了？**

`adb shell dumpsys package <包名> | grep versionName` 对比版本号。

## 9. 练习题

**练习 1**：写一个脚本：每 10 分钟记录一次导航 APP 的内存，连续记录 8 小时，用于内存泄漏分析。

::: details 参考答案

```bash
#!/bin/bash
for i in $(seq 1 48); do      # 48 × 10分钟 = 8小时
    echo "=== $(date '+%H:%M:%S') ===" >> mem_log.txt
    adb shell dumpsys meminfo com.example.navi | grep TOTAL >> mem_log.txt
    sleep 600
done
```

跑完后把 TOTAL 列的数字画成曲线，持续上涨 = 泄漏。

:::

**练习 2**：用户反馈"车机上点音乐图标没反应"，你用 adb 怎么初步排查？

::: details 参考答案

```bash
# 1. 看当前界面到底在哪（是不是已经打开了但卡住了）
adb shell dumpsys window | grep mCurrentFocus

# 2. 手动用命令拉起音乐 APP，看能不能起来
adb shell am start -n com.example.music/.MainActivity

# 3. 起不来的话看日志
adb logcat -b crash          # 有没有崩溃记录
adb logcat | grep -i "music" # 相关错误
```

:::

## 小结

- 四大金刚：**pm**（管应用）、**am**（启动/停止）、**dumpsys**（看状态）、**input**（模拟操作）
- `dumpsys meminfo` 定时采样是内存泄漏测试的标准方法；`gfxinfo` 看掉帧；`cpuinfo`/`top` 看 CPU
- `am start` 配合 `dumpsys window | grep mCurrentFocus`，拉起 + 断言界面跳转
- `input` 写死坐标适合临时压测脚本，正式自动化用 Appium
- 提 bug 三件套：logcat + 截图/录屏 + 操作步骤
