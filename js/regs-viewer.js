// ============================================
// نمایشگر جستجوپذیر متن مقررات
// جستجوی کلمه در سرفصل‌ها، شماره بندها و متن بندها + هایلایت و پیمایش نتایج
// ============================================
(function () {
  'use strict';

  const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

  function escapeHtml(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeChar(ch) {
    if (/[\u064B-\u065F\u0670\u0640]/.test(ch)) return '';
    const pd = PERSIAN_DIGITS.indexOf(ch);
    if (pd >= 0) return String(pd);
    const ad = ARABIC_DIGITS.indexOf(ch);
    if (ad >= 0) return String(ad);
    if (/[يىئ]/.test(ch)) return 'ی';
    if (ch === 'ك') return 'ک';
    if (/[ةۀ]/.test(ch)) return 'ه';
    if (/[أإآ]/.test(ch)) return 'ا';
    if (ch === 'ؤ') return 'و';
    if (ch === '\u200c' || ch === '\u200f' || ch === '\u200e') return ' ';
    if (/[؟?.,،:;!()\[\]{}"'«»\-\/\\]/.test(ch)) return ' ';
    if (/\s/.test(ch)) return ' ';
    return ch;
  }

  // متن نرمال‌شده + نقشهٔ هر نویسه به جایگاه اصلی (برای هایلایت دقیق روی متن اصلی)
  function normalizeWithMap(text) {
    let norm = '';
    const map = [];
    const source = String(text || '');
    for (let i = 0; i < source.length; i++) {
      const out = normalizeChar(source[i]);
      if (!out) continue;
      for (let k = 0; k < out.length; k++) {
        norm += out[k];
        map.push(i);
      }
    }
    return { norm: norm, map: map };
  }

  function normalizeText(text) {
    let norm = '';
    const source = String(text || '');
    for (let i = 0; i < source.length; i++) norm += normalizeChar(source[i]);
    return norm.replace(/\s+/g, ' ').trim();
  }

  function tokenizeQuery(query) {
    const norm = normalizeText(query);
    if (!norm) return [];
    return Array.from(new Set(norm.split(' ').filter(Boolean)));
  }

  function countOccurrences(normText, token) {
    if (!token) return 0;
    let count = 0;
    let from = 0;
    while (from <= normText.length - token.length) {
      const idx = normText.indexOf(token, from);
      if (idx < 0) break;
      count++;
      from = idx + token.length;
    }
    return count;
  }

  function highlightText(text, tokens) {
    const source = String(text || '');
    if (!tokens.length) return escapeHtml(source);
    const normalized = normalizeWithMap(source);
    const ranges = [];
    tokens.forEach(token => {
      let from = 0;
      while (from <= normalized.norm.length - token.length) {
        const idx = normalized.norm.indexOf(token, from);
        if (idx < 0) break;
        ranges.push([normalized.map[idx], normalized.map[idx + token.length - 1] + 1]);
        from = idx + token.length;
      }
    });
    if (!ranges.length) return escapeHtml(source);
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    ranges.forEach(range => {
      const last = merged[merged.length - 1];
      if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
      else merged.push(range.slice());
    });
    let html = '';
    let cursor = 0;
    merged.forEach(([start, end]) => {
      html += escapeHtml(source.slice(cursor, start));
      html += '<mark>' + escapeHtml(source.slice(start, end)) + '</mark>';
      cursor = end;
    });
    html += escapeHtml(source.slice(cursor));
    return html;
  }

  function slug(value) {
    return String(value).replace(/[^0-9A-Za-z\u06F0-\u06F9\u0660-\u0669]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function mount(kind, root) {
    if (!root) return;
    const docs = window.RegsDocs || {};
    const doc = docs[kind];
    if (!doc) {
      root.innerHTML = '<div class="reg-doc-empty">متن این بخش از مقررات بارگذاری نشد.</div>';
      return;
    }

    const totalClauses = doc.chapters.reduce((sum, chapter) => sum + chapter.clauses.length, 0);

    root.innerHTML = `
      <div class="reg-doc">
        <div class="reg-doc-toolbar">
          <div class="reg-doc-search">
            <span class="ic" data-icon="search" aria-hidden="true"></span>
            <label class="sr-only" for="regSearchInput">جستجو در متن مقررات</label>
            <input type="search" id="regSearchInput" placeholder="جستجوی کلمه در سرفصل‌ها، شماره بندها و متن مقررات…" autocomplete="off" spellcheck="false">
            <button type="button" class="reg-doc-clear" id="regSearchClear" aria-label="پاک کردن جستجو" title="پاک کردن جستجو">
              <span class="ic" data-icon="x" aria-hidden="true"></span>
            </button>
          </div>
          <div class="reg-doc-toolbar-row">
            <div class="reg-doc-count" id="regSearchCount" role="status" aria-live="polite"></div>
            <div class="reg-doc-nav" id="regSearchNav" hidden>
              <button type="button" class="prev" id="regPrevBtn" aria-label="نتیجهٔ قبلی">
                <span class="ic" data-icon="arrow-right" aria-hidden="true"></span>قبلی
              </button>
              <button type="button" id="regNextBtn" aria-label="نتیجهٔ بعدی">
                بعدی<span class="ic" data-icon="arrow-right" aria-hidden="true"></span>
              </button>
            </div>
          </div>
          <div class="reg-doc-chips" id="regSearchChips">
            ${(doc.suggestions || []).map(term => `<button type="button" class="suggestion-chip" data-term="${escapeHtml(term)}">${escapeHtml(term)}</button>`).join('')}
          </div>
        </div>

        <div class="reg-doc-layout">
          <aside class="reg-doc-toc" aria-label="فهرست سرفصل‌ها و بندها">
            <h3 class="reg-doc-toc-title"><span class="ic" data-icon="list-tree" aria-hidden="true"></span>فهرست سرفصل‌ها و بندها</h3>
            <div id="regTocList"></div>
          </aside>
          <div class="reg-doc-body" id="regDocBody">
            <div class="reg-doc-intro">${doc.intro}</div>
            <div id="regDocChapters"></div>
            <div class="reg-doc-empty" id="regDocEmpty" hidden></div>
            <div class="reg-doc-footnote">${escapeHtml(doc.footnote || '')}</div>
          </div>
        </div>
      </div>`;

    const input = root.querySelector('#regSearchInput');
    const clearBtn = root.querySelector('#regSearchClear');
    const countEl = root.querySelector('#regSearchCount');
    const navEl = root.querySelector('#regSearchNav');
    const prevBtn = root.querySelector('#regPrevBtn');
    const nextBtn = root.querySelector('#regNextBtn');
    const chipsEl = root.querySelector('#regSearchChips');
    const tocEl = root.querySelector('#regTocList');
    const chaptersEl = root.querySelector('#regDocChapters');
    const emptyEl = root.querySelector('#regDocEmpty');
    const bodyEl = root.querySelector('#regDocBody');

    const chapterNodes = doc.chapters.map((chapter, chapterIdx) => {
      const chapterId = 'reg-ch-' + chapterIdx;
      const clauses = chapter.clauses.map((clause, clauseIdx) => {
        const clauseId = 'reg-cl-' + chapterIdx + '-' + clauseIdx;
        const fullText = [clause.num, clause.title].concat(clause.body || []).join(' ');
        return {
          raw: clause,
          id: clauseId,
          chapterIdx: chapterIdx,
          normText: normalizeText(fullText)
        };
      });
      return { raw: chapter, id: chapterId, clauses: clauses };
    });

    // ساخت متن کامل بندها
    chaptersEl.innerHTML = chapterNodes.map((chapterNode, chapterIdx) => {
      const chapter = chapterNode.raw;
      const clauseHtml = chapterNode.clauses.map(clauseNode => {
        const clause = clauseNode.raw;
        return `
          <article class="reg-clause" id="${clauseNode.id}" data-chapter="${chapterIdx}">
            <div class="reg-clause-head">
              <span class="reg-clause-num"></span>
              <h4 class="reg-clause-title"></h4>
            </div>
            <div class="reg-clause-body"></div>
          </article>`;
      }).join('');
      return `
        <section class="reg-chapter" id="${chapterNode.id}" data-chapter="${chapterIdx}">
          <div class="reg-chapter-head">
            <span class="reg-chapter-code">${escapeHtml(chapter.code)}</span>
            <h3 class="reg-chapter-title">${escapeHtml(chapter.title)}</h3>
          </div>
          <div class="reg-chapter-clauses">${clauseHtml}</div>
        </section>`;
    }).join('');

    // عناصر بندها را مرجع‌سازی می‌کنیم تا جستجو سریع و بدون بازسازی کل صفحه باشد
    chapterNodes.forEach((chapterNode, chapterIdx) => {
      chapterNode.el = chaptersEl.querySelector('.reg-chapter[data-chapter="' + chapterIdx + '"]');
      chapterNode.clauses.forEach(clauseNode => {
        const el = document.getElementById(clauseNode.id);
        clauseNode.el = el;
        clauseNode.numEl = el.querySelector('.reg-clause-num');
        clauseNode.titleEl = el.querySelector('.reg-clause-title');
        clauseNode.bodyEl = el.querySelector('.reg-clause-body');
      });
    });

    // ساخت فهرست سرفصل‌ها
    tocEl.innerHTML = chapterNodes.map((chapterNode, chapterIdx) => {
      const chapter = chapterNode.raw;
      const clausesHtml = chapterNode.clauses.map(clauseNode =>
        `<li><button type="button" data-target="${clauseNode.id}"><span class="reg-toc-num">${escapeHtml(clauseNode.raw.num)}</span><span>${escapeHtml(clauseNode.raw.title)}</span></button></li>`
      ).join('');
      return `
        <div class="reg-toc-group" data-chapter="${chapterIdx}">
          <button type="button" class="reg-toc-chapter" data-target="${chapterNode.id}">
            <span class="reg-toc-code">${escapeHtml(chapter.code)}</span>
            <span>${escapeHtml(chapter.title)}</span>
          </button>
          <ul class="reg-toc-clauses">${clausesHtml}</ul>
        </div>`;
    }).join('');
    tocEl.insertAdjacentHTML('beforeend', '<div class="reg-toc-empty" id="regTocEmpty" hidden>بندی با این عبارت پیدا نشد.</div>');

    function scrollToEl(el) {
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    tocEl.addEventListener('click', event => {
      const btn = event.target.closest('[data-target]');
      if (!btn) return;
      scrollToEl(document.getElementById(btn.dataset.target));
    });

    function renderClauseContent(clauseNode, tokens) {
      const clause = clauseNode.raw;
      clauseNode.numEl.innerHTML = highlightText(clause.num, tokens);
      clauseNode.titleEl.innerHTML = highlightText(clause.title, tokens);
      clauseNode.bodyEl.innerHTML = (clause.body || [])
        .map(paragraph => '<p>' + highlightText(paragraph, tokens) + '</p>')
        .join('');
    }

    let currentMarks = [];
    let currentMarkIndex = -1;

    function setCurrentMark(index) {
      if (!currentMarks.length) {
        currentMarkIndex = -1;
        return;
      }
      const next = (index + currentMarks.length) % currentMarks.length;
      if (currentMarks[currentMarkIndex]) currentMarks[currentMarkIndex].classList.remove('is-current');
      currentMarkIndex = next;
      currentMarks[currentMarkIndex].classList.add('is-current');
    }

    function goToMark(step) {
      if (!currentMarks.length) return;
      const base = currentMarkIndex < 0 ? (step > 0 ? -1 : 0) : currentMarkIndex;
      setCurrentMark(base + step);
      const mark = currentMarks[currentMarkIndex];
      if (mark) mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function applySearch(rawQuery) {
      const query = String(rawQuery || '');
      const tokens = tokenizeQuery(query);
      let matchedClauses = 0;
      let matchedChapters = 0;
      let occurrenceCount = 0;

      chapterNodes.forEach((chapterNode, chapterIdx) => {
        let chapterHasMatch = false;
        const chapterGroup = tocEl.querySelector('.reg-toc-group[data-chapter="' + chapterIdx + '"]');
        chapterNode.clauses.forEach(clauseNode => {
          const matched = !tokens.length || tokens.every(token => clauseNode.normText.includes(token));
          clauseNode.el.hidden = !matched;
          renderClauseContent(clauseNode, tokens);
          if (matched) {
            chapterHasMatch = true;
            matchedClauses++;
            if (tokens.length) {
              const norm = clauseNode.normText;
              tokens.forEach(token => { occurrenceCount += countOccurrences(norm, token); });
            }
            clauseNode.el.removeAttribute('data-no-match');
          } else {
            clauseNode.el.setAttribute('data-no-match', '');
          }
          const tocItem = chapterGroup ? chapterGroup.querySelector('button[data-target="' + clauseNode.id + '"]') : null;
          if (tocItem && tocItem.parentElement) tocItem.parentElement.hidden = !matched;
        });
        chapterNode.el.hidden = !chapterHasMatch;
        if (chapterGroup) chapterGroup.hidden = !chapterHasMatch;
        if (chapterHasMatch) matchedChapters++;
      });

      const noResults = Boolean(tokens.length) && matchedClauses === 0;
      emptyEl.hidden = !noResults;
      if (noResults) {
        emptyEl.innerHTML = `بندی با عبارت «<b>${escapeHtml(query.trim())}</b>» پیدا نشد.<br>می‌توانید واژه‌های دیگری را امتحان کنید یا جستجو را پاک کنید.`;
      }
      const tocEmpty = document.getElementById('regTocEmpty');
      if (tocEmpty) tocEmpty.hidden = !noResults;

      currentMarks = Array.from(bodyEl.querySelectorAll('.reg-clause:not([hidden]) mark'));
      currentMarkIndex = -1;
      navEl.hidden = currentMarks.length === 0;
      prevBtn.disabled = false;
      nextBtn.disabled = false;

      if (!tokens.length) {
        countEl.innerHTML = `در این متن <strong>${totalClauses.toLocaleString('fa-IR')}</strong> بند در <strong>${doc.chapters.length.toLocaleString('fa-IR')}</strong> سرفصل وجود دارد.`;
      } else if (matchedClauses === 0) {
        countEl.innerHTML = 'بندی با این عبارت پیدا نشد.';
      } else {
        countEl.innerHTML = `<strong>${matchedClauses.toLocaleString('fa-IR')}</strong> بند منطبق در <strong>${matchedChapters.toLocaleString('fa-IR')}</strong> سرفصل` +
          (occurrenceCount ? ` — <strong>${occurrenceCount.toLocaleString('fa-IR')}</strong> مورد یافت‌شده` : '');
      }
    }

    input.addEventListener('input', () => applySearch(input.value));
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        if (event.nativeEvent && (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)) return;
        event.preventDefault();
        goToMark(1);
      } else if (event.key === 'Escape') {
        input.value = '';
        applySearch('');
      }
    });
    clearBtn.addEventListener('click', () => {
      input.value = '';
      applySearch('');
      input.focus();
    });
    prevBtn.addEventListener('click', () => goToMark(-1));
    nextBtn.addEventListener('click', () => goToMark(1));
    chipsEl.addEventListener('click', event => {
      const chip = event.target.closest('[data-term]');
      if (!chip) return;
      input.value = chip.dataset.term;
      applySearch(input.value);
      input.focus();
    });

    applySearch('');
    if (window.Icons && window.Icons.render) window.Icons.render(root);
  }

  window.RegsViewer = { mount: mount };
})();
