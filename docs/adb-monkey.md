# Monkey 稳定性测试与车机实战

> 车机上市前要过"稳定性大关"：连续播放音乐 72 小时不死机、反复开关导航 1000 次不崩溃。**Monkey 是最简单直接的稳定性测试工具**——让机器乱点乱按，把 APP 折腾出问题。这一章讲 Monkey 怎么用、结果怎么分析，以及车机稳定性测试的完整实战流程。

## 1. Monkey 是什么：一只乱点屏幕的猴子

Monkey 是 Android 自带的压测工具，原理简单粗暴：**向系统发送大量随机事件**（点击、滑动、按键、旋转），模拟一个"发疯的用户"。

为什么要这么做？因为人工测试点一万次不现实，而很多 bug（内存泄漏、偶发崩溃、死锁）只有在**高强度、长时间、无规律**的操作下才暴露。Monkey 就是干这个的。

```bash
# 最简单的用法：对整个系统发 1000 个随机事件
adb shell monkey 1000
```

## 2. 核心参数详解（必须会配）

```bash
adb shell monkey -p com.example.navi --throttle 500 -v -v -v 5000
```

| 参数 | 作用 | 实战建议 |
| --- | --- | --- |
| `-p <包名>` | **只折腾指定 APP**（不加会乱点到设置、其他应用） | 必加，可多个 `-p` |
| `--throttle <毫秒>` | 每个事件之间的间隔 | 500ms 左右，太快不像人操作 |
| `-v` | 日志详细程度（可叠加 3 层，最多 `-v -v -v`） | 分析问题时拉满 |
| `-s <种子>` | 随机数种子 | **复现问题必用**（见下文） |
| `--ignore-crashes` | APP 崩了继续跑 | 长稳测试加上，否则一崩就停 |
| `--ignore-timeouts` | ANR 了继续跑 | 同上 |
| `--ignore-security-exceptions` | 权限异常继续跑 | 建议加上 |
| `--pct-touch <百分比>` | 触摸事件占比 | 调事件类型分布 |
| `--pct-motion <百分比>` | 滑动事件占比 | 同上 |

**一条车机实战标准命令**：

```bash
adb shell monkey -p com.example.navi -p com.example.music \
  --throttle 500 --ignore-crashes --ignore-timeouts \
  --ignore-security-exceptions -v -v -v 100000 > C:\log\monkey.txt
```

含义：只测导航和音乐两个 APP，每 0.5 秒一个事件，崩了/卡了不停止，最详细日志，共 10 万次事件（大约跑十几个小时），日志存文件。

## 3. 关键点：用种子（seed）复现问题

Monkey 最大的痛点：随机跑出了问题，再跑一遍又没了——**因为每次随机序列不同**。

解决办法：**`-s` 种子参数**。同一个种子，随机序列完全一样：

```bash
# 第一次跑（日志开头会打印种子，比如 seed=12345）
adb shell monkey -p com.example.navi -v 5000 > run1.txt

# 日志里搜到崩溃后，用同一种子重跑，问题会原样复现
adb shell monkey -p com.example.navi -s 12345 -v 5000 > run2.txt
```

> **面试高频**：Monkey 跑出来偶发崩溃怎么复现？—— 答案就是 `-s` 种子 + 当时的 logcat。

## 4. 结果分析：Monkey 日志怎么看

Monkey 跑完（或中断），分析三步走：

### 第一步：看结尾统计

```
Events injected: 100000
:Dropped: keys=0 pointers=0 trackballs=0 flips=0
## Network stats: elapsed time=50000000ms
// Monkey finished
```

- `Events injected: 100000` = 10 万次全跑完了 → 测试通过
- 如果数字没到目标值就停了 → 中途崩了，往回找原因

### 第二步：搜崩溃和无响应

```bash
# 崩溃
grep "CRASH" monkey_log.txt
grep "FATAL EXCEPTION" logcat.txt

# ANR
grep "NOT RESPONDING" monkey_log.txt
grep "ANR in" logcat.txt
```

Monkey 日志里崩溃长这样：

```
** Monkey aborted due to error.
Events injected: 45321
** System appears to have crashed at event 45321 of 100000 using seed 12345
```

看到 `Events injected: 45321`（没到 10 万）+ `crashed at event 45321` + **seed=12345**——三件事齐了：崩了、崩在第 45321 个事件、可以用 `-s 12345` 复现。

### 第三步：提 bug

崩溃日志（logcat 的 FATAL 段）+ Monkey 日志片段 + **seed 值** + 操作时间点，打包提给开发。

## 5. 车机稳定性测试完整实战流程

Monkey 只是工具，真正的车机长稳测试是一套组合拳。以下是车企/供应商实际在跑的流程：

### 测试准备

```bash
# 1. 确认车机版本（记录被测版本，报告要写）
adb shell getprop ro.build.display.id

# 2. 清空日志，保证日志都是本次测试的
adb logcat -c

# 3. 开始抓全量日志（后台轮转，防爆盘）
adb logcat -b all -v time -r 16384 -n 8 -f /sdcard/log/monkey_log.txt
```

### 开始压测

```bash
# 4. 跑 Monkey（10 万事件 ≈ 14 小时，过夜跑）
adb shell monkey -p com.example.navi -p com.example.music \
  --throttle 500 --ignore-crashes --ignore-timeouts \
  -v -v -v 100000 > C:\log\monkey_events.txt

# 5. 同时开另一个终端，每小时采一次内存/CPU（监控资源泄漏）
adb shell dumpsys meminfo > C:\log\mem_01.txt
adb shell dumpsys cpuinfo > C:\log\cpu_01.txt
```

### 测试结束分析

