# 车机测试（IVI）

> 车机（中控屏）测试是需求量最大的车载测试方向之一。车机本质是一台跑 Android/QNX 的平板，所以 **adb、APP 测试技能直接复用**。这一章讲车机测什么、怎么测。

## 1. 车机是什么：车上的"平板电脑"

**IVI（In-Vehicle Infotainment，车载信息娱乐系统）**就是中控那块屏，功能包括：

- **基础**：收音机、蓝牙音乐、倒车影像
- **智能**：导航、语音助手、在线音乐/视频
- **互联**：CarPlay、CarLife、手机投屏
- **系统**：空调控制、车辆设置、OTA 升级界面

**操作系统**：新车型基本跑 **Android**（或 Android 定制的 Automotive OS），部分高端用 QNX。所以车机测试 ≈ **Android APP 测试 + 车载特性测试**。

> **好消息**：你会的 adb、APP 自动化（Appium）在车机上完全通用，这是互联网测试转车载最容易的方向。

## 2. 车机测试的两大块

### ① 系统/APP 测试（占大头）

就是测车机上的界面和 APP，和测手机 APP 类似：

| 测试点 | 例子 |
| --- | --- |
| 功能 | 导航能搜地址、音乐能播放、蓝牙能连 |
| 界面 | 分辨率适配、夜间模式、多语言 |
| 性能 | 开机时间、APP 启动速度、卡顿、内存占用 |
| 稳定性 | 长时间运行不死机、反复操作不崩溃 |
| 兼容性 | 不同手机连蓝牙、CarPlay 兼容 |

### ② 车载特性测试（车机特有）

这是和普通平板测试的区别：

| 测试点 | 例子 |
| --- | --- |
| **车辆信号联动** | 车速变化时导航更新、倒车时自动切倒车影像、车速过快时禁止视频播放（法规） |
| **总线交互** | 车机通过 CAN 读取车速、电量并显示；车机设置通过 CAN 发给 ECU |
| **电源模式** | 熄火后自动休眠、点火后自动唤醒、ACC 模式能用但不能看视频 |
| **方向盘按键** | 音量、切歌按键联动车机 |
| **仪表联动** | 中控导航信息同步显示到仪表 |

> **车载特性是重点**：车速、电源这些信号来自 CAN 总线，测试时要结合 CANoe 监控车机的总线交互是否正确。

## 3. adb 操作车机：和测手机一样

车机是 Android 系统，用 adb 连接（USB 或 WiFi 调试）：

```bash
# 连接车机（一般是 WiFi 调试，输入车机 IP）
adb connect 192.168.1.100:5555

# 查看设备
adb devices

# 安装/卸载 APP
adb install app.apk
adb uninstall com.example.app

# 查看日志（排查崩溃）
adb logcat | grep "关键字"

# 模拟按键/触摸（自动化测试）
adb shell input tap 500 500        # 点击坐标
adb shell input swipe 300 500 300 200  # 滑动

# 截图
adb shell screencap /sdcard/a.png
adb pull /sdcard/a.png

# 查看 CPU/内存占用
adb shell top
adb shell dumpsys meminfo
```

> **全套 adb 技能直接复用**，不用重新学。车机测试工程师每天 adb logcat 看日志是基本操作。

## 4. Appium 自动化车机：自动化测试首选

车机是 Android，**Appium 直接能用**（和测手机 App 一模一样）：

```python
from appium import webdriver
from appium.options.android import UiAutomator2Options

caps = {
    "platformName": "Android",
    "appium:deviceName": "192.168.1.100:5555",    # 车机 adb 地址
    "appium:appPackage": "com.example.carlauncher",
    "appium:appActivity": ".MainActivity",
    "appium:automationName": "UiAutomator2"
}

driver = webdriver.Remote("http://127.0.0.1:4723",
                          options=UiAutomator2Options().load_capabilities(caps))

# 找到"设置"按钮点击（和测手机一模一样）
driver.find_element(AppiumBy.XPATH, "//*[@text='设置']").click()
```

> **技能零成本复用**：APP 自动化那一章的内容（Appium 环境、元素定位、手势）在车机上完全适用。会 Appium 的人做车机自动化是巨大优势。

## 5. 车机与 CAN 的交互测试：车载特有的重点

车机不是孤立的平板，它要读车辆信号、控制车辆功能。典型测试场景：

### 场景 1：车机显示车速

```
流程：CANoe 模拟发送车速信号 → 车机仪表/导航界面显示车速
验证：显示值 = CAN 信号值（比如发 100 km/h，界面显示 100）
```

### 场景 2：车速过快禁止视频

```
法规要求：车速 > 15 km/h 时禁止播放视频（防止分心驾驶）
流程：CANoe 发车速 20 km/h → 车机打开视频 APP → 验证提示"行驶中禁止观看"或自动退出
```

### 场景 3：车机设置同步到 ECU

