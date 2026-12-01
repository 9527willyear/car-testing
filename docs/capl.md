# CAPL 脚本编程

> CAPL（CAN Access Programming Language）是 CANoe 内置的脚本语言，类似简化版 C。会 CAPL 才能把重复操作自动化，是"手动测试员"和"自动化工程师"的分水岭。

## 1. CAPL 是什么：给 CANoe 写的"小程序"

CAPL 的思维方式和常见编程语言不太一样：**事件驱动**。不是"从上往下执行"，而是"发生某件事时执行某段代码"：

```capl
on message 0x123        // 当收到 ID 为 0x123 的报文时
{
  write("收到 DoorStatus 报文");
}
```

> **类比**：像手机的通知响应 —— "收到微信时振动"。CAPL 就是"收到某报文时做某事"。

## 2. 事件类型：什么时候触发

CAPL 的核心是各种 `on` 事件块：

| 事件 | 写法 | 触发时机 |
| --- | --- | --- |
| 收到某报文 | `on message 0x123` 或 `on message DoorStatus` | 该 ID 报文到达时 |
| 收到任意报文 | `on message *` | 每条报文都触发 |
| 按键 | `on key 'a'` | 按下键盘 a 时 |
| 定时器 | `on timer myTimer` | 定时器到时触发 |
| 测量开始/结束 | `on start` / `on stopMeasure` | 点 ▶ Start 时 / Stop 时 |
| 信号变化 | `on signal_update VehicleSpeed` | 某信号值更新时 |

## 3. 变量和语法：像 C 但更简单

```capl
variables
{
  int count = 0;              // 整型
  float speed;                // 浮点
  message 0x456 msg;          // 报文类型变量（CAPL 特有）
  msTimer t1;                 // 毫秒定时器
}

on start
{
  write("测量开始了");
  setTimer(t1, 1000);         // 启动定时器，1000ms 后触发 on timer
}
```

**常用类型**：`int`、`float`、`byte`、`dword`、`message`、`msTimer`。没有指针、没有复杂数据结构，比 C 简单得多。

## 4. 发送报文：output()

```capl
on key 'a'
{
  message 0x123 msg;          // 声明一条报文
  msg.dlc = 8;                // 长度 8 字节
  msg.byte(0) = 0x05;         // 第 1 字节
  msg.byte(1) = 0xE8;         // 第 2 字节
  msg.byte(2) = 0x03;
  output(msg);                // 发送到总线
  write("已发送按键报文");
}
```

按 a 键就发出一条 `0x123  05 E8 03 ...` 的报文。Trace 里会看到 Tx 记录。

### 用信号名赋值（加载 DBC 后更清晰）

```capl
on key 'b'
{
  message DoorStatus msg;
  msg.DoorLockStatus = 1;     // 用信号名赋值，自动按 DBC 打包
  msg.VehicleSpeed = 50;      // 自动按 0.1 因子换算成原始值 500
  output(msg);
}
```

> 加载 DBC 后直接用信号名赋值，CANoe 自动做"物理值 → 原始值"换算，不用手算 bit。这是 DBC 的又一个实际好处。

## 5. 读取信号：读报文里的值

```capl
on message DoorStatus
{
  // 读取报文里的信号值（已自动换算）
  int speed = this.VehicleSpeed;
  write("当前车速: %d km/h", speed);
  
  if (speed > 80)
    write("⚠️ 车速过快！");
}
```

`this` 表示当前收到的这条报文，`this.信号名` 读取信号值。

## 6. 定时器：周期性任务

```capl
variables
{
  msTimer heartBeat;
  int count = 0;
}

on start
{
  setTimer(heartBeat, 1000);    // 1 秒后触发
}

on timer heartBeat
{
  count++;
  write("第 %d 次心跳", count);
  setTimer(heartBeat, 1000);    // 重新启动，实现每秒循环
}
```

> **用途**：周期性发报文（模拟心跳）、定时检查信号、超时判断（"5 秒内没收到响应判失败"）。

## 7. 实战案例 1：验证报文周期

验证 DoorStatus（0x123）是否每 100ms 发一次：

```capl
variables
{
  msTimer watchdog;
  double lastTime = 0;
  int errorCount = 0;
}

on message 0x123
{
  if (lastTime > 0)
  {
    double gap = timeNow() - lastTime;    // 与上一条的时间差
    if (gap < 98000 || gap > 102000)      // 允许 98~102ms（单位是 10ns）
    {
      errorCount++;
      write("周期异常: %.1f ms", gap / 100000.0);
    }
  }
  lastTime = timeNow();
}

on stopMeasure
{
  write("共发现 %d 次周期异常", errorCount);
}
```

> `timeNow()` 返回当前时间，单位是 10 纳秒（100000 = 1ms），注意单位换算。这是网络测试的典型用例。

## 8. 实战案例 2：按键模拟完整测试

模拟"按键 → 验证 ECU 响应"的自动化用例：

```capl
variables
{
  msTimer checkTimer;
  int responseReceived = 0;
}

on key 't'                          // 按 t 执行测试
{
  responseReceived = 0;
  
  // 1. 发送"车窗按键"报文
  message WindowBtn msg;
  msg.ButtonPressed = 1;
  output(msg);
  write("已模拟按键，等待响应...");
  
  // 2. 启动 2 秒超时定时器
  setTimer(checkTimer, 2000);
}

on message WindowControl            // 被测 ECU 的响应报文
{
  if (this.WindowPosition == 0)     // 0 = 下降到位
  {
    responseReceived = 1;
    write("✅ 测试通过：车窗已下降");
  }
}

on timer checkTimer                 // 2 秒超时检查
{
  if (responseReceived == 0)
    write("❌ 测试失败：2 秒内未收到正确响应");
}
```

