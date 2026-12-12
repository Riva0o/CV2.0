import {initAtmosphere} from './interactions.js';
import {site, projects} from './data.js';

const main = document.querySelector('main');
let disposeAtmosphere = () => {};
let imageObserver;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const basePath = new URL('./', import.meta.url).pathname;
document.querySelector('base')?.setAttribute('href', basePath);
const localPath = () => location.pathname === basePath.slice(0, -1) ? '/' : location.pathname.startsWith(basePath) ? `/${location.pathname.slice(basePath.length).replace(/index\.html$/, '')}` : location.pathname;
const safe = path => typeof path === 'string' && (path.startsWith('/') && !path.startsWith('//') || /^https?:\/\//.test(path)) ? (/^https?:\/\//.test(path) ? path : basePath + path.replace(/^\//, '')) : '';
const projectRoute = project => `${basePath}work/${encodeURIComponent(project.slug)}/`;
const trackRoute = kind => `${basePath}${kind}/`;
const trackFor = kind => site.tracks.find(track => track.id === kind);
const projectsFor = kind => projects.filter(project => project.kind === kind);

function placeholder(index = '—', label = '素材待补充', ratio = '16/9') {
  return `<div class="placeholder" style="aspect-ratio:${esc(ratio)}"><span class="placeholder-index" aria-hidden="true">${esc(index)}</span><span class="placeholder-label">${esc(label)}</span></div>`;
}

function imageMarkup(media, {zoom = false, eager = false, className = '', alt = media?.alt || '作品图像'} = {}) {
  if (!safe(media?.src)) return placeholder(media?.caption?.slice(0, 2) || '—', '素材待补充', media?.ratio || '16/9');
  const src = esc(safe(media.src));
  const ratio = esc(media.ratio || '16/9');
  const position = esc(media.position || 'center');
  const image = `<img class="media ${className}" ${eager ? `src="${src}" fetchpriority="high"` : `data-src="${src}" loading="lazy"`} alt="${esc(alt)}" style="--ratio:${ratio};--position:${position}" data-ratio="${ratio}" data-fallback="true" decoding="async">`;
  return zoom ? `<button class="image-button" data-zoom="${src}" data-alt="${esc(alt)}" data-caption="${esc(media.caption || '')}" aria-label="放大：${esc(alt)}">${image}</button>` : image;
}

function projectCard(project, className = '', variant = '') {
  const second = project.gallery?.[0];
  const indexMeta = variant === 'studio'
    ? `<div class="project-card-meta"><span>${String(project.year)}</span></div>`
    : variant === 'collab'
      ? `<p class="project-card-client">${esc(project.client)}</p>`
      : '';
  const indexDetails = variant === 'collab'
    ? `<div class="project-card-deliverables">${project.deliverables.map(item => `<span class="tag">${esc(item)}</span>`).join('')}</div><p class="project-card-index-year">${String(project.year)}</p>`
    : variant === 'personal'
      ? `<p class="project-card-theme">${esc(project.subtitle)}</p><p class="project-card-status">${esc(project.statusLabel)}</p><p class="project-card-index-year">${String(project.year)}</p>`
      : variant === 'studio'
        ? `<p class="project-card-medium">${esc(project.medium.join(' / '))}</p><p class="project-card-index-status">${esc(project.statusLabel)}</p>`
        : `<p>${esc(project.subtitle)}</p><p class="project-card-medium">${esc(project.medium.join(' / '))}</p>`;
  return `<article class="project-card ${className}">
    <a class="project-card-image" href="${projectRoute(project)}" aria-label="${esc(project.title)}：${esc(project.summary)}">
      ${imageMarkup(project.cover, {className: 'project-card-cover'})}
      ${second ? imageMarkup({...second, alt: ''}, {className: 'project-card-hover-image', alt: ''}) : ''}
    </a>
    <div class="project-card-copy">
      ${variant ? indexMeta : `<div class="project-card-meta"><span>${String(project.year)}</span><span class="kind-label kind-${project.kind}">${esc(project.statusLabel)}</span></div>`}
      <h3><a href="${projectRoute(project)}">${esc(project.title)}</a></h3>
      ${variant ? indexDetails : `<p class="project-card-en">${esc(project.titleEn)}</p><p>${esc(project.subtitle)}</p><p class="project-card-medium">${esc(project.medium.join(' / '))}</p>`}
    </div>
  </article>`;
}

function sectionHeading(track, count) {
  return `<div class="section-heading">
    <span class="label track-index track-index-${track.id}">${String(track.index).padStart(2, '0')} / ${esc(track.en.toUpperCase())}</span>
    <div><h2>${esc(track.title)}</h2><p>${esc(track.note)}</p></div>
    <span class="mono track-count">${String(count).padStart(2, '0')} ITEMS</span>
  </div>`;
}

function caseTable(project, compact = false) {
  const rows = [
    ['客户', project.client],
    ['年份', project.year],
    ['地点', project.location],
    ['角色', project.role.join(' / ')],
    ['交付', project.deliverables.map(item => `<span class="tag">${esc(item)}</span>`).join('')]
  ].filter(([, value]) => value);
  return `<dl class="case-table${compact ? ' case-table-compact' : ''}">${rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${label === '交付' ? value : esc(value)}</dd></div>`).join('')}</dl>`;
}

function home() {
  document.title = `Protoaxis Studio — ${site.tagline}`;
  const studio = projectsFor('studio');
  const collab = projectsFor('collab');
  const personal = projectsFor('personal');
  main.innerHTML = `
    <div class="intro-backdrop" style="--relief-image:url('${esc(safe(site.hero.relief))}')">
      <img class="relief-background" src="${esc(safe(site.hero.relief))}" alt="" aria-hidden="true" fetchpriority="high">
      <canvas class="mist" aria-hidden="true"></canvas>
      <section class="immersive" aria-labelledby="hero-title">
        <div class="hero-center">
          <span class="hero-signature">${esc(site.name.toUpperCase())}</span>
          <h1 id="hero-title">${esc(site.tagline)}</h1>
          <a class="hero-scroll" href="#studio-story">Scroll to discover <span>↓</span></a>
        </div>
        <div class="mist-actions"><span class="mist-hint">移动鼠标，拨开雾气</span></div>
      </section>
      <div class="immersive-foot"><span>FORM / MATERIAL / EXPERIENCE</span><span class="visual-credit">${esc(site.hero.caption)}</span></div>
      <section id="studio-story" class="studio-story">
        <div class="story-sticky">
          <span class="story-label">PROTOAXIS / A CONTINUING PRACTICE</span>
          <div class="story-lines">${site.storyLines.map(line => `<p>${esc(line)}</p>`).join('')}</div>
          <a href="#studio" class="story-next">Explore the projects ↘</a>
        </div>
      </section>
    </div>
    <section id="studio" class="track-section track-studio">
      <div class="track-inner">
        ${sectionHeading(trackFor('studio'), studio.length)}
        <div class="studio-work-grid">${studio.map(project => projectCard(project, 'studio-work-card')).join('')}</div>
        <a class="view-all view-all-studio" href="${trackRoute('studio')}">查看全部 ↗</a>
      </div>
    </section>
    <section id="collab" class="track-section track-collab shell">
      ${sectionHeading(trackFor('collab'), collab.length)}
      <div class="collab-home-grid">${collab.map(project => `<article class="collab-home-card">
        <a class="project-card-image" href="${projectRoute(project)}" aria-label="${esc(project.title)}">${imageMarkup(project.gallery[0], {className: 'collab-home-image'})}</a>
        <div class="collab-home-copy"><p class="project-card-en">${esc(project.titleEn)}</p><h3><a href="${projectRoute(project)}">${esc(project.title)}</a></h3><p>${esc(project.summary)}</p>${caseTable(project, true)}<a class="text-link" href="${projectRoute(project)}">查看案例 ↗</a></div>
      </article>`).join('')}</div>
      <a class="view-all view-all-collab" href="${trackRoute('collab')}">查看全部 ↗</a>
    </section>
    <section id="personal" class="track-section track-personal shell">
      ${sectionHeading(trackFor('personal'), personal.length)}
      <div class="personal-home-grid">${personal.map(project => projectCard(project, 'personal-home-card')).join('')}</div>
      <a class="view-all view-all-personal" href="${trackRoute('personal')}">查看全部 ↗</a>
    </section>
    <section id="about" class="section shell">
      ${heading('04 / ABOUT', '在数字与实体之间。', '')}
      <div class="about-grid"><div class="about-number" aria-hidden="true">p.</div><div class="about-copy">${site.about.map(paragraph => `<p>${esc(paragraph)}</p>`).join('')}<div class="discipline"><span>FORM & MATERIAL</span><span>SPACE & EXPERIENCE</span><span>IMAGE & NARRATIVE</span></div></div></div>
    </section>
    <section id="cv" class="section shell">
      ${heading('05 / CURRICULUM VITAE', '创作路径。', '跨越媒介的实践，构成今天的设计视角。', site.cvFile ? `<a class="text-link" href="${esc(safe(site.cvFile))}" download>下载 CV ↓</a>` : '')}
      <div class="cv-layout"><p class="cv-note">从纺织与时尚，到空间、三维与数字内容。<br><br>经历按真实日期呈现。</p><div>
        ${cvGroup('主要实践 / PRACTICE', site.practices)}
        ${cvGroup('相关经历 / EXPERIENCE', site.experience)}
        ${cvGroup('教育 / EDUCATION', site.education)}
        <div class="cv-group"><h3>工具与方向 / TOOLKIT</h3><div class="skill-grid">${site.skills.map(([title, tools]) => `<div><h4>${esc(title)}</h4><p>${esc(tools)}</p></div>`).join('')}</div></div>
      </div></div>
    </section>
    <section id="awards" class="section awards-section shell">
      ${heading('06 / RECOGNITION', '奖项与认可。', '赛事记录，按时间倒序。')}
      <div class="awards-strip" aria-label="奖项证书，可横向滚动">${site.awards.map(award => `<article class="award-card">
        <img class="media award-certificate" src="${esc(safe(award.cert))}" alt="${esc(`${award.award}，${award.level}，${award.year}`)}" style="--ratio:4/3;--position:center" data-ratio="4/3" loading="lazy" decoding="async">
        <p class="award-title">${esc(award.award)}</p><p class="award-level">${esc(award.level)} · ${award.year}</p>
      </article>`).join('')}</div>
    </section>
    ${contactSection()}
  `;
}

function heading(label, title, copy, extra = '', level = 2) {
  const tag = level === 1 ? 'h1' : 'h2';
  return `<div class="section-heading"><span class="label">${esc(label)}</span><div><${tag}>${esc(title)}</${tag}>${copy ? `<p>${esc(copy)}</p>` : ''}</div>${extra}</div>`;
}

function cvGroup(title, entries) {
  if (!entries?.length) return '';
  return `<div class="cv-group"><h3>${esc(title)}</h3>${entries.map(entry => `<div class="cv-row"><span class="date">${esc(entry.date)}</span><div><h4>${esc(entry.title)}</h4><div class="role">${esc(entry.role)}${entry.location ? ` · ${esc(entry.location)}` : ''}</div>${entry.text ? `<p>${esc(entry.text)}</p>` : ''}</div></div>`).join('')}</div>`;
}

function contactSection() {
  return `<section id="contact" class="contact"><div class="contact-top"><span class="label">07 / CONTACT</span><span class="label">${esc(site.location)}</span></div><div class="contact-bottom"><div><span class="label">${esc(site.personalName)}</span><p>${esc(site.contact.note)}</p></div><div class="actions"><div><span class="label">${esc(site.contact.accountLabel)}</span><br><button class="copy" data-copy="${esc(site.account)}" aria-label="复制小红书账号 ${esc(site.account)}">${esc(site.account)} <span>↗</span></button><p>${esc(site.contact.accountHint)}</p></div></div></div></section>`;
}

function indexPage(kind) {
  const track = trackFor(kind);
  const items = projectsFor(kind).sort((a, b) => b.year - a.year);
  document.title = `${track.title} — Protoaxis Studio`;
  let gridClass = `index-grid index-grid-${kind}`;
  if (kind === 'personal') gridClass += ' personal-index-grid';
  main.innerHTML = `<section class="index-page shell">
    ${heading(`${String(track.index).padStart(2, '0')} / ${track.en.toUpperCase()}`, track.title, track.note, '', 1)}
    <div class="${gridClass}">${items.map(project => projectCard(project, `index-card index-card-${kind}`, kind)).join('')}</div>
    <a class="index-home-link" href="${basePath}">← 返回首页</a>
  </section>`;
}

function statusBand(project) {
  return `<p class="status-band status-${esc(project.statusKind)}"><span aria-hidden="true">●</span> ${esc(project.statusLabel)}</p>`;
}

function detailMeta(project) {
  const fields = [
    ['年份 / YEAR', project.year],
    ['地点 / LOCATION', project.location],
    ['角色 / ROLE', project.role.join(' / ')],
    ['媒介 / MEDIUM', project.medium.join(' / ')],
    ['工具 / TOOLS', project.tools.join(' / ')]
  ].filter(([, value]) => value);
  return `<dl class="detail-meta">${fields.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

function detailHeader(project) {
  const categoryProjects = projectsFor(project.kind);
  return `<header class="detail-lead">
    <a class="detail-back" href="${trackRoute(project.kind)}">← 返回${esc(trackFor(project.kind).title)}</a>
    <span class="detail-kicker">${String(categoryProjects.indexOf(project) + 1).padStart(2, '0')} / ${project.year} · ${esc(project.kind.toUpperCase())}</span>
    <h1>${esc(project.title)}</h1><p class="detail-title-en">${esc(project.titleEn)}</p>
    <p class="detail-summary">${esc(project.summary)}</p>${statusBand(project)}
    <div class="detail-meta-desktop">${detailMeta(project)}</div>
    <details class="detail-meta-mobile"><summary>项目信息</summary>${detailMeta(project)}</details>
  </header>`;
}

function figure(media, {zoom = true, eager = false, className = ''} = {}) {
  return `<figure class="detail-figure ${className}">${imageMarkup(media, {zoom, eager})}${media.caption ? `<figcaption>${esc(media.caption)}</figcaption>` : ''}</figure>`;
}

function galleryDetail(project) {
  return `<div class="detail-gallery-stage">
    ${imageMarkup(project.cover, {zoom: true, eager: true, className: 'detail-cover-image'})}
    <div class="gallery-cover-caption"><span>${esc(project.cover.caption || '')}</span><h2>${esc(project.title)}</h2></div>
  </div>
  <div class="detail-story narrow-copy"><p class="detail-summary-large">${esc(project.summary)}</p><p>${esc(project.story[0])}</p></div>
  <div class="gallery-waterfall">${project.gallery.map(item => figure(item)).join('')}</div>
  <section class="detail-specs"><h2>制作与技术</h2>${definitionList([['媒介', project.medium], ['工具', project.tools]])}</section>
  ${videoBlock(project)}
  ${project.awards.length ? `<section class="detail-awards"><h2>荣誉</h2><ul>${project.awards.map(award => `<li>${esc(award)}</li>`).join('')}</ul></section>` : ''}`;
}

function definitionList(rows) {
  const existing = rows.filter(([, values]) => values?.length);
  if (!existing.length) return '';
  return `<dl class="definition-list">${existing.map(([label, values]) => `<div><dt>${esc(label)}</dt><dd>${values.map(value => `<span>${esc(value)}</span>`).join('')}</dd></div>`).join('')}</dl>`;
}

function videoBlock(project) {
  if (!safe(project.video?.src)) return '';
  return `<section class="detail-video"><h2>影像</h2><video class="media" controls muted playsinline preload="none" poster="${esc(safe(project.video.poster))}" style="--ratio:${esc(project.cover.ratio)}" data-ratio="${esc(project.cover.ratio)}" aria-label="${esc(project.video.caption)}" src="${esc(safe(project.video.src))}"></video><p class="video-caption">${esc(project.video.caption)}</p></section>`;
}

function caseDetail(project) {
  const sceneImages = project.gallery.slice(1).filter(item => item.role === 'scene' || item.role === 'print').slice(0, 3);
  const renderImages = project.gallery.filter(item => item.role === 'render');
  const arImage = project.gallery.find(item => item.role === 'screen');
  return `<div class="case-lead">${figure(project.gallery[0], {eager: true, className: 'case-hero-figure'})}<p class="case-location">${esc(project.location)}</p></div>
    <section class="case-overview"><h2>项目资料</h2>${caseTable(project)}</section>
    <section class="case-insight"><h2>任务与洞察</h2><div><p>${esc(project.story[0])}</p><p>${esc(project.summary)}</p></div></section>
    <section class="case-solution"><h2>设计解法</h2><p>${esc(project.story[1])}</p>${renderImages.length ? `<div class="case-render-grid">${renderImages.slice(0, 2).map(item => figure(item)).join('')}</div>` : ''}</section>
    ${sceneImages.length ? `<section class="case-scenes"><h2>落地实拍</h2><div class="case-scene-strip">${sceneImages.map(item => figure(item)).join('')}</div></section>` : ''}
    <section class="case-ar"><div><h2>AR 呈现</h2><p>${esc(project.story[2] || '')}</p><p class="ar-disabled-note">二维码已停用，此处保留当时的呈现记录</p></div>${arImage ? figure(arImage) : placeholder('AR', '呈现记录待补充', '9/16')}</section>
    <section class="case-deliverables"><h2>交付清单</h2><ul>${project.deliverables.map(item => `<li><span aria-hidden="true">✓</span>${esc(item)}</li>`).join('')}</ul></section>`;
}

function researchDetail(project) {
  const systemImages = project.gallery.filter(item => item.role === 'system').slice(0, 4);
  const screens = project.gallery.filter(item => item.role === 'screen');
  const processImages = project.gallery.filter(item => item.role === 'process');
  return `<section class="research-question"><p class="research-question-label">研究问题</p><h2>${esc(project.story[0])}</h2><p>${esc(project.summary)}</p></section>
    ${figure(project.cover, {eager: true, className: `research-cover research-cover-${project.slug}`})}
    <section class="research-method"><div><h2>方法与流程</h2><p>${esc(project.story[1])}</p></div><ol>${project.role.map((item, index) => `<li><span>${String(index + 1).padStart(2, '0')}</span>${esc(item)}</li>`).join('')}</ol>${processImages.length ? `<div class="research-process-grid">${processImages.map(item => figure(item)).join('')}</div>` : ''}</section>
    <section class="research-system"><h2>视觉系统</h2><p>${esc(project.story[2])}</p><div class="research-system-grid">${systemImages.map(item => figure(item)).join('')}</div></section>
    ${screens.length ? `<section class="research-screens"><h2>原型与交互</h2><div class="research-screen-strip">${screens.map(item => figure(item)).join('')}</div></section>` : ''}
    ${project.team.length ? `<section class="research-team"><h2>团队与分工</h2><div class="team-contribution"><ul class="team-list">${project.team.map(member => `<li><strong>${esc(member.name)}</strong>${member.school ? `<span>${esc(member.school)}</span>` : ''}</li>`).join('')}</ul><ul class="contribution-list">${project.contribution.map(item => `<li>${esc(item)}</li>`).join('')}</ul></div></section>` : ''}
    ${project.story.slice(3).length || project.limits ? `<section class="research-limits"><h2>反思与边界</h2>${project.story.slice(3).map(item => `<p>${esc(item)}</p>`).join('')}<p>${esc(project.limits || '')}</p></section>` : ''}`;
}

function nextProject(project) {
  const sameKind = projectsFor(project.kind);
  if (sameKind.length > 1) return sameKind[(sameKind.indexOf(project) + 1) % sameKind.length];
  return projects[(projects.indexOf(project) + 1) % projects.length];
}

function renderDetail(project) {
  const content = {
    gallery: galleryDetail,
    case: caseDetail,
    research: researchDetail
  }[project.layout];
  if (!content) return `<section class="shell detail-not-found"><h1>暂不支持此项目模板。</h1><a class="text-link" href="${basePath}">返回首页 ↗</a></section>`;
  const next = nextProject(project);
  const dark = project.layout === 'gallery';
  document.body.classList.toggle('band-theme', dark);
  document.title = `${project.title} — Protoaxis Studio`;
  return `<article class="project-detail project-detail-${project.layout}">
    <div class="detail-layout">${detailHeader(project)}<div class="detail-content">${content(project)}</div></div>
    <a class="next-project" href="${projectRoute(next)}"><span class="label">NEXT / ${esc(trackFor(next.kind).title)}</span><strong>${esc(next.title)} ↗</strong></a>
  </article>`;
}

function bindImages(root = document) {
  const images = [...root.querySelectorAll('img[data-fallback]')];
  images.forEach(img => {
    img.addEventListener('error', () => {
      const ratio = img.dataset.ratio || '16/9';
      const node = document.createElement('div');
      node.innerHTML = placeholder('—', '素材无法加载 · 请检查路径', ratio);
      (img.closest('.image-button') || img).replaceWith(node.firstElementChild);
    }, {once: true});
  });
  imageObserver?.disconnect();
  if ('IntersectionObserver' in window) {
    imageObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const img = entry.target;
        const src = img.dataset.src;
        if (src) {
          img.src = src;
          delete img.dataset.src;
        }
        imageObserver.unobserve(img);
      });
    }, {rootMargin: '200px 0px'});
    images.filter(img => img.dataset.src).forEach(img => imageObserver.observe(img));
  } else {
    images.forEach(img => {
      if (img.dataset.src) {
        img.src = img.dataset.src;
        delete img.dataset.src;
      }
    });
  }
  root.querySelectorAll('video').forEach(video => video.addEventListener('error', () => {
    const node = document.createElement('div');
    node.innerHTML = placeholder('VIDEO', '视频无法加载', video.dataset.ratio || '16/9');
    video.replaceWith(node.firstElementChild);
  }, {once: true}));
}

