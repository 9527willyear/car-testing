# Python 自动化车载测试

> CAPL 是 CANoe 内置的脚本，但你也可以用 **Python + python-can 库**做车载自动化测试 —— 配合 pytest 框架，和互联网接口自动化的思路完全打通。这一章把你已有的 Python 技能迁移到车载场景。

## 1. python-can：Python 界的 CAN 收发器

[python-can](https://python-can.readthedocs.io/) 是开源库，支持多种 CAN 硬件（PCAN、周立功、Kvaser、SocketCAN、虚拟总线），让你用 Python 收发 CAN 报文。

```bash
pip install python-can
```

**学习阶段没有硬件也能练**：python-can 提供**虚拟总线（virtual bus）**，软件内模拟总线，不用买 CAN 盒。

## 2. 收发报文的最小例子

```python
import can

# 创建总线（学习用虚拟总线；真实硬件改成 interface="pcan" 等）
bus = can.interface.Bus(channel="test", interface="virtual")

# 发报文
msg = can.Message(arbitration_id=0x123,
                  data=[0x05, 0xE8, 0x03, 0, 0, 0, 0, 0],
                  is_extended_id=False)
bus.send(msg)
print("已发送:", msg)

# 收报文（阻塞等待，超时 1 秒）
recv = bus.recv(timeout=1.0)
if recv:
    print(f"收到: ID={hex(recv.arbitration_id)} 数据={recv.data}")

bus.shutdown()
```

> `arbitration_id` 就是报文 ID，`data` 是数据区字节列表。和 CAPL 的 `output()` 对应。

## 3. 真实硬件怎么连

不同品牌的 CAN 盒配置不同接口：

```python
# PEAK（PCAN-USB）
bus = can.interface.Bus(interface="pcan", channel="PCAN_USBBUS1", bitrate=500000)

# 周立功（ZLGCAN）
bus = can.interface.Bus(interface="zlg", channel="0", bitrate=500000)

# Linux SocketCAN（树莓派/Linux 车载环境）
bus = can.interface.Bus(interface="socketcan", channel="can0")
```

> 真实硬件还要装对应驱动，具体看 python-can 文档。学习用 virtual 足够。

## 4. 手工解析信号（没有 DBC 时）

用位运算从报文数据里提取信号，对应 DBC 章学的手工解析：

```python
def parse_speed(data):
    """VehicleSpeed: 起始位8, 长度16, Intel小端, 因子0.1"""
    raw = data[1] | (data[2] << 8)      # Intel 小端拼 16 位
    return raw * 0.1                     # 换算物理值

def parse_door_lock(data):
    """DoorLockStatus: 起始位0, 长度2"""
    return data[0] & 0b11                # 取最低 2 位

# 使用
data = bytes([0x05, 0xE8, 0x03, 0, 0, 0, 0, 0])
print("车速:", parse_speed(data))          # 100.0 km/h
print("门锁状态:", parse_door_lock(data))  # 1
```

> **位运算技巧**：`data[0] & 0b11` 取低 2 位；`data[0] >> 2 & 0b11` 取第 2~3 位。配合 DBC 的起始位/长度。

## 5. 用 cantools 库自动解析 DBC（推荐）

手工解析容易错，`cantools` 库可以直接加载 DBC 文件自动解析：

```bash
pip install cantools
```

```python
import cantools

# 加载 DBC
db = cantools.database.load_file("my_car.dbc")

# 解码：报文原始数据 → 信号物理值
data = bytes([0x05, 0xE8, 0x03, 0, 0, 0, 0, 0])
signals = db.decode_message(0x123, data)
print(signals)    # {'DoorLockStatus': 1, 'DoorOpenStatus': 1, 'VehicleSpeed': 100.0}

# 编码：信号物理值 → 报文原始数据（发报文前打包）
packed = db.encode_message(0x123, {'DoorLockStatus': 1, 'VehicleSpeed': 50.0})
print(packed)     # bytes([...]) — 自动按因子换算好
```

> **这就是 DBC 在代码里的应用**：`decode` 解析收到的报文，`encode` 打包要发的报文，不用手算 bit 和换算因子，比手工解析可靠得多。

## 6. 结合 pytest：写车载自动化用例

把 CAPL 的"发激励 → 等响应 → 断言"模式用 pytest 实现：

```python
import can
import cantools
import pytest

@pytest.fixture(scope="module")
def bus():
    b = can.interface.Bus(channel="test", interface="virtual")
    yield b
    b.shutdown()

@pytest.fixture(scope="module")
def db():
    return cantools.database.load_file("my_car.dbc")

def test_door_lock_response(bus, db):
    """用例：发送车门按键，验证 ECU 响应车门上锁"""
    # 1. 发激励：模拟按键
    cmd = db.encode_message(0x100, {"ButtonPressed": 1})
    bus.send(can.Message(arbitration_id=0x100, data=cmd))
    
    # 2. 等响应（最多 2 秒）
    resp = bus.recv(timeout=2.0)
    assert resp is not None, "2 秒内未收到响应"
    assert resp.arbitration_id == 0x123, "响应 ID 不对"
    
    # 3. 断言信号值
    signals = db.decode_message(resp.arbitration_id, resp.data)
    assert signals["DoorLockStatus"] == 1, "门锁未上锁"
    print("✅ 测试通过：车门已上锁")

def test_speed_signal_range(bus, db):
    """用例：车速信号在合理范围内"""
    resp = bus.recv(timeout=1.0)
    signals = db.decode_message(resp.arbitration_id, resp.data)
    assert 0 <= signals["VehicleSpeed"] <= 250
```

运行：

```bash
pytest test_can.py -v
```

> **结构完全复用接口自动化的思路**：fixture 管理总线连接，用例 = 发激励 + 断言响应。会 Python 自动化的人转车载自动化几乎零成本。

## 7. 持续监控总线：监听器模式

实时监控所有报文（类似 CANoe 的 Trace）：

```python
import can

bus = can.interface.Bus(interface="virtual")

class MyListener(can.Listener):
    def on_message_received(self, msg):
        print(f"[{msg.timestamp:.3f}] ID={hex(msg.arbitration_id)} 数据={msg.data.hex()}")

notifier = can.Notifier(bus, [MyListener()])

# 主线程可以做别的事，报文自动打印
import time
time.sleep(10)
notifier.stop()
bus.shutdown()
```

> **Notifier + Listener** 是异步监听，相当于后台运行的 Trace 窗口，适合做日志记录和异常监控。

## 8. 实战框架结构：Python 车载自动化项目

```
car_test/
├── config/
│   └── config.yaml          # 总线配置（波特率、通道）
├── dbc/
│   └── my_car.dbc           # DBC 文件
├── common/
│   ├── can_bus.py           # 封装总线连接
│   └── signal_helper.py     # 信号解析辅助
├── tests/
│   ├── conftest.py          # bus/db fixture
│   ├── test_door.py         # 车门功能用例
│   ├── test_network.py      # 网络测试（周期、负载）
│   └── test_diagnosis.py    # UDS 诊断用例
└── pytest.ini
```

```python
# common/can_bus.py — 封装连接
import can

def create_bus(channel="test", interface="virtual", bitrate=500000):
    return can.interface.Bus(channel=channel, interface=interface, bitrate=bitrate)
```

> 这套结构和接口自动化框架（api_client + yaml + pytest）一模一样，只是"请求"换成了 CAN 报文。技能完全复用。

## 9. python-can vs CAPL：怎么选

| | CAPL | python-can |
| --- | --- | --- |
| 运行环境 | 必须在 CANoe 里 | 任何 Python 环境 |
| 硬件绑定 | Vector 硬件（贵） | 多种硬件（PCAN/周立功，便宜） |
| 学习成本 | 简单（事件驱动） | 需要 Python 基础 |
| 框架集成 | CANoe 的 Test Module | pytest/CI 完全打通 |
| 适用 | 台架手动+半自动 | 全自动化、CI/CD 集成 |

> **建议**：台架日常工作用 CANoe/CAPL（公司标配）；想做 CI 集成、批量回归，用 Python。两个都会是最强组合。

## 10. 面试高频问答

**Q：Python 能做车载测试吗？怎么做？**

能。用 python-can 收发 CAN 报文，cantools 解析 DBC，pytest 组织用例。思路：发激励 → 等响应 → 断言信号。

**Q：python-can 支持哪些硬件？**

PCAN、Kvaser、周立功、SocketCAN、Vector（通过 vcan），学习可以用 virtual 虚拟总线。

**Q：怎么解析 DBC 里的信号？**

手工用位运算（取起始位+长度），或用 cantools 库 `decode_message` 自动解析，后者更可靠。

## 11. 练习题

**练习 1**：用 python-can 发送 ID 0x200、数据为 `[0x11, 0x22]` 的报文（虚拟总线）。

<details><summary>参考答案</summary>

```python
import can
bus = can.interface.Bus(channel="t", interface="virtual")
bus.send(can.Message(arbitration_id=0x200, data=[0x11, 0x22]))
bus.shutdown()
```

</details>

**练习 2**：报文数据 `data = bytes([0x05, 0xE8, 0x03])`，用位运算提取起始位 8、长度 16、Intel 格式的信号原始值。

<details><summary>参考答案</summary>

```python
raw = data[1] | (data[2] << 8)    # Intel 小端：0x03E8 = 1000
```

</details>

**练习 3**：写一个 pytest 用例，发送按键报文后断言 2 秒内收到响应（虚拟总线）。

<details><summary>参考答案</summary>

```python
import can

def test_response():
    bus = can.interface.Bus(channel="t", interface="virtual")
    bus.send(can.Message(arbitration_id=0x100, data=[0x01]))
    resp = bus.recv(timeout=2.0)
    assert resp is not None, "超时未收到响应"
    bus.shutdown()
```

</details>

## 小结

- python-can = Python 收发 CAN 报文；学习用 virtual 虚拟总线不用买硬件
- cantools 库加载 DBC 自动 decode/encode 信号，比手工位运算可靠
- 用例模式：发激励 → 等响应 → 断言信号，和接口自动化思路完全打通
- CAPL 适合台架标配工作，python-can 适合全自动化和 CI 集成，两个都会最强
- 已有 Python 自动化基础的人，转车载自动化几乎零成本