```
流程：车机设置里把"大灯模式"改成自动 → 观察 CAN 总线
验证：Trace 里车机发出"大灯模式=自动"的报文，BCM 收到执行
```

> **这就是车机测试的"车载味"**：用 CANoe 模拟车辆信号，验证车机响应；观察车机发出的 CAN 报文，验证控制指令。**需要同时会 Android 测试 + CAN 测试**。

## 6. 车机性能测试要点

车机性能直接影响用户体验，常见测试点：

| 指标 | 目标 | 测试方法 |
| --- | --- | --- |
| 开机时间 | < 15 秒（从点火到可操作） | adb 记录启动时间戳 |
| APP 启动速度 | < 3 秒 | Appium 计时 |
| 帧率 | > 30fps（流畅） | adb shell dumpsys gfxinfo |
| 内存占用 | 不泄漏（长时间运行不增长） | adb shell dumpsys meminfo 长时间监控 |
| CPU 负载 | < 70%（正常操作） | adb shell top 监控 |
| 温度 | 长时间运行不过热 | 实车/温箱监控 |

> **性能测试的关键是"长时间"**：跑 8 小时音乐播放、反复进出导航 1000 次，看是否卡顿、死机、内存泄漏。这类"稳定性测试"用自动化脚本跑。

## 7. 车机互联测试：CarPlay/CarLife

手机互联是车机高频功能，测试要点：

| 测试点 | 例子 |
| --- | --- |
| 连接 | iPhone 插线连 CarPlay 成功；无线 CarPlay 连接 |
| 功能 | 导航、电话、音乐、Siri 在车机上正常用 |
| 兼容性 | 不同品牌手机（华为/小米/苹果）连接正常 |
| 断开恢复 | 拔线后再插能自动重连 |
| 稳定性 | 长时间使用不闪退、不卡顿 |

> 互联测试就是"换各种手机反复连反复用"，自动化难度大，以手动 + 部分 Appium 为主。

## 8. 车机测试的常见坑

| 坑 | 原因 | 排查 |
| --- | --- | --- |
| 车机黑屏/死机 | 内存泄漏、CPU 过载、软件 bug | adb logcat 看崩溃日志、监控内存 |
| 车速显示不对 | CAN 信号解析错误 | CANoe 看 Trace 确认原始信号 |
| 蓝牙连不上 | 兼容性、配对问题 | 换手机试、看蓝牙日志 |
| 视频在行驶中还能播 | 车速信号联动失效 | 检查车速信号是否到达车机 |
| adb 连不上车机 | 网络/IP 问题、调试未开启 | 确认车机 IP、开启 adb 调试 |

## 9. 面试高频问答

**Q：车机测试和普通 APP 测试的区别？**

车机要测"车载特性"：和 CAN 总线的交互（车速联动、电源模式、方向盘按键）、法规要求（行驶中禁止视频）、车辆信号显示。APP 部分（界面、功能）和普通测试一样。

**Q：怎么自动化车机测试？**

车机是 Android，用 adb 操作 + Appium 自动化，和测手机 APP 一模一样。结合 CANoe 模拟车辆信号做联动测试。

**Q：车机性能测试测什么？**

开机时间、APP 启动速度、帧率、内存泄漏（长时间监控）、CPU 负载、温度。重点是长时间稳定性（8 小时音乐、1000 次反复操作）。

**Q：adb 在车机测试里干什么？**

连接车机、安装 APP、看日志（logcat 排崩溃）、模拟操作（input tap）、截图、监控性能（top/meminfo）。和测手机一样。

## 10. 练习题

**练习 1**：车机在黑屏死机了，用 adb 怎么排查？

<details><summary>参考答案</summary>

```bash
adb logcat          # 看完整日志，找崩溃/异常关键字
adb shell dumpsys meminfo   # 看内存占用（是否泄漏）
adb shell top       # 看 CPU 负载（是否过载）
```

根据日志定位是软件崩溃、内存耗尽还是 CPU 过载。

</details>

**练习 2**：设计一条"车速联动"测试用例：验证车速超过 15km/h 时视频禁止播放。

<details><summary>参考答案</summary>

前置：车机视频 APP 打开，CANoe 连接就绪
步骤：①CANoe 发车速 10km/h，打开视频，验证正常播放 ②CANoe 发车速 20km/h，验证视频暂停并提示"行驶中禁止观看" ③车速降回 10km/h，验证可恢复播放
预期：车速>15km/h 时视频被禁止，符合法规

</details>

## 小结

- 车机 = 跑 Android/QNX 的平板，adb 和 Appium 技能直接复用
- 测试两大块：系统/APP 测试（同手机）+ **车载特性测试**（CAN 联动、电源、法规）
- 车载特性是核心：车速信号联动、行驶中禁视频、车机控制 ECU
- 性能测试重点是长时间稳定性（内存泄漏、卡顿、死机）
- 会 Android 测试 + CAN 测试，车机方向是最易切入的车载岗位
