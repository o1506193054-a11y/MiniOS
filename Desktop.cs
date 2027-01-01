using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net.NetworkInformation;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace MiniOS
{
    internal sealed partial class Desktop : Form
    {
        private const string Origin = "https://desktop.mini-os.invalid/";
        private readonly WebView2 shell = new WebView2();
        private readonly Panel site = new Panel();
        private readonly Timer monitor = new Timer { Interval = 15000 };
        private readonly JavaScriptSerializer json = new JavaScriptSerializer();
        private bool ready, closing, wide, full;
        private Rectangle normal;
        private readonly Dictionary<string,string> files = new Dictionary<string,string> {
            {"index.html","text/html; charset=utf-8"}, {"style.css","text/css; charset=utf-8"},
            {"lake.png","image/png"}, {"icons.js","text/javascript; charset=utf-8"},
            {"desktop.js","text/javascript; charset=utf-8"}, {"apps.js","text/javascript; charset=utf-8"},
            {"browser.js","text/javascript; charset=utf-8"}, {"WebView2-LICENSE.txt","text/plain; charset=utf-8"},
            {"WebView2-NOTICE.txt","text/plain; charset=utf-8"}
        };
        [DllImport("user32.dll")] private static extern bool ReleaseCapture();
        [DllImport("user32.dll")] private static extern IntPtr SendMessage(IntPtr h,int msg,IntPtr w,IntPtr l);
        [DllImport("user32.dll")] private static extern uint GetDpiForWindow(IntPtr h);
        [DllImport("dwmapi.dll")] private static extern int DwmSetWindowAttribute(IntPtr h,int attr,ref int value,int size);

        public Desktop()
        {
            Text = "Mini OS";
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            BackColor = Color.FromArgb(16, 40, 94);
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.Manual;
            AutoScaleMode = AutoScaleMode.None;
            var area = Screen.FromPoint(Cursor.Position).WorkingArea;
            Bounds = new Rectangle(area.Left+20, area.Top+20, 800, 500);
            float dpi = 1;
            try { dpi = Math.Max(1,GetDpiForWindow(Handle) / 96f); } catch (EntryPointNotFoundException) { }
            MinimumSize = new Size(Math.Min(area.Width,(int)(715*dpi)), Math.Min(area.Height,(int)(472*dpi)));
            int w = Math.Min((int)(1280*dpi), area.Width - (int)(56*dpi));
            int h = Math.Min((int)(800*dpi), area.Height - (int)(54*dpi));
            normal = new Rectangle(area.X+(area.Width-w)/2,area.Y+(area.Height-h)/2,w,h);
            Bounds = normal;
            shell.DefaultBackgroundColor = BackColor;
            shell.Dock = DockStyle.Fill;
            Controls.Add(shell);
            site.Visible = false;
            site.BackColor = Color.White;
            Controls.Add(site);
            site.BringToFront();
            Shown += Launch;
            monitor.Tick += delegate { SystemStatus(); };
            Resize += delegate { if (WindowState == FormWindowState.Normal) SystemStatus(); };
            FormClosing += delegate {
                closing = true;
                monitor.Dispose();
                foreach (var p in pages.Values.ToArray()) p.View.Dispose();
                pages.Clear();
            };
#if QA
            SetupTest(dpi);
#endif
        }

        private async void Launch(object sender, EventArgs e)
        {
            try {
                SetCorners();
                var env = await CoreWebView2Environment.CreateAsync(null,Path.Combine(Program.Root,"Desktop"));
                if (closing) return;
                await shell.EnsureCoreWebView2Async(env);
                if (closing) return;
                var core = shell.CoreWebView2;
                var s = core.Settings;
                s.AreDevToolsEnabled = false;
                s.AreDefaultContextMenusEnabled = false;
                s.AreBrowserAcceleratorKeysEnabled = false;
                s.IsZoomControlEnabled = false;
                s.IsPinchZoomEnabled = false;
                s.IsSwipeNavigationEnabled = false;
                s.IsStatusBarEnabled = false;
                s.AreHostObjectsAllowed = false;
                s.IsPasswordAutosaveEnabled = false;
                s.IsGeneralAutofillEnabled = false;
                shell.AllowExternalDrop = false;
                core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
                core.WebResourceRequested += delegate(object o, CoreWebView2WebResourceRequestedEventArgs a) {
                    string path = a.Request.Uri.StartsWith(Origin, StringComparison.Ordinal) ? a.Request.Uri.Substring(Origin.Length) : "";
                    string type;
                    if (files.TryGetValue(path,out type)) {
                        a.Response = env.CreateWebResourceResponse(new MemoryStream(Program.Resource(path)),200,"OK",
                            "Content-Type: " + type + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n" +
                            "Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
                    } else a.Response = env.CreateWebResourceResponse(null,404,"Not Found","");
                };
                core.NavigationStarting += (o,a) => { if (a.Uri != Origin+"index.html" || ready) a.Cancel = true; };
                core.NewWindowRequested += (o,a) => a.Handled = true;
                core.PermissionRequested += (o,a) => a.State = CoreWebView2PermissionState.Deny;
                core.WebMessageReceived += MessageReceived;
                core.ProcessFailed += delegate(object o,CoreWebView2ProcessFailedEventArgs a) {
                    if (!closing && (a.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited ||
                        a.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited))
                        BeginInvoke(new Action(() => { Program.Error(new InvalidOperationException("桌面进程已退出，请重新启动 Mini OS。")); Close(); }));
                };
                core.Navigate(Origin+"index.html");
            } catch (Exception ex) {
                if (!closing) { Program.Error(ex); Close(); }
            }
        }

        private void SetCorners()
        {
            int mode = (wide || full) ? 1 : 2;
            DwmSetWindowAttribute(Handle,33,ref mode,4);
        }

        private void ResizeHost(string op)
        {
            if (!full && !wide) normal = Bounds;
            if (op == "full") full = !full;
            if (op == "wide") { if (full) full = false; else wide = !wide; }
            var screen = Screen.FromHandle(Handle);
            Bounds = full ? screen.Bounds : (wide ? screen.WorkingArea : normal);
            SetCorners();
            SystemStatus();
        }

        private void SystemStatus()
        {
            if (!ready || closing) return;
            var power = SystemInformation.PowerStatus;
            float level = power.BatteryLifePercent;
            int battery = level < 0 || level > 1 || power.BatteryChargeStatus == BatteryChargeStatus.Unknown ||
                (power.BatteryChargeStatus & BatteryChargeStatus.NoSystemBattery) != 0 ? -1 : (int)Math.Round(100*level);
            Send(new { type="system",wide,full,battery, plugged=power.PowerLineStatus == PowerLineStatus.Online,
                online=NetworkInterface.GetIsNetworkAvailable() });
        }

        private void Send(object data)
        {
            if (closing || !ready) return;
            shell.CoreWebView2.PostWebMessageAsJson(json.Serialize(data));
        }

        private sealed class Command {
            public string op {get;set;}
            public string url {get;set;}
            public int id {get;set;}
            public int[] box {get;set;}
            public int[][] cuts {get;set;}
            public double scale {get;set;}
        }
        private void MessageReceived(object sender,CoreWebView2WebMessageReceivedEventArgs args)
        {
            if (args.Source != Origin+"index.html" || closing) return;
            try {
                Command m = json.Deserialize<Command>(args.WebMessageAsJson);
                switch (m.op) {
                    case "ready":
                        ready = true;
                        monitor.Start();
                        SystemStatus();
#if QA
                        BeginInvoke(new Action(Test));
#endif
                        break;
                    case "exit": BeginInvoke(new Action(Close)); break;
                    case "min": WindowState=FormWindowState.Minimized; break;
                    case "wide": case "full": ResizeHost(m.op); break;
                    case "drag":
                        if (wide || full || (m.id != 2 && (m.id < 10 || m.id > 17))) return;
                        BeginInvoke(new Action(() => {
                            if ((Control.MouseButtons & MouseButtons.Left) == 0) return;
                            ReleaseCapture();
                            SendMessage(Handle,0x00A1,(IntPtr)m.id,(IntPtr)((Cursor.Position.Y<<16)|(Cursor.Position.X&0xffff)));
                            SystemStatus();
                        }));
                        break;
                    case "layout": PositionPage(m); break;
                    case "navigate": Navigate(m.id,m.url); break;
                    case "dispose": DestroyPage(m.id); break;
                    case "clear": ClearBrowser(); break;
                    case "focus": shell.Focus(); break;
                    default: ControlPage(m); break;
                }
            } catch(Exception ex) {
#if QA
                File.AppendAllText(Path.Combine(Program.Root,"errors.txt"),ex.ToString());
#endif
                Send(new {type="notice",text="操作未完成，请重试。",reason=ex.GetType().Name});
            }
        }
    }
}
