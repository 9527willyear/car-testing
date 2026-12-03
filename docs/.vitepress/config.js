import { defineConfig } from 'vitepress'

export default defineConfig({
  title: '车载测试学习手册',
  description: '车载测试从入门到面试：CAN总线、CANoe、CAPL、UDS诊断、台架测试、车机、智驾、OTA',

  base: '/car-testing/', // 根据你的仓库名称进行调整

  themeConfig: {
    search: {
      provider: 'local'
    },

    nav: [
      { text: '首页', link: '/' },
      { text: '车载测试概述', link: '/intro.html' },
      { text: 'CAN总线', link: '/can-bus.html' },
      { text: 'CANoe工具', link: '/canoe-tool.html' },
      { text: 'UDS诊断', link: '/uds-diagnosis.html' },
      { text: '面试宝典', link: '/interview.html' }
    ],

    sidebar: [
      {
        text: '入门篇',
        items: [
          { text: '车载测试是什么', link: '/intro.html' },
          { text: '汽车电子基础', link: '/automotive-electronics.html' },
          { text: 'AUTOSAR 架构基础', link: '/autosar.html' }
        ]
      },
      {
        text: '总线篇',
        items: [
          { text: 'CAN 总线详解', link: '/can-bus.html' },
          { text: 'DBC 文件与信号解析', link: '/dbc-signal.html' },
          { text: 'LIN 总线详解', link: '/lin-bus.html' },
          { text: '车载以太网与 SOME/IP、DoIP', link: '/automotive-ethernet.html' },
          { text: '网络管理（NM）详解', link: '/network-management.html' }
        ]
      },
      {
        text: '工具篇',
        items: [
          { text: 'CANoe 工具实战', link: '/canoe-tool.html' },
          { text: 'CAPL 脚本编程', link: '/capl.html' }
        ]
      },
      {
        text: 'ADB 调试篇',
        items: [
          { text: 'ADB 基础：环境搭建与连接', link: '/adb-basics.html' },
          { text: 'logcat 详解：车机日志抓取', link: '/adb-logcat.html' },
          { text: 'adb shell 命令详解', link: '/adb-shell.html' },
          { text: 'Monkey 稳定性测试与实战', link: '/adb-monkey.html' }
        ]
      },
      {
        text: '诊断篇',
        items: [
          { text: 'UDS 诊断协议', link: '/uds-diagnosis.html' },
          { text: '刷写（Flash）详解', link: '/flash-detail.html' },
          { text: '诊断规范与 Diva 自动化', link: '/diagnostic-spec.html' }
        ]
      },
      {
        text: '测试实战',
        items: [
          { text: '测试类型与流程', link: '/test-process.html' },
          { text: '台架搭建详解', link: '/bench-setup.html' },
          { text: '测试用例设计方法', link: '/testcase-design.html' },
          { text: '车机测试（IVI）', link: '/ivi-testing.html' },
          { text: 'OTA 测试', link: '/ota-testing.html' },
          { text: '智驾测试入门（ADAS）', link: '/adas-testing.html' },
          { text: 'Python 自动化车载测试', link: '/python-can.html' },
          { text: '常见问题排查手册', link: '/troubleshooting.html' }
        ]
      },
      {
        text: '面试宝典',
        items: [
          { text: '车载测试面试题', link: '/interview.html' }
        ]
      }
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/9527willyear/car-testing' }
    ]
  }
})