```bash
# 6. 拉回日志
adb pull /sdcard/log/ C:\log\

# 7. 分析：崩溃数、ANR 数、内存趋势
grep -c "FATAL" logcat.txt          # 崩溃次数
grep -c "ANR in" logcat.txt         # ANR 次数
```

### 验收标准（各公司不同，常见参考）

| 指标 | 合格线（示例） |
| --- | --- |
| 崩溃次数 | 0 次（核心 APP） |
| ANR 次数 | 0 次 |
| 系统重启 | 0 次 |
| 内存 | 8 小时内无持续上涨（无泄漏） |
| 事件完成率 | 100% 跑完 |

> **真实场景**：车企稳定性测试一般是**多轮、多夜**连跑：白天功能测试，晚上 Monkey 压测，第二天早上分析日志提 bug。一轮新车机软件要跑几十上百个小时长稳才放行。

## 6. Monkey 之外的稳定性手段

Monkey 是"无规律乱点"，实际还常配合：

| 手段 | 干什么 | 怎么实现 |
| --- | --- | --- |
| **反复启停** | 测 APP 启动稳定性、内存泄漏 | 脚本循环 `am start` + `force-stop` |
| **场景遍历** | 按固定路径反复操作（导航→音乐→空调→返回） | input 脚本 / Appium |
| **长时间播放** | 音乐/视频连续放 8~72 小时 | 脚本 + 定时检查播放状态 |
| **反复上下电** | 点火熄火 1000 次，测开机/休眠 | 程控电源 + adb 检测开机 |
| **Monkey + 业务脚本混合** | 乱点中穿插真实业务操作 | Monkey 后台跑 + 定时业务脚本 |

## 7. 踩坑记录

| 坑 | 说明 |
| --- | --- |
| 忘加 `-p`，Monkey 乱点到系统设置 | 把蓝牙关了、WiFi 断了，adb 掉线，测试中断。**必须加 `-p`** |
| 忘加 `--ignore-crashes` | 一崩 Monkey 就退出，一夜白跑 |
| 日志没存文件 | 终端关了日志没了，无法分析。永远 `> 文件` 或 `-f` |
| 没记录 seed | 崩溃复现不了，开发没法修 |
| 车机磁盘满 | 长时间日志轮转 `-r -n` 参数没配，写满存储后系统异常 |
| adb 掉线测试中断 | 网络 adb 不稳，长稳测试建议 USB 或带自动重连的脚本 |

## 8. 面试高频问答

**Q：Monkey 是什么？你工作中怎么用？**

Android 自带的随机事件压测工具，向 APP 发送随机点击/滑动/按键，暴露偶发崩溃、ANR、内存泄漏。工作中：指定包名 + throttle 间隔 + ignore 系列参数 + 10 万级事件跑过夜，同时后台抓 logcat 全量日志，第二天分析崩溃/ANR/内存趋势。

**Q：Monkey 跑出来的偶发崩溃怎么复现？**

用 `-s` 种子参数：同一种子产生完全相同的事件序列，加 `-v` 日志找到出事的事件位置，配合 logcat 定位。

**Q：Monkey 命令中 `--throttle` 的作用？**

设置事件间隔（毫秒），让操作更接近真人节奏；太快可能导致事件丢失，也容易被 ANR 误杀。

**Q：Monkey 和 Appium 的区别？**

Monkey 是**随机**压测，不可控、用来暴露稳定性问题；Appium 是**按脚本**执行固定路径，用来做功能回归。两者互补：Monkey 找"想不到的问题"，Appium 验证"已知的功能"。

**Q：长稳测试怎么判断内存泄漏？**

定时 `dumpsys meminfo` 采样 TOTAL Pss，8 小时画成曲线，持续上涨不回落即泄漏；还可以看 logcat 里 `lowmemorykiller` 是否频繁杀进程。

## 9. 练习题

**练习 1**：写一条 Monkey 命令：只测试音乐 APP，事件间隔 300ms，崩溃和 ANR 都不停止，跑 5 万事件，日志存到电脑，并保证出问题可复现。

::: details 参考答案

```bash
adb shell monkey -p com.example.music --throttle 300 \
  --ignore-crashes --ignore-timeouts \
  -s 8888 -v -v -v 50000 > C:\log\monkey_music.txt
```

`-s 8888` 固定种子保证可复现（实际使用时先跑一遍从日志里取种子）。

:::

**练习 2**：Monkey 日志结尾是 `Events injected: 23456`（目标是 50000），没有 `Monkey finished`，说明什么？接下来做什么？

::: details 参考答案

说明 Monkey 在第 23456 个事件附近中断了，大概率是 APP 崩溃或系统异常。接下来：

1. 往回翻 Monkey 日志，找 `CRASH` / `NOT RESPONDING` 关键字，记下 **seed 值**
2. 查同时段的 logcat：`grep "FATAL\|ANR in" logcat.txt`，定位崩溃的 APP 和异常类型
3. 用同一种子重跑确认能复现：`-s <seed>`
4. 整理崩溃日志 + seed + 时间点，提 bug

:::

## 小结

- Monkey = 随机事件压测，暴露偶发崩溃/ANR/泄漏，**必须加 `-p` 限定包名**
- 标准命令：`-p` + `--throttle` + `--ignore-crashes/timeouts` + `-v -v -v` + 事件数 + 存文件
- **`-s` 种子是复现偶发问题的唯一办法**，提 bug 必须附上
- 完整长稳流程：记录版本 → 清日志 → 后台轮转抓全量 → Monkey 过夜 → 定时采内存 → 分析崩溃/ANR/内存趋势
- Monkey 管"想不到的问题"，Appium 管"已知功能回归"，两者互补
