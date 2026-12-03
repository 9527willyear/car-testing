# ADB 基础：环境搭建与连接

> ADB（Android Debug Bridge）是操作 Android 设备的万能入口。车机（IVI）大多跑 Android，所以 **adb 是车机测试工程师每天用得最多的工具**——装 APP、抓日志、模拟操作、看性能，全靠它。这一章从零讲清楚 adb 是什么、怎么装、怎么连。

## 1. adb 是什么：电脑和 Android 设备之间的"桥"

ADB = Android Debug Bridge（安卓调试桥）。它的作用一句话说清：

```
你的电脑  ←—— adb ——→  Android 设备（手机/车机/平板）
```

有了这座"桥"，你就能在电脑上敲命令，让 Android 设备干活：装软件、传文件、看日志、模拟点击、执行 Linux 命令。

### adb 的三部分组成（面试常问）

adb 不是一个程序，是**三个角色配合工作**：

| 角色 | 跑在哪 | 干什么 |
| --- | --- | --- |
| **Client（客户端）** | 你的电脑 | 你敲的 `adb xxx` 命令就是它发出的 |
| **Server（服务端）** | 你的电脑（后台，端口 5037） | 管理电脑和所有设备的连接，转发命令 |
| **adbd（守护进程）** | Android 设备上 | 真正在设备上执行命令的进程 |

```
[电脑] adb client → adb server(5037端口) → (USB/网络) → [设备] adbd → 执行命令
```

> **为什么要了解这个？** 因为 adb 出问题时（连不上、offline），排查思路就来自这三层：是电脑 server 卡了？还是线/网络不通？还是设备上 adbd 挂了？（后面"踩坑"部分会用上）

## 2. 环境搭建：5 分钟装好

### 下载 Platform Tools

adb 不需要装整个 Android Studio，只要 Google 官方的小工具包 **Platform Tools**（约 10MB）：

1. 搜索"SDK Platform Tools"到 Google 开发者官网下载（选 Windows 版）
2. 解压到任意目录，比如 `D:\platform-tools`
3. 把该目录加入系统环境变量 **Path**（这样任意目录都能敲 adb）

### 验证安装

打开终端（cmd / PowerShell / Git Bash 都行）：

```bash
adb version
```

输出类似这样就成功了：

```
Android Debug Bridge version 1.0.41
Version 34.0.1-...
```

> **坑**：如果提示"不是内部或外部命令"，说明环境变量没配对，重配 Path 后**关掉终端重新打开**才生效。

## 3. 连接设备的两种方式

### 方式一：USB 连接（手机开发常用）

```
手机：设置 → 关于手机 → 连点"版本号"7次 → 开发者模式
     → 开发者选项 → 打开"USB 调试"
电脑：数据线连接 → 手机弹窗"允许USB调试吗" → 点允许
```

### 方式二：网络连接（车机测试主流）⭐

**车机一般没有方便的 USB 口，实际工作几乎都用网络 adb**：

```bash
# 车机和电脑在同一局域网，知道车机 IP 后直接连
adb connect 192.168.1.100:5555
# 输出 connected to 192.168.1.100:5555 即成功

# 断开
adb disconnect 192.168.1.100:5555
```

> **车机实际场景**：台架上车机通常接在测试局域网里，IP 固定。入职第一天问清楚"车机 IP 是多少、5555 端口开没开"，就能连上干活了。有些车机需要先在设置里开启"ADB 调试"开关，或输入特定工程密码。

### 确认连接状态

```bash
adb devices
```

输出的三种状态，含义必须懂（面试常问）：

```
List of devices attached
192.168.1.100:5555   device       ← 正常，可以干活
emulator-5554        offline      ← 连接异常（adbd 卡了/网络断了）
SH0AB1234567         unauthorized ← 设备没授权（要点"允许调试"弹窗）
```

## 4. 设备管理常用命令

```bash
adb devices                    # 列出所有已连接设备
adb connect <ip>:<port>        # 网络连接设备
adb disconnect                 # 断开所有网络连接
adb kill-server                # 杀掉电脑上的 adb 服务（连不上时的万能第一步）
adb start-server               # 启动 adb 服务
adb reboot                     # 重启设备
adb root                       # 获取 root 权限（工程机/车机通常支持，量产手机不行）
adb remount                    # 重新挂载系统分区为可写（root 后改系统文件用）
```

> **多台设备同时连着怎么办**：用 `-s` 指定设备，如 `adb -s 192.168.1.100:5555 shell`。否则 adb 不知道把命令发给谁，会报 `more than one device`。