> **这个模式就是自动化测试的雏形**：发激励 → 等响应 → 超时判失败。批量写几十个这样的用例，一晚上自动跑完，这就是 CAPL 自动化的价值。

## 9. 常用函数速查

| 函数 | 作用 |
| --- | --- |
| `write("...")` | 输出日志到 Write 窗口 |
| `output(msg)` | 发送报文 |
| `setTimer(t, ms)` | 启动定时器 |
| `cancelTimer(t)` | 取消定时器 |
| `timeNow()` | 当前时间（单位 10ns） |
| `testWaitForMessage(id, timeout)` | 等待某报文（测试函数） |
| `testWaitForSignalMatch(...)` | 等待信号达到某值 |
| `absTimeToNs()` | 时间单位换算 |

## 10. CAPL 诊断编程：发 UDS 请求验证响应

诊断方向的核心实操：用 CAPL 发诊断请求（比如读 VIN、读 DTC）、验证 ECU 的响应。CAPL 有专门的**诊断对象** `diagRequest` 和 `diagResponse`。

### 诊断对象和基本用法

```capl
variables
{
  diagRequest  req;      // 诊断请求对象
  diagResponse resp;     // 诊断响应对象
  msTimer      timeout;
  int          respReceived = 0;
}

on key 'r'                        // 按 r 读 VIN
{
  // 构造请求：0x22 读 DID F190（VIN）
  diagSetParameter(req, "F190_Read", "");    // 设置参数（按诊断描述）
  req.byte(0) = 0x22;
  req.byte(1) = 0xF1;
  req.byte(2) = 0x90;
  respReceived = 0;
  
  diagSendRequest(req);            // 发送诊断请求
  write("已发送读 VIN 请求");
  setTimer(timeout, 2000);         // 2 秒超时
}

// 收到诊断响应时触发
diagResponse *
{
  respReceived = 1;
  if (this.byte(0) == 0x62)        // 正响应（0x22+0x40）
    write("✅ 读到 VIN，正响应");
  else if (this.byte(0) == 0x7F)   // 负响应
    write("❌ 负响应，NRC=0x%02X", this.byte(2));
}

on timer timeout                  // 超时检查
{
  if (respReceived == 0)
    write("❌ 超时：2 秒内未收到诊断响应");
}
```

> **关键点**：`diagRequest` 构造请求、`diagSendRequest` 发送、`diagResponse *` 事件接收响应。验证逻辑就是 UDS 章的规则（正响应 = SID+0x40、负响应 0x7F+NRC）。

### 用测试函数等待响应（更规范）

测试场景有专用的等待函数，比定时器更简洁：

```capl
on key 't'                          // 按 t 执行诊断测试
{
  diagSendRequest(req);
  
  // 等待诊断响应，最多 2 秒
  if (testWaitForDiagResponse(resp, 2000) == 1)
  {
    if (resp.byte(0) == 0x62)
      write("✅ 测试通过：正响应");
    else
      write("❌ 测试失败：收到负响应 NRC=0x%02X", resp.byte(2));
  }
  else
    write("❌ 测试失败：超时未响应");
}
```

> **testWaitForDiagResponse**：阻塞等待诊断响应，返回 1=收到，0=超时。这是写诊断用例的标准方式。

### 常用诊断函数速查

| 函数 | 作用 |
| --- | --- |
| `diagSendRequest(req)` | 发送诊断请求 |
| `diagSetParameter(req, name, val)` | 设置请求参数 |
| `diagResponse *` | 诊断响应事件 |
| `testWaitForDiagResponse(resp, ms)` | 等待诊断响应（超时） |
| `diagGetRespError()` | 获取响应错误码 |

## 11. 练习题

**练习 1**：写 CAPL 代码，按 's' 键发送 ID 0x100、数据为 `01 02 03 04` 的报文。

<details><summary>参考答案</summary>

```capl
on key 's'
{
  message 0x100 msg;
  msg.dlc = 4;
  msg.byte(0) = 0x01;
  msg.byte(1) = 0x02;
  msg.byte(2) = 0x03;
  msg.byte(3) = 0x04;
  output(msg);
}
```

</details>

**练习 2**：写代码统计收到的 0x123 报文数量，按 'c' 打印统计结果。

<details><summary>参考答案</summary>

```capl
variables
{
  int cnt = 0;
}

on message 0x123
{
  cnt++;
}

on key 'c'
{
  write("共收到 %d 条 0x123 报文", cnt);
}
```

</details>

## 小结

- CAPL 是**事件驱动**的脚本语言：`on message/key/timer` 触发代码块
- 核心动作：`output()` 发报文、`this.信号名` 读信号、`setTimer` 定时
- 加载 DBC 后用信号名赋值/读取，自动换算，不用手算 bit
- 自动化模式：发激励 → 等响应 → 超时判失败
- **诊断编程**：`diagRequest` 构造 UDS 请求、`diagResponse *` 接收响应、`testWaitForDiagResponse` 等待验证
- 会 CAPL = 能写自动化用例 + 诊断自动化，是车载测试进阶的关键技能
