/* 作品展示：列表渲染 + 通用详情页 + 分享/二维码（纯前端，无后端） */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function sortWorks(list) {
    return list.slice().sort(function (a, b) {
      const o = (a.order || 99) - (b.order || 99);
      if (o !== 0) return o;
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
  }

  function toast(msg) {
    let el = document.querySelector('.sc-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'sc-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function badge(w) {
    let html = '<span class="badge bg-primary">' + esc(w.kind || '作品') + '</span>';
    if (w.category) html += '<span class="badge bg-secondary">' + esc(w.category) + '</span>';
    html += '<span class="badge bg-warning text-dark">' + esc(w.version) + '</span>';
    return '<div class="sc-badges">' + html + '</div>';
  }

  function detailHref(w, base) {
    return (base === 'home' ? 'showcase/' : '') + 'detail.html?id=' + esc(w.id);
  }
  function playHref(w, base) {
    return (base === 'home' ? 'showcase/' : '') + 'games/' + esc(w.slug) + '.html';
  }

  function card(w, base) {
    const author = w.author && w.author.nickname ? esc(w.author.nickname) : '';
    const meta = (author ? '✍️ ' + author + ' · ' : '') + '📅 ' + esc(w.date);
    return (
      '<article class="sc-card" data-id="' + esc(w.id) + '" onclick="location.href=\'' + detailHref(w, base) + '\'">' +
      '<div class="sc-cover"><span class="sc-emoji">' + esc(w.emoji || '🎮') + '</span></div>' +
      '<div class="sc-body">' +
      badge(w) +
      '<h3 class="sc-title">' + esc(w.title) + '</h3>' +
      '<p class="sc-tagline">' + esc(w.tagline) + '</p>' +
      '<div class="sc-meta">' + meta + '</div>' +
      '<div class="sc-actions">' +
      '<a class="btn btn-primary btn-sm" href="' + playHref(w, base) + '" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">▶ 运行</a>' +
      '<a class="btn btn-outline-primary btn-sm" href="' + detailHref(w, base) + '" onclick="event.stopPropagation()">详情</a>' +
      '</div>' +
      '</div></article>'
    );
  }

  async function loadData(url) {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('data not found');
    const data = await resp.json();
    return sortWorks((data.works || []).filter(function (w) { return w.status === 'published'; }));
  }

  function renderGrids() {
    const boxes = document.querySelectorAll('.sc-grid');
    boxes.forEach(function (box) {
      const base = box.dataset.base || 'gallery';
      const url = box.dataset.url || 'data.json';
      const limit = parseInt(box.dataset.limit || '0', 10);
      loadData(url).then(function (works) {
        if (limit > 0) works = works.slice(0, limit);
        box.innerHTML = works.map(function (w) { return card(w, base); }).join('');
      }).catch(function () {
        /* 保留静态兜底内容 */
      });
    });
  }

  /* ---------- 详情页 ---------- */

  function versionList(w) {
    if (!w.versions || !w.versions.length) return '';
    const items = w.versions.map(function (v) {
      return '<li><strong>' + esc(v.version) + '</strong>（' + esc(v.date) + '）：' + esc(v.note) + '</li>';
    }).join('');
    return '<div class="sc-versions"><strong>版本记录</strong><ul>' + items + '</ul></div>';
  }

  function authorBlock(w) {
    if (!w.author) return '';
    const a = w.author;
    let html = '<div class="sc-author">';
    html += '<span>作者：<strong>' + esc(a.nickname || '匿名') + '</strong></span>';
    if (a.age != null) html += '<span>年龄：<strong>' + esc(a.age) + ' 岁</strong></span>';
    if (a.role) html += '<span>身份：<strong>' + esc(a.role) + '</strong></span>';
    html += '</div>';
    return html;
  }

  function renderDetail(w) {
    document.title = w.title + ' - 龙爪中国网';
    const box = document.getElementById('sc-detail');
    box.innerHTML =
      '<div class="sc-detail">' +
      '<div class="sc-detail-cover"><span>' + esc(w.emoji || '🎮') + '</span></div>' +
      '<div class="sc-detail-body">' +
      '<div class="sc-badges">' +
      '<span class="badge bg-primary">' + esc(w.kind || '作品') + '</span>' +
      (w.category ? '<span class="badge bg-secondary">' + esc(w.category) + '</span>' : '') +
      '<span class="badge bg-warning text-dark">' + esc(w.version) + '</span>' +
      '</div>' +
      '<h1 class="sc-detail-title">' + esc(w.title) + '</h1>' +
      '<p class="sc-detail-desc">' + esc(w.description || w.tagline).replace(/\n/g, '<br>') + '</p>' +
      authorBlock(w) +
      versionList(w) +
      '<div class="sc-share-row">' +
      '<a class="btn btn-primary btn-sm" href="games/' + esc(w.slug) + '.html" target="_blank" rel="noopener noreferrer">▶ 在线试玩</a>' +
      '<button type="button" class="btn btn-outline-primary btn-sm" id="sc-share-btn">分享链接</button>' +
      '<button type="button" class="btn btn-outline-primary btn-sm" id="sc-qr-btn">下载二维码</button>' +
      '</div>' +
      '</div></div>';

    bindShare(w);
  }

  function currentUrl() {
    return location.origin + location.pathname + location.search;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
  }

  function wrapLines(ctx, text, maxWidth, size, weight) {
    ctx.font = weight + ' ' + size + 'px sans-serif';
    const lines = [];
    let line = '';
    for (const ch of String(text)) {
      if (ch === '\n') { lines.push(line); line = ''; continue; }
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = ch; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function buildQrCard(w, url) {
    return new Promise(function (resolve, reject) {
      const holder = document.createElement('div');
      holder.style.display = 'none';
      document.body.appendChild(holder);
      new QRCode(holder, {
        text: url,
        width: 320,
        height: 320,
        colorDark: '#1f202a',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.M
      });
      setTimeout(function () {
        try {
          const qr = holder.querySelector('canvas');
          if (!qr) throw new Error('no qr canvas');
          const W = 640, pad = 36;
          const probe = document.createElement('canvas').getContext('2d');
          const titleLines = wrapLines(probe, w.title, W - pad * 2, 30, 'bold');
          const author = w.author ? (w.author.nickname || '匿名') : '匿名';
          const sub = '作者：' + author + '　·　' + (w.version || '');
          const host = location.hostname;
          const hostLines = wrapLines(probe, host, W - pad * 2, 16, 'normal');
          const titleH = titleLines.length * 38;
          const subH = 26, qrSize = 340, siteH = 30;
          const hostH = hostLines.length * 22;
          const H = pad + titleH + subH + 24 + qrSize + 20 + siteH + 12 + hostH + pad;
          const c = document.createElement('canvas');
          c.width = W; c.height = H;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#2A5CAA';
          ctx.fillRect(0, 0, W, 10);
          ctx.textAlign = 'center';
          // 标题
          ctx.fillStyle = '#1f202a';
          titleLines.forEach(function (line, i) {
            ctx.font = 'bold 30px sans-serif';
            ctx.fillText(line, W / 2, pad + 30 + i * 38);
          });
          // 作者 / 版本
          ctx.font = '18px sans-serif';
          ctx.fillStyle = '#6b7280';
          ctx.fillText(sub, W / 2, pad + titleH + 18);
          // 二维码
          const qy = pad + titleH + subH + 24;
          ctx.drawImage(qr, (W - qrSize) / 2, qy, qrSize, qrSize);
          // 站点名
          ctx.font = 'bold 22px sans-serif';
          ctx.fillStyle = '#2A5CAA';
          const sy = qy + qrSize + 20;
          ctx.fillText('龙爪中国网', W / 2, sy + 22);
          // 域名
          ctx.font = '16px sans-serif';
          ctx.fillStyle = '#6b7280';
          hostLines.forEach(function (line, i) {
            ctx.fillText(line, W / 2, sy + siteH + 12 + i * 22);
          });
          holder.remove();
          resolve(c);
        } catch (e) {
          holder.remove();
          reject(e);
        }
      }, 80);
    });
  }

  function qrFileName(w) {
    const author = w.author ? (w.author.nickname || '匿名') : '匿名';
    const clean = function (s) {
      return String(s).replace(/[\\/:*?"<>|#&]+/g, '_').replace(/\s+/g, '');
    };
    const host = location.hostname;
    return clean(w.title) + '（作者：' + clean(author) + '）_' + clean(w.version || 'v1.0') + ' 龙爪中国网' + host + '.png';
  }

  function bindShare(w) {
    const shareText = w.title + '｜' + (w.tagline || '');
    const url = currentUrl();
    let qrCard = null;

    document.getElementById('sc-share-btn').addEventListener('click', async function () {
      if (navigator.share) {
        try {
          await navigator.share({ title: w.title, text: shareText, url: url });
        } catch (e) { /* 用户取消 */ }
      } else if (await copyText(url)) {
        toast('链接已复制，可粘贴转发');
      } else {
        toast('复制失败，请手动复制地址栏链接');
      }
    });

    const qrBtn = document.getElementById('sc-qr-btn');
    const mask = document.getElementById('sc-qr-modal');
    const qrBox = document.getElementById('sc-qr-box');
    qrBtn.addEventListener('click', function () {
      if (typeof QRCode === 'undefined') {
        toast('二维码加载失败，可复制链接分享');
        return;
      }
      qrBox.innerHTML = '';
      buildQrCard(w, url).then(function (canvas) {
        qrCard = canvas;
        const img = document.createElement('img');
        img.src = canvas.toDataURL('image/png');
        img.alt = '作品二维码';
        qrBox.appendChild(img);
        mask.classList.add('show');
      }).catch(function () {
        toast('二维码生成失败，可复制链接分享');
      });
    });
    document.getElementById('sc-qr-close').addEventListener('click', function () {
      mask.classList.remove('show');
    });
    mask.addEventListener('click', function (e) {
      if (e.target === mask) mask.classList.remove('show');
    });
    document.getElementById('sc-qr-download').addEventListener('click', function () {
      if (!qrCard) { toast('二维码尚未生成'); return; }
      const a = document.createElement('a');
      a.href = qrCard.toDataURL('image/png');
      a.download = qrFileName(w);
      a.click();
    });
  }

  async function initDetail() {
    const box = document.getElementById('sc-detail');
    if (!box) return;
    const id = new URLSearchParams(location.search).get('id');
    try {
      const works = await loadData('data.json');
      const w = works.find(function (x) { return x.id === id; });
      if (!w) {
        box.innerHTML = '<div class="sc-detail"><div class="sc-detail-body"><h1 class="sc-detail-title">作品不存在</h1><p class="text-muted">该作品可能已下架。</p><a class="btn btn-outline-primary btn-sm" href="index.html">返回作品展示</a></div></div>';
        return;
      }
      renderDetail(w);
    } catch (e) {
      box.innerHTML = '<div class="sc-detail"><div class="sc-detail-body"><p class="text-muted">作品加载失败，请稍后重试。</p><a class="btn btn-outline-primary btn-sm" href="index.html">返回作品展示</a></div></div>';
    }
  }

  function init() {
    renderGrids();
    initDetail();
  }

  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
