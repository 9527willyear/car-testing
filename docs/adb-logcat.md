# logcat 详解：车机日志抓取

> 车机黑屏了、APP 闪退了、功能没响应了——**第一反应永远是抓 logcat**。logcat 是 Android 系统的日志输出通道，车机测试工程师每天 80% 的排查工作都在和 logcat 打交道。这一章把 logcat 讲到你能独立定位问题为止。

## 1. logcat 是什么：Android 的"黑匣子"

Android 系统里，内核、系统服务、每个 APP 都在不停地往日志缓冲区写日志，`adb logcat` 就是把这些日志读出来的命令。

一条典型日志长这样：

```
05-12 14:23:01.235  1234  5678 E AndroidRuntime: FATAL EXCEPTION: main
│                  │     │     │ │
│                  │     │     │ └─ Tag：谁写的日志（一般写日志时自己起的名字）
│                  │     │     └─ 级别：E=Error
│                  │     └─ TID：线程ID
│                  └─ PID：进程ID
└─ 时间戳
```

## 2. 日志级别：V D I W E 五个等级

从啰嗦到严重，共五级（面试必问）：

| 级别 | 全称 | 含义 | 谁会用 |
| --- | --- | --- | --- |
| V | Verbose | 最详细的流水账 | 开发调试时 |
| D | Debug | 调试信息 | 开发调试时 |
| I | Info | 普通信息（如"APP启动了"） | 正常运行记录 |
| W | Warning | 警告（不致命但可疑） | 潜在问题 |
| E | Error | 错误（出问题了就找它） | **测试重点盯这个** |
| F | Fatal | 致命错误（APP 崩溃） | 崩溃时输出 |

**记忆法**：**V**ery、**D**ebug、**I**nfo、**W**arn、**E**rror —— 按严重程度排，查问题从 E 开始看。

## 3. 四大缓冲区：日志不只一种

Android 的日志分四个"桶"装（buffer），用 `-b` 指定：

| Buffer | 内容 | 使用场景 |
| --- | --- | --- |
| `main` | 应用层日志（默认看这个） | APP 崩溃、业务日志 |
| `system` | 系统服务日志 | 系统卡死、服务异常 |
| `crash` | 崩溃专用日志 | **APP 闪退直接看这个** |
| `radio` | 通信相关 | 蓝牙/电话/网络问题（车机少用） |
| `events` | 系统事件 | 界面切换事件等 |
| `all` | 全部 | 不知道看哪个就抓全部 |

```bash
adb logcat -b main       # 只看应用日志
adb logcat -b crash      # 只看崩溃日志
adb logcat -b all        # 全抓（最保险，提 bug 附这种）
```

> **实战建议**：发现车机出问题的瞬间，**立刻抓全量日志** `adb logcat -b all`，因为缓冲区是环形的，写满就覆盖旧的，过几分钟崩溃现场就被冲没了。

## 4. 最常用用法（按频率排序）

```bash
# ① 抓全量日志存到文件（最常用，提 bug 就附这个）
adb logcat -b all -v time > C:\log\logcat.txt

# ② 实时看日志（滚动输出，Ctrl+C 停止）
adb logcat

# ③ 带时间戳（排查时序问题必加，能和其他日志对齐时间）
adb logcat -v time

# ④ 只看错误（快速扫一眼有没有异常）
adb logcat *:E

# ⑤ 按关键字过滤（查崩溃）
adb logcat | grep "FATAL"
adb logcat | grep -i "exception"

# ⑥ 只看某个 APP 的日志（按包名对应的 PID 过滤）
adb shell pidof com.example.navi        # 先拿 PID，比如 5678
adb logcat --pid=5678

# ⑦ 清空缓冲区（测试前清一次，之后抓的日志都是本次操作产生的）
adb logcat -c
```

> **`-v time` 为什么重要**：不带时间戳的日志没法和 CANoe 报文、视频记录对时间。车载测试提 bug 经常要回答"问题发生在几点几分"，**养成永远加 `-v time` 的习惯**。

### 标准测试流程（记住这套动作）

```bash
adb logcat -c                              # 1. 清空旧日志
# （在车机上操作，复现问题）
adb logcat -b all -v time > bug_log.txt    # 2. 问题出现后立刻抓全量
# 3. 在 bug_log.txt 里搜 FATAL / Exception / ANR 定位
```

## 5. 实战：三种典型问题的日志长什么样

### ① APP 崩溃（闪退）—— 搜 FATAL

```
05-12 14:23:01.235  5678  5678 E AndroidRuntime: FATAL EXCEPTION: main
05-12 14:23:01.235  5678  5678 E AndroidRuntime: Process: com.example.navi, PID: 5678
05-12 14:23:01.236  5678  5678 E AndroidRuntime: java.lang.NullPointerException:
05-12 14:23:01.236  5678  5678 E AndroidRuntime:  at com.example.navi.MapActivity.onCreate(MapActivity.java:128)
```

**怎么看**：第一行告诉你崩的是哪个 APP（`com.example.navi`）；`NullPointerException` 是崩溃原因（空指针）；最后一行 `MapActivity.java:128` 是**崩在代码哪一行**——提 bug 时把这段贴给开发，开发会感谢你。

### ② ANR（应用无响应，界面卡死）—— 搜 ANR

车机上点了一个按钮，界面卡住 5 秒以上，系统弹"应用无响应"：

