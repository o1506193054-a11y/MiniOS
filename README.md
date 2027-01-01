# Mini OS 1.0

Mini OS 是一个可在 Windows 中运行的中文桌面应用。双击 MiniOS.exe 即可使用，无需安装应用或更改 Windows 的启动方式。关闭主窗口会退出 Mini OS，Windows 会继续运行。

[下载 Windows x64 版](https://github.com/o1506193054-a11y/MiniOS/releases/latest/download/MiniOS.exe) · [查看发布记录](https://github.com/o1506193054-a11y/MiniOS/releases)

![Mini OS 桌面](desktop.png)

## 使用

- 单击左侧的应用图标或底部任务栏图标打开应用。再次单击当前应用的任务栏图标即可最小化。
- 单击左上角 Mini OS 或任务栏的四格图标打开开始菜单。可查找应用，也可输入关键词并按回车搜索网页。
- 拖动标题栏可移动窗口，双击标题栏可最大化或还原。拖动窗口边缘可调整大小。单击左上角的当前应用名称可收起所有窗口，再次单击可恢复。
- 按 F11 或单击右上方的全屏按钮切换全屏。点击桌面时钟或任务栏日历查看日期。
- 右键单击桌面空白处可以隐藏或显示桌面图标和时钟。设置中还可以选择背景、外观、主题色、时钟格式和搜索引擎。
- 便笺是单页记事本，输入后自动保存。计算器支持键盘输入，按 Delete 清零。

## 浏览器

地址栏接受 HTTP、HTTPS 网址和搜索词。默认通过必应搜索。新标签页中的快捷网站在点击后才会打开。浏览网页需要网络连接，桌面、设置、便笺、日历和计算器可离线使用。

| 操作 | 快捷键 |
| --- | --- |
| 定位地址栏 | Ctrl + L |
| 新标签页 | Ctrl + T |
| 关闭当前标签页 | Ctrl + W |
| 切换标签页 | Ctrl + Tab |
| 添加或移除收藏 | Ctrl + D |

同时最多可使用 20 个标签页。网页与桌面使用不同的 WebView2 数据目录。退出时关闭标签页，下次打开可从收藏夹继续访问喜欢的网站。设置中的“清除浏览数据”会关闭网页，清除本应用内的缓存、Cookie、浏览记录并退出网页登录，保留收藏和桌面数据。

## 运行环境与本地文件

适用于 64 位 Windows 10/11，使用 .NET Framework 4.8 和 Microsoft Edge WebView2 运行时。若电脑缺少 WebView2，启动时可以选择打开[微软下载页面](https://developer.microsoft.com/microsoft-edge/webview2/)。MiniOS.exe 未进行代码签名。

首次启动会在当前用户的 `%LOCALAPPDATA%\MiniOS` 中创建 Runtime、Desktop 和 Browser 目录，用于加载内嵌组件并保存本机数据。更换用户或电脑时，这些数据不会随 EXE 一同迁移。桌面设置、收藏和便笺保存在 Desktop 下的浏览器本地存储中。备份前请先关闭 Mini OS。

## 从源码构建

将本压缩包完整解压。在源码目录中用 PowerShell 运行 `.\Build.ps1`。脚本调用系统自带的 64 位 .NET Framework C# 编译器，将代码、图标、壁纸和依赖组件合并到 `bin\MiniOS.exe`。构建无需联网。

使用 `.\Build.ps1 -QA` 可生成单独的测试程序。运行 `bin\MiniOS-Test.exe` 后，测试数据写入 `bin\TestData`，检查结果和窗口截图写入 bin。测试使用虚拟网页，并且不会打开原有的 Mini OS 用户目录。发布版不包含测试流程。

- Program.cs 和 Desktop.cs 负责加载嵌入资源、管理主窗口和本地桌面。
- WebPages.cs 管理独立网页、窗口遮挡和导航。
- index.html、style.css 及各 JS 文件提供中文界面与交互。
- lib 目录的 WebView2 组件来自 Microsoft.Web.WebView2 1.0.3179.45 的 net462 与 win-x64 包。许可和声明见 WebView2-LICENSE.txt、WebView2-NOTICE.txt，应用内可在“设置 → 关于”查看。
- 默认壁纸为 lake.png。生成工具与完整提示词见“壁纸制作说明.txt”。



