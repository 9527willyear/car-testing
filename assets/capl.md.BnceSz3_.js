import{_ as a,c as n,o as p,ag as e}from"./chunks/framework.D_N_7b95.js";const h=JSON.parse('{"title":"CAPL 脚本编程","description":"","frontmatter":{},"headers":[],"relativePath":"capl.md","filePath":"capl.md"}'),t={name:"capl.md"};function l(i,s,c,o,d,r){return p(),n("div",null,[...s[0]||(s[0]=[e(`<h1 id="capl-脚本编程" tabindex="-1">CAPL 脚本编程 <a class="header-anchor" href="#capl-脚本编程" aria-label="Permalink to &quot;CAPL 脚本编程&quot;">​</a></h1><blockquote><p>CAPL（CAN Access Programming Language）是 CANoe 内置的脚本语言，类似简化版 C。会 CAPL 才能把重复操作自动化，是&quot;手动测试员&quot;和&quot;自动化工程师&quot;的分水岭。</p></blockquote><h2 id="_1-capl-是什么-给-canoe-写的-小程序" tabindex="-1">1. CAPL 是什么：给 CANoe 写的&quot;小程序&quot; <a class="header-anchor" href="#_1-capl-是什么-给-canoe-写的-小程序" aria-label="Permalink to &quot;1. CAPL 是什么：给 CANoe 写的&quot;小程序&quot;&quot;">​</a></h2><p>CAPL 的思维方式和常见编程语言不太一样：<strong>事件驱动</strong>。不是&quot;从上往下执行&quot;，而是&quot;发生某件事时执行某段代码&quot;：</p><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>on message 0x123        // 当收到 ID 为 0x123 的报文时</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  write(&quot;收到 DoorStatus 报文&quot;);</span></span>
<span class="line"><span>}</span></span></code></pre></div><blockquote><p><strong>类比</strong>：像手机的通知响应 —— &quot;收到微信时振动&quot;。CAPL 就是&quot;收到某报文时做某事&quot;。</p></blockquote><h2 id="_2-事件类型-什么时候触发" tabindex="-1">2. 事件类型：什么时候触发 <a class="header-anchor" href="#_2-事件类型-什么时候触发" aria-label="Permalink to &quot;2. 事件类型：什么时候触发&quot;">​</a></h2><p>CAPL 的核心是各种 <code>on</code> 事件块：</p><table tabindex="0"><thead><tr><th>事件</th><th>写法</th><th>触发时机</th></tr></thead><tbody><tr><td>收到某报文</td><td><code>on message 0x123</code> 或 <code>on message DoorStatus</code></td><td>该 ID 报文到达时</td></tr><tr><td>收到任意报文</td><td><code>on message *</code></td><td>每条报文都触发</td></tr><tr><td>按键</td><td><code>on key &#39;a&#39;</code></td><td>按下键盘 a 时</td></tr><tr><td>定时器</td><td><code>on timer myTimer</code></td><td>定时器到时触发</td></tr><tr><td>测量开始/结束</td><td><code>on start</code> / <code>on stopMeasure</code></td><td>点 ▶ Start 时 / Stop 时</td></tr><tr><td>信号变化</td><td><code>on signal_update VehicleSpeed</code></td><td>某信号值更新时</td></tr></tbody></table><h2 id="_3-变量和语法-像-c-但更简单" tabindex="-1">3. 变量和语法：像 C 但更简单 <a class="header-anchor" href="#_3-变量和语法-像-c-但更简单" aria-label="Permalink to &quot;3. 变量和语法：像 C 但更简单&quot;">​</a></h2><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>variables</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  int count = 0;              // 整型</span></span>
<span class="line"><span>  float speed;                // 浮点</span></span>
<span class="line"><span>  message 0x456 msg;          // 报文类型变量（CAPL 特有）</span></span>
<span class="line"><span>  msTimer t1;                 // 毫秒定时器</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on start</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  write(&quot;测量开始了&quot;);</span></span>
<span class="line"><span>  setTimer(t1, 1000);         // 启动定时器，1000ms 后触发 on timer</span></span>
<span class="line"><span>}</span></span></code></pre></div><p><strong>常用类型</strong>：<code>int</code>、<code>float</code>、<code>byte</code>、<code>dword</code>、<code>message</code>、<code>msTimer</code>。没有指针、没有复杂数据结构，比 C 简单得多。</p><h2 id="_4-发送报文-output" tabindex="-1">4. 发送报文：output() <a class="header-anchor" href="#_4-发送报文-output" aria-label="Permalink to &quot;4. 发送报文：output()&quot;">​</a></h2><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>on key &#39;a&#39;</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  message 0x123 msg;          // 声明一条报文</span></span>
<span class="line"><span>  msg.dlc = 8;                // 长度 8 字节</span></span>
<span class="line"><span>  msg.byte(0) = 0x05;         // 第 1 字节</span></span>
<span class="line"><span>  msg.byte(1) = 0xE8;         // 第 2 字节</span></span>
<span class="line"><span>  msg.byte(2) = 0x03;</span></span>
<span class="line"><span>  output(msg);                // 发送到总线</span></span>
<span class="line"><span>  write(&quot;已发送按键报文&quot;);</span></span>
<span class="line"><span>}</span></span></code></pre></div><p>按 a 键就发出一条 <code>0x123 05 E8 03 ...</code> 的报文。Trace 里会看到 Tx 记录。</p><h3 id="用信号名赋值-加载-dbc-后更清晰" tabindex="-1">用信号名赋值（加载 DBC 后更清晰） <a class="header-anchor" href="#用信号名赋值-加载-dbc-后更清晰" aria-label="Permalink to &quot;用信号名赋值（加载 DBC 后更清晰）&quot;">​</a></h3><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>on key &#39;b&#39;</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  message DoorStatus msg;</span></span>
<span class="line"><span>  msg.DoorLockStatus = 1;     // 用信号名赋值，自动按 DBC 打包</span></span>
<span class="line"><span>  msg.VehicleSpeed = 50;      // 自动按 0.1 因子换算成原始值 500</span></span>
<span class="line"><span>  output(msg);</span></span>
<span class="line"><span>}</span></span></code></pre></div><blockquote><p>加载 DBC 后直接用信号名赋值，CANoe 自动做&quot;物理值 → 原始值&quot;换算，不用手算 bit。这是 DBC 的又一个实际好处。</p></blockquote><h2 id="_5-读取信号-读报文里的值" tabindex="-1">5. 读取信号：读报文里的值 <a class="header-anchor" href="#_5-读取信号-读报文里的值" aria-label="Permalink to &quot;5. 读取信号：读报文里的值&quot;">​</a></h2><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>on message DoorStatus</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  // 读取报文里的信号值（已自动换算）</span></span>
<span class="line"><span>  int speed = this.VehicleSpeed;</span></span>
<span class="line"><span>  write(&quot;当前车速: %d km/h&quot;, speed);</span></span>
<span class="line"><span>  </span></span>
<span class="line"><span>  if (speed &gt; 80)</span></span>
<span class="line"><span>    write(&quot;⚠️ 车速过快！&quot;);</span></span>
<span class="line"><span>}</span></span></code></pre></div><p><code>this</code> 表示当前收到的这条报文，<code>this.信号名</code> 读取信号值。</p><h2 id="_6-定时器-周期性任务" tabindex="-1">6. 定时器：周期性任务 <a class="header-anchor" href="#_6-定时器-周期性任务" aria-label="Permalink to &quot;6. 定时器：周期性任务&quot;">​</a></h2><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>variables</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  msTimer heartBeat;</span></span>
<span class="line"><span>  int count = 0;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on start</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  setTimer(heartBeat, 1000);    // 1 秒后触发</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on timer heartBeat</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  count++;</span></span>
<span class="line"><span>  write(&quot;第 %d 次心跳&quot;, count);</span></span>
<span class="line"><span>  setTimer(heartBeat, 1000);    // 重新启动，实现每秒循环</span></span>
<span class="line"><span>}</span></span></code></pre></div><blockquote><p><strong>用途</strong>：周期性发报文（模拟心跳）、定时检查信号、超时判断（&quot;5 秒内没收到响应判失败&quot;）。</p></blockquote><h2 id="_7-实战案例-1-验证报文周期" tabindex="-1">7. 实战案例 1：验证报文周期 <a class="header-anchor" href="#_7-实战案例-1-验证报文周期" aria-label="Permalink to &quot;7. 实战案例 1：验证报文周期&quot;">​</a></h2><p>验证 DoorStatus（0x123）是否每 100ms 发一次：</p><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>variables</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  msTimer watchdog;</span></span>
<span class="line"><span>  double lastTime = 0;</span></span>
<span class="line"><span>  int errorCount = 0;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on message 0x123</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  if (lastTime &gt; 0)</span></span>
<span class="line"><span>  {</span></span>
<span class="line"><span>    double gap = timeNow() - lastTime;    // 与上一条的时间差</span></span>
<span class="line"><span>    if (gap &lt; 98000 || gap &gt; 102000)      // 允许 98~102ms（单位是 10ns）</span></span>
<span class="line"><span>    {</span></span>
<span class="line"><span>      errorCount++;</span></span>
<span class="line"><span>      write(&quot;周期异常: %.1f ms&quot;, gap / 100000.0);</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span>  }</span></span>
<span class="line"><span>  lastTime = timeNow();</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on stopMeasure</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  write(&quot;共发现 %d 次周期异常&quot;, errorCount);</span></span>
<span class="line"><span>}</span></span></code></pre></div><blockquote><p><code>timeNow()</code> 返回当前时间，单位是 10 纳秒（100000 = 1ms），注意单位换算。这是网络测试的典型用例。</p></blockquote><h2 id="_8-实战案例-2-按键模拟完整测试" tabindex="-1">8. 实战案例 2：按键模拟完整测试 <a class="header-anchor" href="#_8-实战案例-2-按键模拟完整测试" aria-label="Permalink to &quot;8. 实战案例 2：按键模拟完整测试&quot;">​</a></h2><p>模拟&quot;按键 → 验证 ECU 响应&quot;的自动化用例：</p><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>variables</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  msTimer checkTimer;</span></span>
<span class="line"><span>  int responseReceived = 0;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on key &#39;t&#39;                          // 按 t 执行测试</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  responseReceived = 0;</span></span>
<span class="line"><span>  </span></span>
<span class="line"><span>  // 1. 发送&quot;车窗按键&quot;报文</span></span>
<span class="line"><span>  message WindowBtn msg;</span></span>
<span class="line"><span>  msg.ButtonPressed = 1;</span></span>
<span class="line"><span>  output(msg);</span></span>
<span class="line"><span>  write(&quot;已模拟按键，等待响应...&quot;);</span></span>
<span class="line"><span>  </span></span>
<span class="line"><span>  // 2. 启动 2 秒超时定时器</span></span>
<span class="line"><span>  setTimer(checkTimer, 2000);</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on message WindowControl            // 被测 ECU 的响应报文</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  if (this.WindowPosition == 0)     // 0 = 下降到位</span></span>
<span class="line"><span>  {</span></span>
<span class="line"><span>    responseReceived = 1;</span></span>
<span class="line"><span>    write(&quot;✅ 测试通过：车窗已下降&quot;);</span></span>
<span class="line"><span>  }</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on timer checkTimer                 // 2 秒超时检查</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  if (responseReceived == 0)</span></span>
<span class="line"><span>    write(&quot;❌ 测试失败：2 秒内未收到正确响应&quot;);</span></span>
<span class="line"><span>}</span></span></code></pre></div><blockquote><p><strong>这个模式就是自动化测试的雏形</strong>：发激励 → 等响应 → 超时判失败。批量写几十个这样的用例，一晚上自动跑完，这就是 CAPL 自动化的价值。</p></blockquote><h2 id="_9-常用函数速查" tabindex="-1">9. 常用函数速查 <a class="header-anchor" href="#_9-常用函数速查" aria-label="Permalink to &quot;9. 常用函数速查&quot;">​</a></h2><table tabindex="0"><thead><tr><th>函数</th><th>作用</th></tr></thead><tbody><tr><td><code>write(&quot;...&quot;)</code></td><td>输出日志到 Write 窗口</td></tr><tr><td><code>output(msg)</code></td><td>发送报文</td></tr><tr><td><code>setTimer(t, ms)</code></td><td>启动定时器</td></tr><tr><td><code>cancelTimer(t)</code></td><td>取消定时器</td></tr><tr><td><code>timeNow()</code></td><td>当前时间（单位 10ns）</td></tr><tr><td><code>testWaitForMessage(id, timeout)</code></td><td>等待某报文（测试函数）</td></tr><tr><td><code>testWaitForSignalMatch(...)</code></td><td>等待信号达到某值</td></tr><tr><td><code>absTimeToNs()</code></td><td>时间单位换算</td></tr></tbody></table><h2 id="_10-capl-诊断编程-发-uds-请求验证响应" tabindex="-1">10. CAPL 诊断编程：发 UDS 请求验证响应 <a class="header-anchor" href="#_10-capl-诊断编程-发-uds-请求验证响应" aria-label="Permalink to &quot;10. CAPL 诊断编程：发 UDS 请求验证响应&quot;">​</a></h2><p>诊断方向的核心实操：用 CAPL 发诊断请求（比如读 VIN、读 DTC）、验证 ECU 的响应。CAPL 有专门的<strong>诊断对象</strong> <code>diagRequest</code> 和 <code>diagResponse</code>。</p><h3 id="诊断对象和基本用法" tabindex="-1">诊断对象和基本用法 <a class="header-anchor" href="#诊断对象和基本用法" aria-label="Permalink to &quot;诊断对象和基本用法&quot;">​</a></h3><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>variables</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  diagRequest  req;      // 诊断请求对象</span></span>
<span class="line"><span>  diagResponse resp;     // 诊断响应对象</span></span>
<span class="line"><span>  msTimer      timeout;</span></span>
<span class="line"><span>  int          respReceived = 0;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on key &#39;r&#39;                        // 按 r 读 VIN</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  // 构造请求：0x22 读 DID F190（VIN）</span></span>
<span class="line"><span>  diagSetParameter(req, &quot;F190_Read&quot;, &quot;&quot;);    // 设置参数（按诊断描述）</span></span>
<span class="line"><span>  req.byte(0) = 0x22;</span></span>
<span class="line"><span>  req.byte(1) = 0xF1;</span></span>
<span class="line"><span>  req.byte(2) = 0x90;</span></span>
<span class="line"><span>  respReceived = 0;</span></span>
<span class="line"><span>  </span></span>
<span class="line"><span>  diagSendRequest(req);            // 发送诊断请求</span></span>
<span class="line"><span>  write(&quot;已发送读 VIN 请求&quot;);</span></span>
<span class="line"><span>  setTimer(timeout, 2000);         // 2 秒超时</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>// 收到诊断响应时触发</span></span>
<span class="line"><span>diagResponse *</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  respReceived = 1;</span></span>
<span class="line"><span>  if (this.byte(0) == 0x62)        // 正响应（0x22+0x40）</span></span>
<span class="line"><span>    write(&quot;✅ 读到 VIN，正响应&quot;);</span></span>
<span class="line"><span>  else if (this.byte(0) == 0x7F)   // 负响应</span></span>
<span class="line"><span>    write(&quot;❌ 负响应，NRC=0x%02X&quot;, this.byte(2));</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on timer timeout                  // 超时检查</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  if (respReceived == 0)</span></span>
<span class="line"><span>    write(&quot;❌ 超时：2 秒内未收到诊断响应&quot;);</span></span>
<span class="line"><span>}</span></span></code></pre></div><blockquote><p><strong>关键点</strong>：<code>diagRequest</code> 构造请求、<code>diagSendRequest</code> 发送、<code>diagResponse *</code> 事件接收响应。验证逻辑就是 UDS 章的规则（正响应 = SID+0x40、负响应 0x7F+NRC）。</p></blockquote><h3 id="用测试函数等待响应-更规范" tabindex="-1">用测试函数等待响应（更规范） <a class="header-anchor" href="#用测试函数等待响应-更规范" aria-label="Permalink to &quot;用测试函数等待响应（更规范）&quot;">​</a></h3><p>测试场景有专用的等待函数，比定时器更简洁：</p><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>on key &#39;t&#39;                          // 按 t 执行诊断测试</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  diagSendRequest(req);</span></span>
<span class="line"><span>  </span></span>
<span class="line"><span>  // 等待诊断响应，最多 2 秒</span></span>
<span class="line"><span>  if (testWaitForDiagResponse(resp, 2000) == 1)</span></span>
<span class="line"><span>  {</span></span>
<span class="line"><span>    if (resp.byte(0) == 0x62)</span></span>
<span class="line"><span>      write(&quot;✅ 测试通过：正响应&quot;);</span></span>
<span class="line"><span>    else</span></span>
<span class="line"><span>      write(&quot;❌ 测试失败：收到负响应 NRC=0x%02X&quot;, resp.byte(2));</span></span>
<span class="line"><span>  }</span></span>
<span class="line"><span>  else</span></span>
<span class="line"><span>    write(&quot;❌ 测试失败：超时未响应&quot;);</span></span>
<span class="line"><span>}</span></span></code></pre></div><blockquote><p><strong>testWaitForDiagResponse</strong>：阻塞等待诊断响应，返回 1=收到，0=超时。这是写诊断用例的标准方式。</p></blockquote><h3 id="常用诊断函数速查" tabindex="-1">常用诊断函数速查 <a class="header-anchor" href="#常用诊断函数速查" aria-label="Permalink to &quot;常用诊断函数速查&quot;">​</a></h3><table tabindex="0"><thead><tr><th>函数</th><th>作用</th></tr></thead><tbody><tr><td><code>diagSendRequest(req)</code></td><td>发送诊断请求</td></tr><tr><td><code>diagSetParameter(req, name, val)</code></td><td>设置请求参数</td></tr><tr><td><code>diagResponse *</code></td><td>诊断响应事件</td></tr><tr><td><code>testWaitForDiagResponse(resp, ms)</code></td><td>等待诊断响应（超时）</td></tr><tr><td><code>diagGetRespError()</code></td><td>获取响应错误码</td></tr></tbody></table><h2 id="_11-练习题" tabindex="-1">11. 练习题 <a class="header-anchor" href="#_11-练习题" aria-label="Permalink to &quot;11. 练习题&quot;">​</a></h2><p><strong>练习 1</strong>：写 CAPL 代码，按 &#39;s&#39; 键发送 ID 0x100、数据为 <code>01 02 03 04</code> 的报文。</p><details><summary>参考答案</summary><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>on key &#39;s&#39;</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  message 0x100 msg;</span></span>
<span class="line"><span>  msg.dlc = 4;</span></span>
<span class="line"><span>  msg.byte(0) = 0x01;</span></span>
<span class="line"><span>  msg.byte(1) = 0x02;</span></span>
<span class="line"><span>  msg.byte(2) = 0x03;</span></span>
<span class="line"><span>  msg.byte(3) = 0x04;</span></span>
<span class="line"><span>  output(msg);</span></span>
<span class="line"><span>}</span></span></code></pre></div></details><p><strong>练习 2</strong>：写代码统计收到的 0x123 报文数量，按 &#39;c&#39; 打印统计结果。</p><details><summary>参考答案</summary><div class="language-capl vp-adaptive-theme"><button title="Copy Code" class="copy"></button><span class="lang">capl</span><pre class="shiki shiki-themes github-light github-dark vp-code" tabindex="0"><code><span class="line"><span>variables</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  int cnt = 0;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on message 0x123</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  cnt++;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>on key &#39;c&#39;</span></span>
<span class="line"><span>{</span></span>
<span class="line"><span>  write(&quot;共收到 %d 条 0x123 报文&quot;, cnt);</span></span>
<span class="line"><span>}</span></span></code></pre></div></details><h2 id="小结" tabindex="-1">小结 <a class="header-anchor" href="#小结" aria-label="Permalink to &quot;小结&quot;">​</a></h2><ul><li>CAPL 是<strong>事件驱动</strong>的脚本语言：<code>on message/key/timer</code> 触发代码块</li><li>核心动作：<code>output()</code> 发报文、<code>this.信号名</code> 读信号、<code>setTimer</code> 定时</li><li>加载 DBC 后用信号名赋值/读取，自动换算，不用手算 bit</li><li>自动化模式：发激励 → 等响应 → 超时判失败</li><li><strong>诊断编程</strong>：<code>diagRequest</code> 构造 UDS 请求、<code>diagResponse *</code> 接收响应、<code>testWaitForDiagResponse</code> 等待验证</li><li>会 CAPL = 能写自动化用例 + 诊断自动化，是车载测试进阶的关键技能</li></ul>`,52)])])}const g=a(t,[["render",l]]);export{h as __pageData,g as default};