```
05-12 14:25:33.100  1234  1290 E ActivityManager: ANR in com.example.music
05-12 14:25:33.100  1234  1290 E ActivityManager: Reason: Input dispatching timed out
```

**怎么看**：ANR = 主线程被卡住超过 5 秒（输入超时）或 10 秒（广播超时）。常见原因：主线程做了耗时操作（读写文件、网络请求）。更详细的堆栈在 `/data/anr/traces.txt`，用 `adb pull /data/anr/ C:\log\` 拉下来。

### ③ 系统级崩溃（native crash）—— tombstone

如果是底层 C/C++ 崩溃（车机常见问题，比如地图引擎、音频服务崩溃），logcat 里只有一行 `signal 11 (SIGSEGV)`，详细日志在 **tombstone 文件**里：

```bash
adb pull /data/tombstones/ C:\log\    # 需要 root 权限
```

> **提 bug 规范（车企通用）**：logcat 全量日志 + 问题发生时间点 + 操作步骤 + 截图/视频。有 tombstone 或 traces.txt 一并附上。开发拿到就能定位，不用再来回问你要。

## 6. 长时间稳定性测试的日志策略

车机要跑 8 小时、72 小时稳定性测试，日志量巨大，不能裸跑：

```bash
# 按文件大小切分：每 16MB 存一个文件，最多保留 4 个（防止把磁盘写满）
adb logcat -b all -v time -r 16384 -n 4 -f /sdcard/log/logcat.txt

# 测试结束后拉回电脑
adb pull /sdcard/log/ C:\log\
```

参数说明：`-r 16384` 每 16384KB（16MB）轮转一次，`-n 4` 最多 4 个文件，`-f` 输出到设备文件。

> **坑**：`-f` 写到设备存储，长时间测试前确认 `/sdcard` 剩余空间够不够；跑完及时 pull 走并清理。

## 7. 常用过滤关键字清单（背下来）

排查时按这些关键字搜，命中率最高：

| 关键字 | 找什么 |
| --- | --- |
| `FATAL` | APP 崩溃 |
| `ANR in` | 应用无响应 |
| `Exception` / `Error` | 各类异常 |
| `SIGSEGV` / `signal 11` | native 崩溃（去拉 tombstone） |
| `OutOfMemory` / `OOM` | 内存溢出 |
| `lowmemorykiller` / `lmk` | 系统因内存不足杀进程（APP"莫名被杀"就是它干的） |
| `Watchdog` | 系统服务卡死，可能导致重启 |
| `boot` | 开关机相关日志（分析开机慢） |

## 8. 面试高频问答

**Q：logcat 的日志级别有哪些？**

V/D/I/W/E（Verbose/Debug/Info/Warning/Error），严重程度递增，查问题主要看 E 和 FATAL。

**Q：APP 崩溃了你怎么抓日志？**

标准流程：`adb logcat -c` 清空 → 复现问题 → 立刻 `adb logcat -b all -v time` 抓全量 → 搜 `FATAL EXCEPTION` 找到崩溃的 APP、异常类型、代码行号。如果是 native 崩溃，再 `adb pull /data/tombstones/`。

**Q：ANR 是什么？怎么分析？**

ANR = Application Not Responding，主线程被阻塞（输入事件 5 秒、广播 10 秒、服务 20 秒无响应）。logcat 搜 `ANR in`，详细堆栈拉 `/data/anr/traces.txt`，看主线程卡在哪行代码。

**Q：logcat 为什么要加 `-v time`？**

带时间戳才能和其他日志（CANoe 报文、测试视频）对齐时间点，提 bug 时能准确说"问题发生在 14:23:01"。

**Q：长时间测试怎么抓日志防止爆盘？**

用 `-r <大小> -n <份数> -f <路径>` 轮转写文件到设备，测试完 pull 回来。

## 9. 练习题

**练习 1**：路测回来同事说"下午 3 点左右导航闪退过一次"，设备里有全天日志。你怎么定位？

::: details 参考答案

```bash
# 在日志里先搜崩溃点
grep "FATAL EXCEPTION" fullday_log.txt
# 找到后看该段日志的时间戳，确认是不是 15:00 左右
# 往上看几行：确认包名、异常类型、代码行号
# 顺便看崩溃前的 W/E 级别日志，找诱因
```

:::

**练习 2**：稳定性测试中，音乐 APP 播放 6 小时后"自己退出了"，logcat 里没有 FATAL，可能是什么原因？怎么验证？

::: details 参考答案

很可能是内存不足被系统杀了（Low Memory Killer），不是 APP 自己崩的，所以没有 FATAL。验证：

```bash
grep -i "lowmemorykiller\|lmk" logcat.txt
```

如果看到类似 `lowmemorykiller: Killing 'com.example.music' ... oom_adj` 的记录，就是内存不足被杀。进一步用 `adb shell dumpsys meminfo` 分析是谁吃光了内存（可能是别的 APP 泄漏）。

:::

## 小结

- logcat 是排查车机问题的第一工具：**出问题瞬间立刻抓全量**（`-b all`），缓冲区会被覆盖
- 级别 V/D/I/W/E，查问题盯 E 和 FATAL；四大 buffer 中 main 看应用、crash 看崩溃
- 标准流程：`logcat -c` 清空 → 复现 → `-b all -v time` 抓全量 → 搜关键字
- 崩溃搜 `FATAL`，卡死搜 `ANR`，"莫名被杀"搜 `lowmemorykiller`
- 永远加 `-v time`，提 bug 附全量日志 + 时间点 + 操作步骤
