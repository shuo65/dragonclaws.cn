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

  function roundedRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function buildQrCard(w, url) {
    return new Promise(function (resolve, reject) {
      const holder = document.createElement('div');
      holder.style.display = 'none';
      document.body.appendChild(holder);
      const frameBg = '#F7FAFE';
      const frameInner = 640 - 40 * 2;
      const framePad = 40;
      const qrSize = frameInner - framePad * 2;
      new QRCode(holder, {
        text: url,
        width: qrSize,
        height: qrSize,
        colorDark: '#1B2430',
        colorLight: frameBg,
        correctLevel: QRCode.CorrectLevel.M
      });
      setTimeout(function () {
        try {
          const qr = holder.querySelector('canvas');
          if (!qr) throw new Error('no qr canvas');
          const W = 640, pad = 40;
          const probe = document.createElement('canvas').getContext('2d');
          const emoji = w.emoji || '🎮';
          const titleText = emoji + ' ' + w.title;
          const titleLines = wrapLines(probe, titleText, W - pad * 2, 30, 'bold');
          const author = w.author ? (w.author.nickname || '匿名') : '匿名';
          const sub = '作者：' + author + '　·　' + (w.version || 'v1.0');
          const host = location.hostname;
          const hostLines = wrapLines(probe, host, W - pad * 2, 15, 'normal');

          const primary = '#2A5CAA', primarySoft = '#E8EFF9';
          const text1 = '#1B2430', text2 = '#5F6B7A';
          const frameBorder = '#E2EBF5';

          const kickerH = 26, titleLH = 40, pillH = 36;
          const footerBrandH = 28, footerHostH = 22;
          const gap1 = 16, gap2 = 18, gap3 = 22, gap4 = 18, gap5 = 14;

          const titleH = titleLines.length * titleLH;
          const pillW = Math.min(probe.measureText(sub).width + 36, W - pad * 2);
          const frameH = framePad * 2 + qrSize;
          const footerH = footerBrandH + 8 + hostLines.length * footerHostH;
          const H = pad + kickerH + gap1 + titleH + gap2 + pillH + gap3 + frameH + gap4 + footerH + pad;

          const c = document.createElement('canvas');
          c.width = W; c.height = H;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, W, H);
          ctx.textAlign = 'center';

          let y = pad;
          // 顶部小标
          ctx.font = 'bold 15px sans-serif';
          ctx.fillStyle = primary;
          ctx.fillText('小游戏作品 · 扫码体验', W / 2, y + 16);
          y += kickerH + gap1;
          // 标题
          ctx.font = 'bold 30px sans-serif';
          ctx.fillStyle = text1;
          titleLines.forEach(function (line, i) {
            ctx.fillText(line, W / 2, y + 30 + i * titleLH);
          });
          y += titleH + gap2;
          // 作者 / 版本 胶囊
          ctx.fillStyle = primarySoft;
          roundedRect(ctx, (W - pillW) / 2, y, pillW, pillH, pillH / 2);
          ctx.fill();
          ctx.font = '17px sans-serif';
          ctx.fillStyle = primary;
          ctx.fillText(sub, W / 2, y + pillH / 2 + 6);
          y += pillH + gap3;
          // 二维码圆角框架（二维码左右对称居中）
          const qrX = pad + (frameInner - qrSize) / 2;
          ctx.fillStyle = frameBg;
          roundedRect(ctx, pad, y, W - pad * 2, frameH, 24);
          ctx.fill();
          ctx.strokeStyle = frameBorder;
          ctx.lineWidth = 1.5;
          roundedRect(ctx, pad, y, W - pad * 2, frameH, 24);
          ctx.stroke();
          ctx.drawImage(qr, qrX, y + framePad, qrSize, qrSize);
          y += frameH + gap4;
          // 品牌落款
          ctx.font = 'bold 21px sans-serif';
          ctx.fillStyle = primary;
          ctx.fillText('⚔ 龙爪中国网', W / 2, y + 21);
          y += footerBrandH + 8;
          ctx.font = '15px sans-serif';
          ctx.fillStyle = text2;
          hostLines.forEach(function (line, i) {
            ctx.fillText(line, W / 2, y + 15 + i * footerHostH);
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

  function envInfo() {
    const ua = navigator.userAgent || '';
    return {
      wechat: /MicroMessenger/i.test(ua),
      ios: /iP(hone|ad|od)/i.test(ua),
      coarse: !!(window.matchMedia && matchMedia('(pointer: coarse)').matches)
    };
  }

  function canvasFile(canvas, name) {
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) {
        if (!blob) { resolve(null); return; }
        resolve(new File([blob], name, { type: 'image/png' }));
      }, 'image/png');
    });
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
    const downloadBtn = document.getElementById('sc-qr-download');
    const shareBtn = document.getElementById('sc-qr-share');
    const hint = document.getElementById('sc-qr-hint');
    const env = envInfo();

    function qrHintText() {
      if (env.wechat) return '在微信中长按二维码图片，可选择「保存到相册」或「转发给朋友」';
      if (env.ios) return '长按二维码图片，选择「存储到相册」即可保存';
      if (env.coarse) return '可长按图片保存到相册，或点「分享到…」转发';
      return '';
    }

    function setupQrActions() {
      shareBtn.hidden = !navigator.share;
      const text = qrHintText();
      hint.hidden = !text;
      hint.textContent = text;
    }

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
        setupQrActions();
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

    downloadBtn.addEventListener('click', function () {
      if (!qrCard) { toast('二维码尚未生成'); return; }
      const dataUrl = qrCard.toDataURL('image/png');
      // iOS Safari / 微信内浏览器不支持直接下载，长按弹层内图片保存
      if (env.ios || env.wechat) {
        window.open(dataUrl, '_blank');
        hint.hidden = false;
        hint.textContent = env.wechat
          ? '长按上方二维码图片，可选择「保存到相册」或「转发给朋友」'
          : '长按上方二维码图片，选择「存储到相册」即可保存';
        return;
      }
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = qrFileName(w);
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast('二维码已开始保存');
    });

    shareBtn.addEventListener('click', async function () {
      if (!qrCard) return;
      const file = await canvasFile(qrCard, qrFileName(w));
      try {
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: w.title, text: shareText });
        } else if (navigator.share) {
          await navigator.share({ title: w.title, text: shareText, url: url });
        } else if (await copyText(url)) {
          toast('链接已复制，可粘贴转发');
        } else {
          toast('当前浏览器不支持直接分享，请复制链接');
        }
      } catch (e) { /* 用户取消分享 */ }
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
