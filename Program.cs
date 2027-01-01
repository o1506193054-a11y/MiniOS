using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

[assembly: AssemblyTitle("Mini OS")]
[assembly: AssemblyDescription("Mini OS 桌面")]
[assembly: AssemblyProduct("Mini OS")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

namespace MiniOS
{
    internal static class Program
    {
        internal static readonly string Root = Path.Combine(
#if QA
            AppDomain.CurrentDomain.BaseDirectory, "TestData"
#else
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MiniOS"
#endif
        );

        internal static byte[] Resource(string name)
        {
            using (Stream src = typeof(Program).Assembly.GetManifestResourceStream(name))
            using (var dest = new MemoryStream()) {
                if (src == null) throw new FileNotFoundException(name);
                src.CopyTo(dest);
                return dest.ToArray();
            }
        }

        private static Assembly Resolve(object sender, ResolveEventArgs args)
        {
            string name = new AssemblyName(args.Name).Name;
            if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
            return Assembly.Load(Resource(name + ".dll"));
        }

        [STAThread]
        private static void Main()
        {
            AppDomain.CurrentDomain.AssemblyResolve += Resolve;
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            try {
                Directory.CreateDirectory(Root);
                string folder = Path.Combine(Root, "Runtime", "1.0.3179.45-x64");
                Directory.CreateDirectory(folder);
                string loader = Path.Combine(folder, "WebView2Loader.dll");
                byte[] bytes = Resource("WebView2Loader.dll");
                using (var gate = new Mutex(false, @"Local\MiniOS.Loader.v1")) {
                    try { gate.WaitOne(); } catch (AbandonedMutexException) { }
                    try {
                        if (!File.Exists(loader) || !File.ReadAllBytes(loader).SequenceEqual(bytes))
                            File.WriteAllBytes(loader, bytes);
                    } finally { gate.ReleaseMutex(); }
                }
                using (var guard = new FileStream(loader, FileMode.Open, FileAccess.Read, FileShare.Read)) {
                    if (!File.ReadAllBytes(loader).SequenceEqual(bytes)) throw new IOException("无法验证 WebView2 组件。");
                    RunDesktop(folder);
                }
            } catch (Exception ex) { Error(ex); }
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        private static void RunDesktop(string folder)
        {
            CoreWebView2Environment.SetLoaderDllFolderPath(folder);
            CoreWebView2Environment.GetAvailableBrowserVersionString();
            using (var win = new Desktop()) Application.Run(win);
        }

        internal static void Error(Exception ex)
        {
#if QA
            File.AppendAllText(Path.Combine(Root, "errors.txt"), ex.ToString() + Environment.NewLine);
            Environment.ExitCode = 1;
#else
            var result = MessageBox.Show("Mini OS 无法启动。请检查本机的 Microsoft Edge WebView2 运行时和用户目录写入权限。\n\n" +
                ex.Message + "\n\n打开微软 WebView2 下载页？", "Mini OS", MessageBoxButtons.YesNo, MessageBoxIcon.Warning);
            if (result == DialogResult.Yes)
                Process.Start(new ProcessStartInfo("https://developer.microsoft.com/microsoft-edge/webview2/") { UseShellExecute = true });
#endif
        }
    }
}