## 5. 文件传输与 APP 管理

这是每天用得最多的操作：

### 传文件

```bash
# 电脑 → 设备（推）
adb push C:\test\music.mp3 /sdcard/

# 设备 → 电脑（拉），抓日志必备
adb pull /sdcard/log.txt C:\test\
adb pull /data/tombstones/ C:\test\    # 拉整个崩溃日志目录
```

### 装/卸 APP

```bash
adb install app.apk              # 安装
adb install -r app.apk           # 覆盖安装（保留数据）
adb install -t app.apk           # 安装测试包（testOnly 的 apk 必须加 -t）
adb uninstall com.example.app    # 卸载（注意：用的是包名，不是 apk 文件名）
```

> **坑**：`adb uninstall` 后面跟的是**包名**（如 `com.sgmw.navigation`），不是安装包文件名。不知道包名怎么查？见下一章 `pm list packages`。

### 查看设备上的应用

```bash
adb shell pm list packages           # 列出所有应用包名
adb shell pm list packages | grep navi   # 过滤找导航类应用
```

## 6. 进入设备 shell：adb 里藏了一台 Linux

```bash
adb shell
```

执行后你就进入了 Android 设备的命令行——**Android 底层是 Linux**，所以你在 Linux 手册里学的命令（`cd / ls / cat / ps / top / grep / find`）在这里大部分能用：

```
root@ivi:/ # ls /sdcard/
root@ivi:/ # ps -A | grep navi
root@ivi:/ # exit        # 退出回电脑终端
```

> 这就是为什么车载测试要求会 Linux：**你 adb 进车机后，面对的就是一台 Linux**。但也有区别：车机 shell 里的命令是精简版（toybox/busybox），有些参数不支持，比如 `ps` 不支持 `-ef`，要用 `ps -A`。

## 7. 踩坑记录（新手必看）

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| `adb devices` 列表为空 | 线不行（充电线没数据功能）/驱动没装/调试没开 | 换线、装驱动、检查开发者选项 |
| `unauthorized` | 设备上没点"允许 USB 调试"弹窗 | 看设备屏幕，点允许；弹窗没了就重插 |
| `offline` | adbd 卡死或网络闪断 | `adb kill-server` 后重连；不行就 `adb reboot` |
| `more than one device` | 连了多台设备 | 加 `-s <设备号>` 指定 |
| 网络 adb 连不上 | IP 不对/不在同网段/5555 没开 | `ping` 车机 IP 确认通不通；确认车机开了网络调试 |
| 网络 adb 老是掉线 | 车机 WiFi 休眠、网线接触不良 | 用网线别用 WiFi；写脚本自动重连 |
| `adb shell` 里命令提示 not found | 车机是精简 Linux，没有该命令 | 换等效命令（如用 `ps -A` 代替 `ps -ef`） |

> **万能排查三步**（记住这个顺序，能解决 90% 的连接问题）：
> ① `adb kill-server && adb start-server` ② 重新 `adb connect` ③ 还不行就重启设备 `adb reboot`。

## 8. 练习题

**练习 1**：你连上车机后敲 `adb devices`，显示 `192.168.1.100:5555 offline`，接下来怎么办？

::: details 参考答案

offline 说明电脑到设备的连接异常（adbd 卡了或网络断过）。按顺序处理：

```bash
adb kill-server
adb start-server
adb connect 192.168.1.100:5555
adb devices          # 确认变回 device
```

还不行就 `adb reboot` 重启车机，等 1~2 分钟再连。

:::

**练习 2**：同事给你发了一个 `navi_v2.3.apk`，让你装到车机上替换旧版本。装完后他想确认装的是不是 2.3 版本，怎么查？

::: details 参考答案

```bash
# 覆盖安装（保留用户数据）
adb install -r navi_v2.3.apk

# 查版本号（包名可以先用 pm list packages | grep navi 找到）
adb shell dumpsys package com.xxx.navi | grep versionName
```

:::

## 小结

- adb 是电脑 ↔ Android 设备的桥，由 client / server / adbd 三部分组成——出问题时按这三层排查
- 装 Platform Tools 加环境变量即可，`adb version` 验证
- 车机测试主流用**网络连接**：`adb connect 车机IP:5555`
- `adb devices` 的三种状态 device / offline / unauthorized 必须会看会处理
- `adb shell` 进去就是一台 Linux，Linux 命令直接复用
- 万能排查：kill-server → 重连 → reboot
