using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace MiniOS
{
    internal sealed partial class Desktop
    {
        private sealed class Page {
            internal int Id;
            internal WebView2 View;
            internal string Target;
            internal bool Ready, Busy;
            internal ulong Navigation;
        }
        private readonly Dictionary<int, Page> pages = new Dictionary<int,Page>();
        private Task<CoreWebView2Environment> browserEnvironment;
        private int visible;
        private bool clearing;
        private string layoutKey;
        private Task<CoreWebView2Environment> BrowserEnvironment()
        {
            if (browserEnvironment == null || browserEnvironment.IsFaulted)
                browserEnvironment = CoreWebView2Environment.CreateAsync(null,Path.Combine(Program.Root,"Browser"));
            return browserEnvironment;
        }

        private static bool IsWebAddress(string url)
        {
            Uri u;
            return !String.IsNullOrWhiteSpace(url) && url.Length <= 32768 &&
                Uri.TryCreate(url,UriKind.Absolute,out u) && (u.Scheme == "https" || u.Scheme == "http") &&
                String.IsNullOrEmpty(u.UserInfo);
        }
        private bool Alive(Page p)
        {
            Page found;
            return !closing && pages.TryGetValue(p.Id,out found) && Object.ReferenceEquals(p,found);
        }
        private void Report(Page p)
        {
            if (!Alive(p) || !p.Ready) return;
            var c = p.View.CoreWebView2;
            string t = c.DocumentTitle ?? "";
            Send(new {type="page", id=p.Id, url=c.Source, title=t.Length>180?t.Substring(0,180):t,
                back=c.CanGoBack, forward=c.CanGoForward, busy=p.Busy});
        }

        private WebView2 NewView()
        {
            var v = new WebView2 {Dock=DockStyle.Fill, Visible=false, DefaultBackgroundColor=Color.White};
            site.Controls.Add(v);
            v.CreateControl();
            var handle = v.Handle;
            return v;
        }

        private async void Navigate(int id,string url)
        {
            if (id < 1 || (url != "about:blank" && !IsWebAddress(url)) || clearing) {
                Send(new {type="error",id,text=clearing?"正在清除数据，请稍后再试。":"仅支持不含登录凭据的 HTTP 和 HTTPS 网址。"});
                return;
            }
            Page p;
            try {
                if (pages.TryGetValue(id,out p)) {
                    p.Target = url;
                    if (p.Ready) p.View.CoreWebView2.Navigate(url);
                    return;
                }
                if (pages.Count >= 20) throw new InvalidOperationException("请先关闭其他标签页。");
                p = new Page {Id=id,View=NewView(),Target=url};
                pages.Add(id,p);
                var env = await BrowserEnvironment();
                if (!Alive(p)) return;
                await p.View.EnsureCoreWebView2Async(env);
                if (!Alive(p)) return;
                var v = p.View;
                var c = v.CoreWebView2;
                v.AllowExternalDrop = false;
                c.Settings.IsWebMessageEnabled = false;
                c.Settings.AreHostObjectsAllowed = false;
                c.Settings.IsPasswordAutosaveEnabled = false;
                c.Settings.IsGeneralAutofillEnabled = false;
                c.Settings.AreDevToolsEnabled = false;
                c.Settings.IsBuiltInErrorPageEnabled = true;
                c.LaunchingExternalUriScheme += (o,a) => a.Cancel = true;
                c.NewWindowRequested += delegate(object o,CoreWebView2NewWindowRequestedEventArgs a) {
                    a.Handled = true;
                    if (a.IsUserInitiated && IsWebAddress(a.Uri))
                        Send(new {type="popup",id,url=a.Uri});
                };
                c.NavigationStarting += delegate(object o,CoreWebView2NavigationStartingEventArgs a) {
                    if (a.Uri != "about:blank" && !IsWebAddress(a.Uri)) {
                        a.Cancel = true;
                        Send(new {type="notice",text="已阻止非 HTTP(S) 链接。"});
                        return;
                    }
                    p.Navigation = a.NavigationId;
                    p.Busy = true;
                    Send(new {type="loading",id,url=a.Uri});
                };
                c.NavigationCompleted += delegate(object o,CoreWebView2NavigationCompletedEventArgs a) {
                    if (a.NavigationId != p.Navigation) return;
                    p.Busy = false;
                    Report(p);
                };
                c.SourceChanged += (o,a) => Report(p);
                c.HistoryChanged += (o,a) => Report(p);
                c.DocumentTitleChanged += (o,a) => Report(p);
                c.ProcessFailed += delegate(object o,CoreWebView2ProcessFailedEventArgs a) {
                    if (a.ProcessFailedKind != CoreWebView2ProcessFailedKind.RenderProcessExited &&
                        a.ProcessFailedKind != CoreWebView2ProcessFailedKind.BrowserProcessExited) return;
                    if (Alive(p)) BeginInvoke(new Action(() => {
                        if (!Alive(p)) return;
                        DestroyPage(id);
                        browserEnvironment = null;
                        Send(new {type="error",id,text="网页进程已关闭，请重试。"});
                    }));
                };
                v.Enter += (o,a) => { if (visible == id && site.Visible) Send(new {type="pagefocus",id}); };
                v.KeyDown += delegate(object o,KeyEventArgs a) {
                    if (a.KeyCode == Keys.F11 ||
                        (a.Control && (a.KeyCode == Keys.L || a.KeyCode == Keys.T || a.KeyCode == Keys.W ||
                        a.KeyCode == Keys.D || a.KeyCode == Keys.Tab))) {
                        a.Handled = true;
                        a.SuppressKeyPress = true;
                        string key=a.KeyCode.ToString();
                        bool shift=a.Shift;
                        BeginInvoke(new Action(() => Send(new {type="key",key,shift})));
                    }
                };
#if QA
                PrepareTestWeb(c);
#endif
                p.Ready = true;
                ShowActive();
                c.Navigate(p.Target);
            } catch(Exception ex) {
                if (closing) return;
                DestroyPage(id);
                Send(new {type="error",id,text="无法打开网页，请重试。", reason=ex.GetType().Name});
#if QA
                File.AppendAllText(Path.Combine(Program.Root,"errors.txt"),ex.ToString());
#endif
            }
        }

        private void ControlPage(Command m)
        {
            Page p;
            if (!pages.TryGetValue(m.id,out p) || !p.Ready) return;
            var c = p.View.CoreWebView2;
            switch (m.op) {
                case "back": if (c.CanGoBack) c.GoBack(); break;
                case "forward": if (c.CanGoForward) c.GoForward(); break;
                case "reload": c.Reload(); break;
                case "stop": c.Stop(); p.Busy = false; Report(p); break;
                case "zoom": p.View.ZoomFactor = Math.Max(0.5,Math.Min(m.scale,2)); break;
            }
        }

        private void DestroyPage(int id)
        {
            Page p;
            if (!pages.TryGetValue(id,out p)) return;
            pages.Remove(id);
            if (visible == id) { visible = 0; HideSite(); }
            p.View.Dispose();
        }

        // The untrusted web surface is a sibling of the shell. Cut holes in its
        // native window for higher desktop windows, menus and rounded corners.
        private void PositionPage(Command m)
        {
            visible = m.id;
            if (visible < 1 || m.box == null || m.box.Length != 4 || m.box[2] < 1 || m.box[3] < 1) {
                HideSite();
                return;
            }
            string key = json.Serialize(new {m.box,m.cuts});
            if (key != layoutKey) {
                layoutKey = key;
                int[] b = m.box;
                site.Bounds = new Rectangle(b[0],b[1],b[2],b[3]);
                Region old = site.Region;
                var reg = new Region(site.ClientRectangle);
                if (m.cuts != null) foreach (int[] a in m.cuts) {
                    if (a.Length < 4) continue;
                    var r = new Rectangle(a[0]-b[0],a[1]-b[1],a[2],a[3]);
                    int d = a.Length < 5 ? 0 : Math.Min(Math.Min(r.Width,r.Height),a[4]*2);
                    if (d < 2) { reg.Exclude(r); continue; }
                    using (var path = new System.Drawing.Drawing2D.GraphicsPath()) {
                        path.AddArc(r.Left,r.Top,d,d,180,90);
                        path.AddArc(r.Right-d,r.Top,d,d,270,90);
                        path.AddArc(r.Right-d,r.Bottom-d,d,d,0,90);
                        path.AddArc(r.Left,r.Bottom-d,d,d,90,90);
                        path.CloseFigure();
                        reg.Exclude(path);
                    }
                }
                site.Region = reg;
                if (old != null) old.Dispose();
            }
            ShowActive();
        }

        private void HideSite()
        {
            // A child reports Visible=false whenever its parent is hidden,
            // even when it would otherwise reappear on the next tab switch.
            foreach (var page in pages.Values) page.View.Visible = false;
            site.Visible = false;
        }

        private void ShowActive()
        {
            Page p;
            if (!pages.TryGetValue(visible,out p) || !p.Ready) { HideSite(); return; }
            foreach (var page in pages.Values) {
                if (page != p) page.View.Visible = false;
            }
            p.View.Visible = true;
            if (site.Controls.GetChildIndex(p.View)!=0) p.View.BringToFront();
            site.Visible = true;
        }

        private async void ClearBrowser()
        {
            if (clearing) return;
            clearing = true;
            WebView2 temp = null;
            try {
                foreach (int id in new List<int>(pages.Keys)) DestroyPage(id);
                temp = NewView();
                var env = await BrowserEnvironment();
                if (closing) return;
                await temp.EnsureCoreWebView2Async(env);
                if (closing) return;
                await temp.CoreWebView2.Profile.ClearBrowsingDataAsync();
                Send(new {type="cleared",ok=true});
            } catch { Send(new {type="cleared",ok=false}); }
            finally {
                if (temp != null) temp.Dispose();
                clearing = false;
            }
        }
    }
}