function mountProject(slug) {
  const project = projects.find(item => item.slug === slug);
  if (!project) {
    document.body.classList.remove('band-theme');
    document.title = '未找到项目 — Protoaxis Studio';
    main.innerHTML = `<section class="shell detail-not-found"><h1>未找到这个项目。</h1><a class="text-link" href="${basePath}#studio">返回首页 ↗</a></section>`;
    return;
  }
  main.innerHTML = renderDetail(project);
}

function render() {
  disposeAtmosphere();
  closeMenu();
  document.querySelectorAll('[data-top]').forEach(link => { link.href = `${location.pathname}#main`; });
  const path = localPath().replace(/\/$/, '') || '/';
  const slug = path.match(/^\/work\/([^/]+)$/)?.[1];
  if (slug) {
    let decoded = '';
    try { decoded = decodeURIComponent(slug); } catch {}
    mountProject(decoded);
  } else if (path === '/') {
    document.body.classList.remove('band-theme');
    home();
  } else if (['/studio', '/collab', '/personal'].includes(path)) {
    document.body.classList.remove('band-theme');
    indexPage(path.slice(1));
  } else {
    document.body.classList.remove('band-theme');
    document.title = '页面不存在 — Protoaxis Studio';
    main.innerHTML = `<section class="shell detail-not-found"><h1>页面不存在。</h1><a class="text-link" href="${basePath}">返回首页 ↗</a></section>`;
  }
  bindImages(main);
  disposeAtmosphere = initAtmosphere(main);
  if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
  else scrollTo({top: 0, behavior: 'instant'});
}

