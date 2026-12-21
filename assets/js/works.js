/* 孩子作品板块：从 works/data.json 渲染卡片
 * 首页容器：data-mode="home" data-limit="3"（只取前 N 个，一行）
 * 合集页容器：data-mode="gallery"（展示全部）
 * 排序：order 升序，相同 order 按日期新的在前；顺序在 data.json 里调整即可。
 */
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

  function badges(w) {
    return (
      '<div class="work-badges">' +
      '<span class="badge bg-primary">' + esc(w.type) + '</span>' +
      '<span class="badge bg-secondary">' + esc(w.tool) + '</span>' +
      '<span class="badge bg-warning text-dark">' + esc(w.version) + '</span>' +
      '</div>'
    );
  }

  function homeCard(w) {
    return (
      '<article class="work-card" id="' + esc(w.id) + '-home">' +
      '<div class="work-cover"><span class="work-cover-emoji">' + esc(w.emoji) + '</span></div>' +
      '<div class="work-body">' +
      badges(w) +
      '<h3 class="work-title">' + esc(w.title) + '</h3>' +
      '<p class="work-tagline">' + esc(w.tagline) + '</p>' +
      '<div class="work-meta">📅 ' + esc(w.date) + '</div>' +
      '<div class="work-actions">' +
      '<a class="btn btn-primary btn-sm" href="works/games/' + esc(w.slug) + '.html" target="_blank" rel="noopener noreferrer">▶️ 在线试玩</a>' +
      '<a class="btn btn-outline-primary btn-sm" href="works/index.html#' + esc(w.id) + '">详情</a>' +
      '</div>' +
      '</div></article>'
    );
  }

  function versionList(w) {
    if (!w.versions || !w.versions.length) return '';
    var items = w.versions.map(function (v) {
      return '<li><strong>' + esc(v.version) + '</strong>（' + esc(v.date) + '）：' + esc(v.note) + '</li>';
    }).join('');
    return '<div class="work-versions"><strong>版本记录</strong><ul>' + items + '</ul></div>';
  }

  function galleryCard(w) {
    return (
      '<article class="work-card" id="' + esc(w.id) + '">' +
      '<div class="work-cover"><span class="work-cover-emoji">' + esc(w.emoji) + '</span></div>' +
      '<div class="work-body">' +
      badges(w) +
      '<h2 class="work-title">' + esc(w.title) + '</h2>' +
      '<p class="work-tagline">' + esc(w.tagline) + '</p>' +
      '<p class="small text-muted">' + esc(w.description) + '</p>' +
      '<div class="work-meta">📅 发布于 ' + esc(w.date) + '</div>' +
      '<div class="work-actions">' +
      '<a class="btn btn-primary btn-sm" href="games/' + esc(w.slug) + '.html" target="_blank" rel="noopener noreferrer">▶️ 在线试玩</a>' +
      '</div>' +
      versionList(w) +
      '</div></article>'
    );
  }

  async function init() {
    var boxes = document.querySelectorAll('.works-grid');
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      var mode = box.dataset.mode || 'gallery';
      var url = box.dataset.url || 'data.json';
      var data;
      try {
        var resp = await fetch(url);
        if (!resp.ok) throw new Error('works data not found');
        data = await resp.json();
      } catch (e) {
        return; // 数据加载失败时保留页面内的静态兜底卡片
      }
      var works = sortWorks(data.works || []).filter(function (w) { return w.status === 'published'; });
      if (mode === 'home') {
        var limit = parseInt(box.dataset.limit || '3', 10);
        works = works.slice(0, limit);
      }
      box.innerHTML = works.map(function (w) {
        return mode === 'home' ? homeCard(w) : galleryCard(w);
      }).join('');
    }
  }

  if (document.readyState !== 'loading') {
    init();
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
