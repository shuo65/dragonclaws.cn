/* 龙爪中国网 · 公共脚本：主题切换 / 返回顶部 / 导航显隐 / 复制命令 / 年份
   纯前端、无外部依赖；元素缺失时静默降级 */
(function () {
  'use strict';

  /* ---------- 主题切换（亮色 ⇄ 暗色直接翻转；手动选择存本地，未存回退系统） ---------- */
  var root = document.documentElement;

  function currentIsDark() {
    return root.getAttribute('data-bs-theme') === 'dark';
  }

  function applyTheme(isDark) {
    root.setAttribute('data-bs-theme', isDark ? 'dark' : 'light');
    var icon = document.getElementById('darkModeIcon');
    var btn = document.getElementById('darkModeToggle');
    if (icon) icon.textContent = isDark ? '☀️' : '🌙';
    if (btn) {
      btn.setAttribute('title', isDark ? '当前暗色，点击切换亮色' : '当前亮色，点击切换暗色');
      btn.classList.add('visible');
    }
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem('theme'); } catch (e) {}
    var dark;
    if (saved === 'dark') dark = true;
    else if (saved === 'light') dark = false;
    else dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(dark);

    var toggle = document.getElementById('darkModeToggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        var next = !currentIsDark();
        try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch (e) {}
        applyTheme(next);
      });
    }
  }

  /* ---------- 返回顶部 + 滚动显隐导航 ---------- */
  function initScroll() {
    var backBtn = document.getElementById('backToTop');
    var navbar = document.querySelector('.navbar');
    var lastY = 0;

    window.addEventListener('scroll', function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (backBtn) backBtn.classList.toggle('visible', y > 300);
      if (navbar) {
        if (y > lastY && y > 120) navbar.classList.add('navbar-hidden');
        else navbar.classList.remove('navbar-hidden');
      }
      lastY = y;
    }, { passive: true });

    if (backBtn) {
      backBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  /* ---------- 命令复制：Clipboard API + execCommand 兜底 ---------- */
  function showCopyState(btn, ok) {
    var original = btn.textContent;
    btn.textContent = ok ? '✓ 已复制' : '复制失败';
    btn.style.background = ok ? '#198754' : '#dc3545';
    setTimeout(function () {
      btn.textContent = original;
      btn.style.background = '';
    }, 1500);
  }

  function fallbackCopy(btn, cmd) {
    var ta = document.createElement('textarea');
    ta.value = cmd;
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.width = '2em';
    ta.style.height = '2em';
    ta.style.padding = '0';
    ta.style.border = 'none';
    ta.style.outline = 'none';
    ta.style.boxShadow = 'none';
    ta.style.background = 'transparent';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      showCopyState(btn, document.execCommand('copy'));
    } catch (e) {
      showCopyState(btn, false);
    }
    document.body.removeChild(ta);
  }

  window.copyCmd = function (btn, cmd) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(cmd).then(function () {
        showCopyState(btn, true);
      }).catch(function () { fallbackCopy(btn, cmd); });
    } else {
      fallbackCopy(btn, cmd);
    }
  };

  /* 从指定 code-block 容器 id 中读取 code 文本并复制（gateway 步骤命令） */
  window.copyCode = function (elementId) {
    var block = document.getElementById(elementId);
    if (!block) return;
    var code = block.querySelector('code');
    var btn = block.querySelector('.copy-btn');
    var text = code ? code.innerText : '';
    if (!btn) {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showCopyState(btn, true);
      }).catch(function () { fallbackCopy(btn, text); });
    } else {
      fallbackCopy(btn, text);
    }
  };

  /* 旧页面别名：兼容 onclick="copy(this,'...')" */
  window.copy = window.copyCmd;

  /* ---------- 访问计数兜底：第三方脚本失败时显示 — ---------- */
  function initCounter() {
    var ids = ['busuanzi_today_uv', 'busuanzi_today_pv', 'busuanzi_site_uv', 'busuanzi_site_pv'];
    var spans = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!spans.length) return;
    setTimeout(function () {
      spans.forEach(function (el) {
        var t = (el.textContent || '').trim();
        if (!t || t === '加载中...' || t === 'NaN' || t.indexOf('禁用') !== -1) el.textContent = '—';
      });
    }, 6000);
  }

  /* ---------- PWA：添加到桌面 / Service Worker ---------- */
  var deferredInstall = null;

  function pwaToast(msg) {
    var t = document.getElementById('pwa-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'pwa-toast';
      t.style.cssText = 'position:fixed;left:50%;bottom:80px;transform:translateX(-50%);background:rgba(20,28,38,.92);color:#fff;padding:.6rem 1rem;border-radius:10px;font-size:.85rem;z-index:2000;max-width:86vw;text-align:center;';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.remove(); }, 2400);
  }

  function initInstall() {
    var btn = document.getElementById('installApp');
    if (!btn) return;
    var standalone = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    if (standalone) { btn.hidden = true; return; }
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredInstall = e;
      btn.hidden = false;
    });
    window.addEventListener('appinstalled', function () {
      btn.hidden = true;
      pwaToast('已添加到桌面');
    });
    btn.addEventListener('click', function () {
      if (deferredInstall) {
        deferredInstall.prompt();
        deferredInstall.userChoice.finally(function () {
          deferredInstall = null;
          btn.hidden = true;
        });
      } else {
        pwaToast('请用浏览器菜单选择「添加到桌面 / 添加到主屏幕」');
      }
    });
  }

  function initSW() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw.js').catch(function () {});
      });
    }
  }

  /* ---------- 页脚年份 ---------- */
  function initYear() {
    var el = document.querySelector('footer.site-footer .js-year, footer p.text-center.small');
    if (el) el.textContent = '© ' + new Date().getFullYear() + ' 龙爪中国网. All rights reserved.';
  }

  function start() {
    initTheme();
    initScroll();
    initYear();
    initCounter();
    initInstall();
    initSW();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