const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
function closeMenu(focus = false) {
  nav.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  menu.innerHTML = '菜单 <span>＋</span>';
  document.body.classList.remove('menu-open');
  if (focus) menu.focus();
}

menu.onclick = () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.innerHTML = open ? '关闭 <span>×</span>' : '菜单 <span>＋</span>';
  document.body.classList.toggle('menu-open', open);
  if (open) nav.querySelector('a').focus();
};

document.addEventListener('keydown', event => {
  if (menu.getAttribute('aria-expanded') !== 'true') return;
  if (event.key === 'Escape') closeMenu(true);
  if (event.key === 'Tab') {
    const items = [menu, ...nav.querySelectorAll('a')];
    const first = items[0], last = items.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

matchMedia('(min-width:701px)').addEventListener('change', () => closeMenu());

const lightbox = document.querySelector('#lightbox');
let returnFocus;
lightbox.querySelector('.lightbox-close').onclick = () => lightbox.close();
lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
lightbox.addEventListener('close', () => returnFocus?.focus());

let toastTimer;
function toast(message) {
  const node = document.querySelector('.toast');
  node.textContent = message;
  node.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('visible'), 3500);
}

document.addEventListener('click', async event => {
  const target = event.target instanceof Element ? event.target : null;
  const zoom = target?.closest('[data-zoom]');
  if (zoom) {
    returnFocus = zoom;
    lightbox.querySelector('img').src = zoom.dataset.zoom;
    lightbox.querySelector('img').alt = zoom.dataset.alt || '';
    lightbox.querySelector('p').textContent = zoom.dataset.caption || '';
    lightbox.showModal();
    return;
  }
  const copy = target?.closest('[data-copy]');
  if (copy) {
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
      toast('小红书账号已复制');
    } catch {
      const field = document.createElement('textarea');
      field.value = copy.dataset.copy;
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.append(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      copy.focus();
      toast(copied ? '小红书账号已复制' : `请复制账号：${copy.dataset.copy}`);
    }
    return;
  }
  const link = target?.closest('a');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin) return;
  if (link.closest('nav')) closeMenu();
  if (url.pathname === location.pathname && url.hash) {
    const destination = document.getElementById(url.hash.slice(1));
    if (destination) {
      event.preventDefault();
      if (url.href !== location.href) history.pushState({}, '', `${url.pathname}${url.search}${url.hash}`);
      destination.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
      return;
    }
  }
  if (url.pathname !== location.pathname) {
    event.preventDefault();
    if (localPath() === '/') sessionStorage.setItem('homeScroll', String(scrollY));
    history.pushState({}, '', url.pathname + url.hash);
    render();
    if (link.hasAttribute('data-return')) requestAnimationFrame(() => scrollTo({top: Number(sessionStorage.getItem('homeScroll') || 0), behavior: 'instant'}));
  }
});

window.addEventListener('popstate', () => {
  render();
  if (localPath() === '/') requestAnimationFrame(() => scrollTo({top: Number(sessionStorage.getItem('homeScroll') || 0), behavior: 'instant'}));
});

render();
