#if QA
using System;
using System.Text;
using System.IO;
using System.Drawing;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace MiniOS
{
    internal sealed partial class Desktop
    {
        private string shots;
        private float testDpi;
        private Timer deadline;
        private void SetupTest(float dpi)
        {
            shots = AppDomain.CurrentDomain.BaseDirectory;
            testDpi=dpi;
            ShowInTaskbar=false;
            Opacity=0.01;
            Location=new Point(-20000,-20000);
            Size=new Size((int)(1280*dpi),(int)(800*dpi));
            File.WriteAllText(Path.Combine(shots,"results.log"),"Boot DPI "+dpi+" size "+Size+"\r\n");
            deadline=new Timer {Interval=75000};
            deadline.Tick+=delegate { Log("TIMEOUT"); Environment.ExitCode=2; Close(); };
            deadline.Start();
        }
        private void Log(string text) { File.AppendAllText(Path.Combine(shots,"results.log"),text+"\r\n"); }
        private void PrepareTestWeb(CoreWebView2 c)
        {
            c.AddWebResourceRequestedFilter("https://example.test/*",CoreWebView2WebResourceContext.All);
            c.WebResourceRequested += delegate(object s,CoreWebView2WebResourceRequestedEventArgs e) {
                if (!e.Request.Uri.StartsWith("https://example.test/")) return;
                string text = "<!doctype html><meta charset=utf-8><title>Test " + (e.Request.Uri.EndsWith("two")?"Two":"One") +
                    "</title><h1>Mini OS WebView2</h1><a id='two' href='/two'>Two</a><p>Browser document.</p>";
                e.Response = c.Environment.CreateWebResourceResponse(new MemoryStream(Encoding.UTF8.GetBytes(text)),200,"OK","Content-Type: text/html; charset=utf-8");
            };
        }
        private async Task<string> JS(string code) { return await shell.CoreWebView2.ExecuteScriptAsync(code); }
        private async Task Assert(string label,string check)
        {
            string result=await JS("Boolean("+check+")");
            Log((result=="true"?"PASS ":"FAIL ")+label+" = "+result);
            if(result!="true") throw new Exception(label+"  "+check);
        }
        private async Task Shot(string name)
        {
            await Task.Delay(340);
            using(var f=File.Create(Path.Combine(shots,name+".png"))) await shell.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            Log("Shot "+name);
        }
        private async Task WaitPage(string part)
        {
            for(int n=0;n<80;n++){
                if(await JS("!current().busy && current().title.includes('"+part+"')")=="true" && site.Visible)return;
                await Task.Delay(125);
            }
            Log(await JS("current()"));throw new Exception("Page load "+part);
        }
        private async void Test()
        {
            try {
                Log(await JS("[document.readyState,window.innerWidth,window.innerHeight,window.devicePixelRatio,system]"));
                if (await JS("!!read('note','')")=="true")
                    await Assert("data retained on restart","read('note','')==='测试保存 ✓' && read('favorites',[]).length===1 && prefs.wall==='lake'");
                await JS("Object.assign(prefs,defaults); appearance();");
                await Shot("Desktop");
                await Assert("wallpaper and shortcuts","$('#wall').classList.contains('lake') && $$('.shortcut').length===4 && $('#bigTime').textContent");
                await JS("$('[data-dock=start]').click()");
                await Shot("Menu");
                await JS("$('.launchGrid button[data-open=settings]').click()");
                await Shot("Settings");
                await JS("$('[data-v=dark]').click();$('[data-v=forest]').click();$('[data-toggle=clock]').click()");
                await Assert("settings saved","read('prefs',{}).theme==='dark' && $('#clock').hidden && $('#wall').classList.contains('forest')");
                await Shot("Dark");
                await JS("$('[data-v=light]').click();$('[data-v=lake]').click();$('[data-toggle=clock]').click();$('[data-section=globe]').click()");
                await Shot("BrowserSettings");
                await JS("$('[data-section=info]').click();$('#licenses').click()");
                await Task.Delay(200);
                await Assert("notices","$('pre')?.textContent.includes('Microsoft Corporation')");
                await JS("closeWin('settings');$('[data-dock=browser]').click()");
                await Shot("Browser");
                await Assert("address/search","parseWeb('example.com')==='https://example.com/' && parseWeb('中文').includes(encodeURIComponent('中文')) && parseWeb('javascript:1')===null");
                await JS("$('#url').value='https://example.test/one';$('#address').requestSubmit()");
                await WaitPage("One");
                var p=pages[visible];
                Log("Web panel "+site.Bounds);
                if (!p.View.Visible)throw new Exception("Native WebView not visible");
                await Assert("native page","current().url==='https://example.test/one'&&!current().home");
                using(var f=File.Create(Path.Combine(shots,"Web.png")))await p.View.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
                await p.View.CoreWebView2.ExecuteScriptAsync("document.querySelector('#two').click()");
                await WaitPage("Two");
                await JS("$('#back').click()");
                await WaitPage("One");
                await JS("$('#forward').click()");
                await WaitPage("Two");
                Log("PASS page history");
                await JS("favorites=[];$('#star').click();$('#favList').click()");
                await Assert("bookmarks","read('favorites',[]).length===1 && !!$('[data-fav]')");
                await JS("dismiss();openApp('settings')");
                await Task.Delay(350);
                if (site.Region.IsVisible(site.Width/2,site.Height/2)) throw new Exception("Missing clipping");
                Log("PASS clipping");
                await JS("hideWin('settings');$('#newTab').click()");
                await Task.Delay(150);
                await Assert("new tab","tabs.length===2&&current().home");
                if(site.Visible)throw new Exception("Site should be hidden");
                await JS("openWeb('https://example.test/one')");
                await WaitPage("One");
                await Task.Delay(100);
                Log("After navigation: " + pages.Count + " pages, selected=" + visible + " initial=" + p.Id + " initial visible=" + p.View.Visible);
                if(pages.Count!=2 || p.View.Visible)throw new Exception("Inactive tab should be hidden");
                await JS("$('.tab').click()");
                await WaitPage("Two");
                if(!p.View.Visible)throw new Exception("Returned tab should be visible");
                Log("PASS independent tab views");
                await JS("hideWin('browser')");
                await Task.Delay(100);
                if(site.Visible)throw new Exception("Minimize failed");
                await JS("openApp('browser');toggleMax(win.browser)");
                await Task.Delay(150);
                await Assert("maximize","win.browser.offsetWidth===space.clientWidth");
                await JS("toggleMax(win.browser);openApp('notes');$('#note').value='测试保存 ✓';$('#note').dispatchEvent(new Event('input'));closeWin('notes');openApp('notes')");
                await Assert("local note","$('#note').value==='测试保存 ✓'");
                await JS("openApp('calc');['7','*','8','Enter'].forEach(calcKey)");
                await Assert("calculator","$('#result').textContent==='56'");
                await JS("showDesktop();$('#barTime').click()");
                await Shot("Calendar");
                await JS("openApp('settings');settingsPage('globe');$('#clearData').click();$('#doClear').click()");
                for(int i=0;i<80&&await JS("clearing")=="true";i++)await Task.Delay(100);
                await Assert("clear only browser data","!clearing && $('#toast').textContent==='浏览数据已清除' && read('favorites',[]).length===1 && read('note','')==='测试保存 ✓'");
                await JS("closeWin('browser');closeWin('notes');closeWin('calc');");
                await Task.Delay(2650);
                Size=new Size((int)(760*testDpi),(int)(495*testDpi));
                await Task.Delay(230);
                await JS("openApp('settings')");
                await Shot("Small");
                await JS("closeWin('settings');openApp('browser')");
                await Shot("SmallBrowser");
                await JS("for(let n=0;n<19;n++)newTab()");
                await Assert("many tabs","tabs.length===20 && $('#tabs .active').getBoundingClientRect().right<=$('#tabs').getBoundingClientRect().right+1");
                await JS("browserKey('Tab',true,false,false)");
                await Assert("cycle tabs","selected===tabs[0].id && $('#tabs').scrollLeft<2");
                await JS("closeWin('browser'); openApp('settings'); closeWin('settings');$('#brand').click();$('#find').value='设置';$('#find').dispatchEvent(new Event('input'))");
                await Assert("start search","$$('.launchGrid button:not([hidden])').length===1 && $('.launchGrid button:not([hidden])').dataset.open==='settings'");
                Log("DONE");
            } catch(Exception ex) {Log(ex.ToString());Environment.ExitCode=1;}
            finally{deadline.Stop();Close();}
        }
    }
}
#endif
