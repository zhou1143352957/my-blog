(function () {
  'use strict';

  var STORAGE_KEY = 'craft3d.theme_mode';
  var SCHEME_KEY = 'craft3d.color_scheme';
  var CFG = window.__CRAFT3D_CONFIG__ || {};
  var getDateTheme = window.__CRAFT3D_GET_DATE_THEME__ || function () {
    var m = new Date().getMonth() + 1;
    return [10, 11, 12, 1, 2, 3].indexOf(m) !== -1 ? 'yarn' : 'clay';
  };

  /* ------------------------------------------------------------------------
   * 1. Dual 3D Theme Switcher + Light/Dark Mode + Seasonal Auto-Schedule Sync
   * ------------------------------------------------------------------------ */
  function applyScheme(scheme, persist) {
    var resolved = scheme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-color-scheme', resolved);
    if (persist) {
      try { localStorage.setItem(SCHEME_KEY, resolved); } catch (e) {}
    }
    syncThemeUI(
      document.documentElement.getAttribute('data-theme') || 'yarn',
      document.documentElement.getAttribute('data-theme-mode') || 'auto',
      resolved
    );
    window.dispatchEvent(new CustomEvent('craft3d:schemechange', {
      detail: { scheme: resolved }
    }));
  }

  function applyTheme(mode, persist) {
    var resolved = (mode === 'yarn' || mode === 'clay') ? mode : getDateTheme(new Date());
    var actualMode = (mode === 'yarn' || mode === 'clay') ? mode : 'auto';

    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('data-theme-mode', actualMode);

    var fav = document.getElementById('site-favicon');
    if (fav) fav.href = '/assets/themes/' + resolved + '/img/logo-mark.webp';

    if (persist) {
      try {
        if (actualMode === 'auto') {
          localStorage.removeItem(STORAGE_KEY);
        } else {
          localStorage.setItem(STORAGE_KEY, actualMode);
        }
      } catch (e) {}
    }

    syncThemeUI(
      resolved,
      actualMode,
      document.documentElement.getAttribute('data-color-scheme') || 'light'
    );
    window.dispatchEvent(new CustomEvent('craft3d:themechange', {
      detail: { theme: resolved, mode: actualMode }
    }));
  }

  function syncThemeUI(resolved, mode, scheme) {
    var btns = document.querySelectorAll('[data-set-theme]');
    btns.forEach(function (btn) {
      var val = btn.getAttribute('data-set-theme');
      if (val === 'auto') {
        btn.classList.toggle('is-active', mode === 'auto');
      } else {
        btn.classList.toggle('is-active', val === resolved);
      }
    });

    var schemeBtn = document.getElementById('scheme-toggle-btn');
    if (schemeBtn) {
      schemeBtn.setAttribute('aria-pressed', String(scheme === 'dark'));
      schemeBtn.title = scheme === 'dark' ? '切换到浅色模式' : '切换到深色模式';
    }

    var badge = document.getElementById('footer-season-badge');
    if (badge) {
      var label = resolved === 'yarn' ? '🧶 毛线针织风' : '🧸 软陶黏土风';
      var modeTag = mode === 'auto' ? '季节自动' : '手动';
      var schemeTag = scheme === 'dark' ? '夜间' : '日间';
      badge.textContent = label + ' · ' + modeTag + ' · ' + schemeTag;
    }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-set-theme]');
    if (btn) {
      applyTheme(btn.getAttribute('data-set-theme'), true);
      return;
    }
    var schemeBtn = e.target.closest('#scheme-toggle-btn');
    if (schemeBtn) {
      var cur = document.documentElement.getAttribute('data-color-scheme') || 'light';
      applyScheme(cur === 'dark' ? 'light' : 'dark', true);
    }
  });

  syncThemeUI(
    document.documentElement.getAttribute('data-theme') || 'yarn',
    document.documentElement.getAttribute('data-theme-mode') || 'auto',
    document.documentElement.getAttribute('data-color-scheme') || 'light'
  );

  /* ------------------------------------------------------------------------
   * 2. Mobile Menu Drawer
   * ------------------------------------------------------------------------ */
  var menuBtn = document.getElementById('mobile-menu-btn');
  var drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var open = drawer.hidden;
      drawer.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  /* ------------------------------------------------------------------------
   * 3. Local Search Modal (reads Hexo /search.xml)
   * ------------------------------------------------------------------------ */
  var searchModal = document.getElementById('search-modal');
  var openSearchBtn = document.getElementById('open-search-btn');
  var closeSearchBtn = document.getElementById('close-search-btn');
  var searchBackdrop = document.getElementById('search-backdrop');
  var searchInput = document.getElementById('local-search-input');
  var searchResults = document.getElementById('local-search-results');
  var searchIndex = null;
  var searchLoading = false;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function loadSearchIndex() {
    if (searchIndex || searchLoading) return;
    searchLoading = true;
    fetch('/search.xml')
      .then(function (r) { return r.text(); })
      .then(function (xmlStr) {
        var doc = new DOMParser().parseFromString(xmlStr, 'text/xml');
        var entries = Array.from(doc.querySelectorAll('entry'));
        searchIndex = entries.map(function (entry) {
          var title = (entry.querySelector('title') || {}).textContent || '';
          var url = (entry.querySelector('url') || {}).textContent || '/';
          var content = ((entry.querySelector('content') || {}).textContent || '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          return { title: title, url: url, content: content };
        });
        searchLoading = false;
        if (searchInput && searchInput.value.trim()) runSearch(searchInput.value);
      })
      .catch(function () {
        searchLoading = false;
        if (searchResults) {
          searchResults.innerHTML = '<div class="search-empty">搜索索引暂未加载，请刷新重试</div>';
        }
      });
  }

  function runSearch(query) {
    if (!searchResults) return;
    var q = query.trim().toLowerCase();
    if (!q) {
      searchResults.innerHTML = '<div class="search-empty">键入关键词即可实时检索全站文章与游戏指南</div>';
      return;
    }
    if (!searchIndex) {
      searchResults.innerHTML = '<div class="search-empty">正在加载搜索索引...</div>';
      loadSearchIndex();
      return;
    }

    var hits = searchIndex.filter(function (item) {
      return item.title.toLowerCase().indexOf(q) !== -1 ||
             item.content.toLowerCase().indexOf(q) !== -1;
    }).slice(0, 12);

    if (!hits.length) {
      searchResults.innerHTML = '<div class="search-empty">没有找到与 “' + escapeHtml(query) + '” 相关的内容</div>';
      return;
    }

    var safeRe = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    searchResults.innerHTML = hits.map(function (item) {
      var idx = item.content.toLowerCase().indexOf(q);
      var start = Math.max(0, idx - 26);
      var snippet = item.content.slice(start, start + 110);
      var hlTitle = escapeHtml(item.title).replace(safeRe, '<mark>$1</mark>');
      var hlSnip = escapeHtml(snippet).replace(safeRe, '<mark>$1</mark>');
      return '<a class="search-hit" href="' + escapeHtml(item.url) + '">' +
        '<div class="search-hit-title">' + hlTitle + '</div>' +
        '<div class="search-hit-snippet">' + (start > 0 ? '...' : '') + hlSnip + '...</div>' +
        '</a>';
    }).join('');
  }

  function openSearch() {
    if (!searchModal) return;
    searchModal.hidden = false;
    searchModal.setAttribute('aria-hidden', 'false');
    loadSearchIndex();
    setTimeout(function () { if (searchInput) searchInput.focus(); }, 30);
  }
  function closeSearch() {
    if (!searchModal) return;
    searchModal.hidden = true;
    searchModal.setAttribute('aria-hidden', 'true');
  }

  if (openSearchBtn) openSearchBtn.addEventListener('click', openSearch);
  if (closeSearchBtn) closeSearchBtn.addEventListener('click', closeSearch);
  if (searchBackdrop) searchBackdrop.addEventListener('click', closeSearch);
  if (searchInput) searchInput.addEventListener('input', function () { runSearch(searchInput.value); });

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchModal && searchModal.hidden) openSearch();
      else closeSearch();
    } else if (e.key === 'Escape' && searchModal && !searchModal.hidden) {
      closeSearch();
    }
  });

  /* ------------------------------------------------------------------------
   * 4. NetEase Music Player (Meting API — Homepage Widget & /music/ Page)
   * ------------------------------------------------------------------------ */
  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return '00:00';
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function buildMetingUrl() {
    var m = CFG.music || {};
    var tpl = m.api || 'https://api.injahow.cn/meting/?server=:server&type=:type&id=:id';
    return tpl
      .replace(':server', m.server || 'netease')
      .replace(':type', m.type || 'playlist')
      .replace(':id', m.id || '7202007377')
      .replace(':auth', '')
      .replace(':r', String(Date.now()));
  }

  function initHomeMusic() {
    var audio = document.getElementById('craft-audio-el');
    if (!audio) return;

    var titleEl = document.getElementById('music-track-title');
    var artistEl = document.getElementById('music-track-artist');
    var curEl = document.getElementById('music-cur-time');
    var durEl = document.getElementById('music-dur-time');
    var slider = document.getElementById('music-slider');
    var playBtn = document.getElementById('music-play-btn');
    var prevBtn = document.getElementById('music-prev-btn');
    var nextBtn = document.getElementById('music-next-btn');
    var modeBtn = document.getElementById('music-mode-btn');
    var visBox = document.getElementById('music-visual-box');
    var badge = document.getElementById('music-playing-badge');
    var icoPlay = playBtn ? playBtn.querySelector('.ico-play') : null;
    var icoPause = playBtn ? playBtn.querySelector('.ico-pause') : null;

    var tracks = [];
    var idx = 0;
    var shuffle = false;
    audio.volume = (CFG.music && CFG.music.volume) || 0.75;

    function setPlayingState(playing) {
      if (icoPlay) icoPlay.hidden = playing;
      if (icoPause) icoPause.hidden = !playing;
      if (visBox) visBox.classList.toggle('is-playing', playing);
      if (badge) badge.hidden = !playing;
    }

    function loadTrack(i, autoPlay) {
      if (!tracks.length) return;
      idx = (i + tracks.length) % tracks.length;
      var t = tracks[idx];
      if (titleEl) titleEl.textContent = t.name || t.title || '未知曲目';
      if (artistEl) artistEl.textContent = t.artist || t.author || 'ZHOU JIE 歌单';
      audio.src = t.url;
      if (slider) slider.value = 0;
      if (curEl) curEl.textContent = '00:00';
      if (autoPlay) {
        audio.play().then(function () { setPlayingState(true); }).catch(function () { setPlayingState(false); });
      }
    }

    fetch(buildMetingUrl())
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (Array.isArray(data) && data.length) {
          tracks = data;
          loadTrack(0, false);
        } else if (titleEl) {
          titleEl.textContent = 'A Softer Tomorrow';
        }
      })
      .catch(function () {
        if (titleEl) titleEl.textContent = 'ZHOU JIE 私人歌单';
        if (artistEl) artistEl.textContent = '打开音乐馆收听完整歌单';
      });

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (!tracks.length) return;
        if (audio.paused) {
          audio.play().then(function () { setPlayingState(true); }).catch(function () {});
        } else {
          audio.pause();
          setPlayingState(false);
        }
      });
    }
    if (prevBtn) prevBtn.addEventListener('click', function () { loadTrack(idx - 1, true); });
    if (nextBtn) nextBtn.addEventListener('click', function () {
      var next = shuffle ? Math.floor(Math.random() * tracks.length) : idx + 1;
      loadTrack(next, true);
    });
    if (modeBtn) modeBtn.addEventListener('click', function () {
      shuffle = !shuffle;
      modeBtn.classList.toggle('is-active', shuffle);
    });

    audio.addEventListener('timeupdate', function () {
      if (curEl) curEl.textContent = fmtTime(audio.currentTime);
      if (durEl && isFinite(audio.duration)) durEl.textContent = fmtTime(audio.duration);
      if (slider && isFinite(audio.duration) && audio.duration > 0) {
        slider.value = String((audio.currentTime / audio.duration) * 100);
      }
    });
    audio.addEventListener('ended', function () {
      var next = shuffle ? Math.floor(Math.random() * tracks.length) : idx + 1;
      loadTrack(next, true);
    });
    if (slider) {
      slider.addEventListener('input', function () {
        if (isFinite(audio.duration) && audio.duration > 0) {
          audio.currentTime = (Number(slider.value) / 100) * audio.duration;
        }
      });
    }
  }

  function initFullMusicPage() {
    var audio = document.getElementById('mp-audio');
    if (!audio) return;

    var titleEl = document.getElementById('mp-title');
    var artistEl = document.getElementById('mp-artist');
    var curEl = document.getElementById('mp-cur');
    var durEl = document.getElementById('mp-dur');
    var slider = document.getElementById('mp-slider');
    var playBtn = document.getElementById('mp-play');
    var prevBtn = document.getElementById('mp-prev');
    var nextBtn = document.getElementById('mp-next');
    var listEl = document.getElementById('mp-playlist');
    var tracks = [];
    var idx = 0;

    function renderList() {
      if (!listEl) return;
      listEl.innerHTML = tracks.map(function (t, i) {
        return '<button type="button" class="mp-track-row' + (i === idx ? ' is-current' : '') + '" data-track-idx="' + i + '">' +
          '<span class="mp-idx">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span class="mp-name">' + escapeHtml(t.name || t.title) + '</span>' +
          '<span class="mp-author">' + escapeHtml(t.artist || t.author) + '</span>' +
          '</button>';
      }).join('');
    }

    function loadTrack(i, play) {
      if (!tracks.length) return;
      idx = (i + tracks.length) % tracks.length;
      var t = tracks[idx];
      if (titleEl) titleEl.textContent = t.name || t.title;
      if (artistEl) artistEl.textContent = t.artist || t.author;
      audio.src = t.url;
      renderList();
      if (play) {
        audio.play().then(function () { if (playBtn) playBtn.textContent = '⏸'; }).catch(function () {});
      }
    }

    fetch(buildMetingUrl())
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (Array.isArray(data) && data.length) {
          tracks = data;
          loadTrack(0, false);
        }
      })
      .catch(function () {
        if (listEl) listEl.innerHTML = '<div class="search-empty">网易云歌单接口暂不可用，请稍后重试</div>';
      });

    if (listEl) {
      listEl.addEventListener('click', function (e) {
        var row = e.target.closest('[data-track-idx]');
        if (!row) return;
        loadTrack(Number(row.getAttribute('data-track-idx')), true);
      });
    }
    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (!tracks.length) return;
        if (audio.paused) {
          audio.play().then(function () { playBtn.textContent = '⏸'; }).catch(function () {});
        } else {
          audio.pause();
          playBtn.textContent = '▶';
        }
      });
    }
    if (prevBtn) prevBtn.addEventListener('click', function () { loadTrack(idx - 1, true); });
    if (nextBtn) nextBtn.addEventListener('click', function () { loadTrack(idx + 1, true); });
    audio.addEventListener('timeupdate', function () {
      if (curEl) curEl.textContent = fmtTime(audio.currentTime);
      if (durEl && isFinite(audio.duration)) durEl.textContent = fmtTime(audio.duration);
      if (slider && isFinite(audio.duration) && audio.duration > 0) {
        slider.value = String((audio.currentTime / audio.duration) * 100);
      }
    });
    audio.addEventListener('ended', function () { loadTrack(idx + 1, true); });
    if (slider) {
      slider.addEventListener('input', function () {
        if (isFinite(audio.duration) && audio.duration > 0) {
          audio.currentTime = (Number(slider.value) / 100) * audio.duration;
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
   * 5. Homepage Live Visitor Stats Pill (Cloudflare Worker)
   * ------------------------------------------------------------------------ */
  function initHomeStats() {
    var box = document.getElementById('home-live-stats');
    var txt = document.getElementById('home-live-stats-text');
    if (!box || !txt) return;
    fetch('https://blog-analytics.zhou1143352957.workers.dev/stats', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && (d.today_pv != null || d.this_month_pv != null)) {
          txt.textContent = '今日 ' + (d.today_pv || 0) + ' 次访问 · 本月 ' + (d.this_month_pv || 0);
          box.hidden = false;
        }
      })
      .catch(function () {});
  }

  /* ------------------------------------------------------------------------
   * 6. Code Block Copy Buttons on Posts
   * ------------------------------------------------------------------------ */
  function initCodeCopy() {
    var blocks = document.querySelectorAll('.markdown-body figure.highlight, .markdown-body > pre');
    blocks.forEach(function (block) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy-btn';
      btn.textContent = '复制';
      btn.addEventListener('click', function () {
        var codeNode = block.querySelector('.code pre') || block.querySelector('code') || block;
        var text = codeNode.innerText || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            btn.textContent = '已复制 ✓';
            setTimeout(function () { btn.textContent = '复制'; }, 1600);
          });
        }
      });
      block.appendChild(btn);
    });
  }

  initHomeMusic();
  initFullMusicPage();
  initHomeStats();
  initCodeCopy();
})();
