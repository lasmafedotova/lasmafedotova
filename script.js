// ============================================
// Site address. Pop-ups change the address to …/works/<name>, so every file the
// script loads is turned into a full address from the site's main folder first.
// ============================================
const SITE_ROOT = new URL('.', document.currentScript?.src || location.href).href;
const fromRoot = (path) => new URL(path, SITE_ROOT).href;

// lettering set in index.html (style="--src: url('…')") → full addresses too
document.querySelectorAll('[style*="--src"]').forEach(el => {
    const m = el.style.getPropertyValue('--src').match(/url\(\s*['"]?([^'")]+)/);
    if (m) el.style.setProperty('--src', `url("${fromRoot(m[1])}")`);
});

// ============================================
// Header height → CSS variable --header-h (used to place things below the sticky header)
// ============================================
const siteHeader = document.querySelector('.site-header');
const setHeaderHeight = () =>
    document.documentElement.style.setProperty('--header-h', `${siteHeader.offsetHeight}px`);
setHeaderHeight();
new ResizeObserver(setHeaderHeight).observe(siteHeader);

// ============================================
// Cursor circles (header logo + menu, footer logo, project pop-up titles): a circle follows the cursor
// and whatever it covers changes colour (colours are in style.css:
// .nav-spot and .footer-spot). Only with a mouse/trackpad; no animation
// for people who turned on "reduce motion".
// ============================================
const CIRCLE_SPEED = 0.2;   // how quickly the circle catches up (0–1)

// Moves a circle after the cursor while it's over `area`: writes --x, --y (cursor position
// inside `box`) and --r (circle radius) on `box`, easing towards the cursor.
function followCursor(area, box, radius) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let x = 0, y = 0, r = 0, tx = 0, ty = 0, tr = 0, inside = false, frame = 0;
    const tick = () => {
        const k = still ? 1 : CIRCLE_SPEED;
        x += (tx - x) * k; y += (ty - y) * k; r += (tr - r) * k;
        box.style.setProperty('--x', `${x}px`);
        box.style.setProperty('--y', `${y}px`);
        box.style.setProperty('--r', `${r}px`);
        const moving = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(tr - r) > 0.2;
        frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const run = () => { if (!frame) frame = requestAnimationFrame(tick); };
    area.addEventListener('pointermove', e => {
        const b = box.getBoundingClientRect();
        tx = e.clientX - b.left;
        ty = e.clientY - b.top;
        if (!inside) { inside = true; x = tx; y = ty; }   // grow from under the cursor
        tr = radius();
        run();
    });
    area.addEventListener('pointerleave', () => { inside = false; tr = 0; run(); });
}

const canHover = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

// Header menu/logo and footer logo: a coloured copy of the area, cut to a circle
function cursorCircle(area, spotClass, copyClass, radius) {
    if (!area || !canHover()) return;
    const spot = document.createElement('div');
    spot.className = spotClass;
    spot.setAttribute('aria-hidden', 'true');
    const copy = document.createElement('div');
    copy.className = copyClass;
    copy.innerHTML = area.innerHTML;
    copy.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    copy.querySelectorAll('a[href]').forEach(a => a.removeAttribute('href'));  // copy is just a picture
    spot.append(copy);
    area.append(spot);
    area.classList.add('has-spot');
    followCursor(area, spot, radius);
}

// Pop-up lettering (Tool, Sketches, Process): a disc behind the letters,
// and the letters change colour where the disc is (colours in style.css)
function letterCircle(wrap, radius) {
    if (!wrap || !canHover()) return;
    const disc = document.createElement('span');
    disc.className = 'letter-disc';
    disc.setAttribute('aria-hidden', 'true');
    wrap.prepend(disc);
    wrap.classList.add('letter-circle');
    followCursor(wrap, wrap, radius);
}

// Header menu: circle = 2.2 × the menu text size
const menu = document.querySelector('.site-header .nav');
cursorCircle(menu, 'nav-spot', 'nav-spot-copy',
    () => parseFloat(getComputedStyle(menu).fontSize) * 2.2 / 2);

// Header logo: same size circle as the menu
cursorCircle(document.querySelector('.site-header .logo'), 'logo-spot', 'logo-spot-copy',
    () => parseFloat(getComputedStyle(menu).fontSize) * 2.2 / 2);

// "ABOUT" and "WORKS" headings: circle = 1.6 × the letter size
document.querySelectorAll('.about-label, .works-label').forEach(label =>
    letterCircle(label, () => parseFloat(getComputedStyle(label).fontSize) * 1.6 / 2));

// Footer logo: circle = 0.9 × the logo height
const footerLogo = document.querySelector('.footer-logo-wrap');
cursorCircle(footerLogo, 'footer-spot', 'footer-spot-copy',
    () => footerLogo.offsetHeight * 0.9 / 2);

// ============================================
// 0. HERO SCROLL ANIMATION — Header 1 → Header 12
//    The further you scroll through the hero, the later the frame.
// ============================================
const hero = document.getElementById('hero');
const frames = [...hero.querySelectorAll('.hero-frames img')];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let currentFrame = 0;
let ticking = false;

function updateHero() {
    ticking = false;
    const sticky = hero.querySelector('.hero-sticky');
    const heroTop = hero.getBoundingClientRect().top + window.scrollY;
    let start, end;
    if (getComputedStyle(sticky).position === 'sticky') {
        const pinTop = parseFloat(getComputedStyle(sticky).top);       // where the frames get pinned
        start = Math.max(0, heroTop - pinTop);                         // scroll position where frames get pinned
        end = heroTop - pinTop + hero.offsetHeight - sticky.offsetHeight;   // …and where they let go
    } else {
        // phones: not pinned — all frames go by while the first 60% of the picture scrolls away
        start = 0;
        end = Math.max(1, heroTop + sticky.offsetHeight * 0.6 - siteHeader.offsetHeight);
    }
    const progress = Math.min(Math.max((window.scrollY - start) / (end - start), 0), 1);
    const index = Math.min(frames.length - 1, Math.floor(progress * frames.length));

    if (index !== currentFrame) {
        frames[currentFrame].classList.remove('is-active');
        frames[index].classList.add('is-active');
        currentFrame = index;
    }
}

if (!reduceMotion && frames.length > 1) {
    window.addEventListener('scroll', () => {
        if (!ticking) { ticking = true; requestAnimationFrame(updateHero); }
    }, { passive: true });
    window.addEventListener('resize', updateHero);
    updateHero();
}

// ============================================
// 1. WORKS — endless row of cards gliding right → left.
//    The cards are repeated so the row never runs out; it pauses while the
//    mouse is over it, and on phones it can be swiped. Click (or Enter) on a
//    card opens its pop-up.
//    Speed: WORKS_SPEED pixels per second.
// ============================================
const WORKS_SPEED = 45;
const worksStrip = document.querySelector('.works-strip');
const worksTrack = document.querySelector('.works-track');
const worksCards = [...worksTrack.children];
let setWidth = 0;        // width of one full set of cards (incl. one gap)
let offset = 0;          // how far the row has moved left, in pixels

function fillWorks() {
    worksTrack.querySelectorAll('.is-copy').forEach(el => el.remove());
    const gap = parseFloat(getComputedStyle(worksTrack).columnGap) || 0;
    setWidth = worksTrack.scrollWidth + gap - parseFloat(getComputedStyle(worksTrack).paddingLeft) * 2;
    // enough copies to cover the screen while the first set slides out
    const copies = Math.ceil(worksStrip.clientWidth / setWidth) + 1;
    for (let k = 0; k < copies; k++) {
        worksCards.forEach(card => {
            const copy = card.cloneNode(true);
            copy.classList.add('is-copy');
            copy.setAttribute('aria-hidden', 'true');
            copy.tabIndex = -1;
            worksTrack.appendChild(copy);
        });
    }
    playWorkVideos(worksVisible);
}

// videos play (and the row moves) only while the row is on screen
let worksVisible = false;
function playWorkVideos(on) {
    worksTrack.querySelectorAll('video').forEach(v => {
        if (on) v.play().catch(() => {}); else v.pause();
    });
}
new IntersectionObserver(([entry]) => {
    worksVisible = entry.isIntersecting;
    playWorkVideos(worksVisible);
    if (worksVisible) startWorks();
}).observe(worksStrip);

let worksWidth = 0;
new ResizeObserver(() => {
    if (worksStrip.clientWidth === worksWidth) return;
    worksWidth = worksStrip.clientWidth;
    fillWorks();
}).observe(worksStrip);

// Moving the row. It stops while the mouse is over it or a card has
// keyboard focus; on phones a finger can drag it, then it carries on.
let mouseOver = false, dragging = false, dragX = 0, dragStart = 0, dragged = false;
let lastTime = 0, worksFrame = 0;
function moveWorks(time) {
    const dt = lastTime ? Math.min(time - lastTime, 100) / 1000 : 0;
    lastTime = time;
    // only keyboard focus (Tab) pauses it — a card that was clicked or tapped doesn't
    const paused = mouseOver || dragging || !!worksStrip.querySelector(':focus-visible');
    if (!paused) offset += WORKS_SPEED * dt;
    if (setWidth) offset = ((offset % setWidth) + setWidth) % setWidth;
    worksTrack.style.transform = `translate3d(${-offset}px, 0, 0)`;
    worksFrame = worksVisible ? requestAnimationFrame(moveWorks) : 0;
    if (!worksFrame) lastTime = 0;
}
function startWorks() { if (!worksFrame) worksFrame = requestAnimationFrame(moveWorks); }

worksStrip.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') mouseOver = true; });
worksStrip.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') mouseOver = false; });
worksStrip.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    dragging = true; dragged = false;
    dragX = e.clientX; dragStart = offset;
});
worksStrip.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - dragX;
    if (Math.abs(dx) > 6) dragged = true;
    offset = dragStart - dx;
});
['pointerup', 'pointercancel'].forEach(type =>
    worksStrip.addEventListener(type, () => { dragging = false; }));

// After a work's pop-up closes the browser puts focus back on its card.
// If the card was clicked or tapped, drop that focus so the row keeps moving
// (keyboard users keep their place, and the row stays paused for them).
let usedKeyboard = false;
addEventListener('keydown', () => { usedKeyboard = true; }, true);
addEventListener('pointerdown', () => { usedKeyboard = false; }, true);
document.getElementById('project-modal').addEventListener('close', () => {
    mouseOver = false;
    setTimeout(() => {
        if (!usedKeyboard && worksStrip.contains(document.activeElement)) document.activeElement.blur();
    });
});

// open the pop-up (copies open the same artwork)
worksTrack.addEventListener('click', e => {
    if (dragged) { dragged = false; return; }   // it was a swipe, not a tap
    const card = e.target.closest('.artwork');
    if (card) showWork(card);
});
worksTrack.addEventListener('keydown', e => {
    const card = e.target.closest('.artwork');
    if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); showWork(card); }
});

// ============================================
// 2. PROJECT POP-UP — opens when an artwork card is clicked
//    If the artwork has data-model="models/xxx.glb", the pop-up shows the 3D viewer.
// ============================================
// 3D model lighting. Tweak these numbers to taste:
//   environment-image: 'legacy' = light from the front, more shading; 'neutral' = even, flatter light
//   exposure:          brightness (1 = normal, lower = darker, more contrast on white objects)
//   tone-mapping:      'agx' = more filmic contrast; 'neutral' = true-to-color but flatter
//   shadow-intensity:  0 = no shadow under the model, up to 2 = strong
//   shadow-softness:   0 = sharp shadow, 1 = very soft
const VIEWER_LOOK = {
    'environment-image': 'legacy',
    'exposure': '0.85',
    'tone-mapping': 'agx',
    'shadow-intensity': '1.5',
    'shadow-softness': '0.5',
    // camera-orbit: 'horizontal angle, vertical angle, distance'.
    // Distance 100% fits the model exactly; bigger = smaller model with more space around it.
    'camera-orbit': '0deg 75deg 150%',
    'camera-target': 'auto auto auto',   // aim at the center of the model
};

const modal = document.getElementById('project-modal');
const modalTitle = modal.querySelector('.modal-title');
const modalBar = modal.querySelector('.modal-bar');
const modalBarTitle = modal.querySelector('.modal-bar-title');
const modalInfo = modal.querySelector('.modal-info');

// Sticky top bar height → --modal-bar-h (the black band starts under the bar)
new ResizeObserver(() => modal.style.setProperty('--modal-bar-h', `${modalBar.offsetHeight}px`)).observe(modalBar);

// Circles on the pop-up lettering (same effect as the front page header)
letterCircle(modal.querySelector('.modal-bar-title-wrap'),
    () => parseFloat(getComputedStyle(modalBar).fontSize) * 2.2 / 2);
letterCircle(modal.querySelector('.modal-title-wrap'),
    () => modalTitle.offsetHeight * 0.9 / 2);
letterCircle(modal.querySelector('.sketches-title-wrap'),
    () => modal.querySelector('.svg-title--sketches').offsetHeight * 1.4 / 2);
letterCircle(modal.querySelector('.process-title-wrap'),
    () => modal.querySelector('.svg-title--process').offsetHeight * 1.4 / 2);

// Width ÷ height of each title SVG (read from its viewBox), so the lettering keeps its shape
const titleRatios = new Map();
function setTitleRatio(src, el = modal) {
    const apply = (r) => el.style.setProperty('--title-ratio', r);
    if (titleRatios.has(src)) return apply(titleRatios.get(src));
    fetch(src).then(r => r.text()).then(svg => {
        const vb = (svg.match(/viewBox="([^"]+)"/) || [])[1]?.trim().split(/[\s,]+/).map(Number);
        if (vb && vb[2] && vb[3]) { titleRatios.set(src, vb[2] / vb[3]); apply(vb[2] / vb[3]); }
    }).catch(() => {});
}
const modalSketches = modal.querySelector('.modal-sketches');
const modalProcess = modal.querySelector('.modal-process');
const processTrack = modal.querySelector('.process-track');
const modalMedia = modal.querySelector('.modal-media');
const modalText = modal.querySelector('.modal-description');

let viewerResize = null;

// Band behind a video in the pop-up: a tiny one-colour video (data-band-video),
// so the band is shown exactly like the video's own background in every browser.
function addBandVideo(card) {
    if (!card.dataset.bandVideo) return;
    const band = document.createElement('video');
    band.className = 'modal-band';
    band.src = fromRoot(card.dataset.bandVideo);
    Object.assign(band, { muted: true, loop: true, playsInline: true, autoplay: true });
    band.setAttribute('aria-hidden', 'true');
    modalMedia.prepend(band);
    band.play().catch(() => {});
}

function openProject(card) {
    const { title, year, description } = card.dataset;
    const model = card.dataset.model && fromRoot(card.dataset.model);
    const sketches = card.dataset.sketches && fromRoot(card.dataset.sketches);
    const titleSvg = card.dataset.titleSvg && fromRoot(card.dataset.titleSvg);
    const process = card.dataset.process;
    let pendingViewer = null;
    const activeImg = card.querySelector('.work-media img');
    const activeVideo = card.querySelector('.work-media video');
    // picture shown while a 3D model loads: data-poster, otherwise the card's picture
    const posterSrc = card.dataset.poster || activeImg?.getAttribute('src');

    modal.classList.toggle('modal--dark', card.dataset.theme === 'dark');
    // data-band-color (optional): colour of the band behind the video / 3D model
    if (card.dataset.bandColor) modal.style.setProperty('--band', card.dataset.bandColor);
    else modal.style.removeProperty('--band');
    // Titles (big one + small one in the top bar): your SVG lettering if the artwork has one,
    // otherwise plain text
    // data-title-svg-large (optional): different lettering for the big title, e.g. on two lines
    const largeSvg = card.dataset.titleSvgLarge ? fromRoot(card.dataset.titleSvgLarge) : titleSvg;
    [[modalTitle, largeSvg], [modalBarTitle, titleSvg]].forEach(([el, src]) => {
        el.classList.toggle('svg-title', !!src);
        el.style.removeProperty('--title-ratio');
        // two-line big title: taller, so each line keeps the size from the design
        // data-title-size (optional): big title height in % of the screen width at 1920px, from the layout
        const size = parseFloat(card.dataset.titleSize);
        if (el === modalTitle) el.style.setProperty('--h', size ? `clamp(4.5rem, ${size}vw, ${size * 1.2}rem)` : '');
        if (src) {
            el.style.setProperty('--src', `url("${src}")`);
            el.innerHTML = `<span class="sr-only">${title}</span>`;
            setTitleRatio(src, el);
        } else {
            el.style.removeProperty('--src');
            el.textContent = title;
        }
    });

    // Info table on the right: data-info="Label: value | Label: value", then the year
    const rows = (card.dataset.info || '').split('|').map(s => s.trim()).filter(Boolean)
        .map(s => { const i = s.indexOf(':'); return i < 0 ? ['', s] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]; });
    if (year) rows.push(['Year', year]);
    modalInfo.replaceChildren(...rows.map(([label, value]) => {
        const row = document.createElement('div');
        row.innerHTML = '<dt></dt><dd></dd>';
        row.querySelector('dt').textContent = label;
        row.querySelector('dd').textContent = value;
        return row;
    }));

    buildProcess(process, title);

    modalSketches.hidden = !sketches;
    if (sketches) {
        const img = modalSketches.querySelector('img');
        img.onload = fitGrid;
        img.src = sketches;
        img.alt = `Sketches for ${title}`;
        loadSketchParts(sketches, title);
    }
    modalText.textContent = description || '';
    modalMedia.innerHTML = '';
    modalMedia.style.background = '';

    if (model) {
        // Show the artwork image until the 3D model has loaded
        if (posterSrc) modalMedia.style.backgroundImage = `url("${fromRoot(posterSrc)}")`;
        const viewer = document.createElement('model-viewer');
        viewer.setAttribute('src', model);
        viewer.setAttribute('alt', `3D model: ${title}`);
        viewer.setAttribute('camera-controls', '');
        viewer.setAttribute('touch-action', 'pan-y');
        viewer.setAttribute('auto-rotate', '');
        // Look of the 3D model — adjust in VIEWER_LOOK above
        Object.entries(VIEWER_LOOK).forEach(([k, v]) => viewer.setAttribute(k, v));
        viewer.addEventListener('load', () => {
            modalMedia.style.backgroundImage = 'none';
            viewer.updateFraming?.();   // re-center now that the model and pop-up size are known
        });
        pendingViewer = viewer;
    } else if (card.dataset.vimeo) {
        // full video from Vimeo (with sound and controls)
        const frame = document.createElement('iframe');
        // data-vimeo-h = the private key from an "Unlisted" video's embed code (?h=…)
        const key = card.dataset.vimeoH ? `h=${card.dataset.vimeoH}&` : '';
        frame.src = `https://player.vimeo.com/video/${card.dataset.vimeo}?${key}autopause=0&dnt=1&title=0&byline=0&portrait=0`;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';   // lets Vimeo see the video is on your site
        frame.title = title;
        frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
        frame.setAttribute('allowfullscreen', '');
        frame.className = 'modal-vimeo' + (card.dataset.videoFit === 'inset' ? ' modal-vimeo--inset' : '');
        addBandVideo(card);
        modalMedia.appendChild(frame);
    } else if (activeVideo) {
        // looping video, large
        const video = document.createElement('video');
        video.src = fromRoot(activeVideo.getAttribute('src'));
        video.poster = fromRoot(activeVideo.getAttribute('poster'));
        Object.assign(video, { muted: true, loop: true, playsInline: true, autoplay: true });
        video.setAttribute('aria-label', title);
        modalMedia.style.background = getComputedStyle(activeVideo.parentElement).backgroundColor;
        addBandVideo(card);
        modalMedia.appendChild(video);
    } else if (card.dataset.heroSlides) {
        // data-hero-slides="a.svg, b.svg, c.svg": drawings take turns at the top (white on black)
        const slides = document.createElement('div');
        slides.className = 'modal-slides';
        card.dataset.heroSlides.split(',').map(s => s.trim()).filter(Boolean).forEach((src, i, all) => {
            const img = document.createElement('img');
            img.src = fromRoot(src);
            img.alt = i ? '' : title;
            img.style.animationDuration = `${all.length * 3}s`;          // 3 seconds each
            img.style.animationDelay = `${-(all.length - i) * 3}s`;
            slides.appendChild(img);
        });
        modalMedia.appendChild(slides);
    } else if (activeImg) {
        const copy = activeImg.cloneNode();
        copy.src = fromRoot(activeImg.getAttribute('src'));   // full address
        modalMedia.appendChild(copy);
    }

    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    fitGrid();

    // Add the 3D viewer only after the pop-up is open, so it knows its real size,
    // and re-fit the model whenever the box changes size (e.g. turning a phone)
    if (pendingViewer) {
        modalMedia.appendChild(pendingViewer);
        const viewer = pendingViewer;
        requestAnimationFrame(() => viewer.updateFraming?.());
        viewerResize = new ResizeObserver(() => viewer.updateFraming?.());
        viewerResize.observe(modalMedia);
    }
}

// ---------- Sketches appearing part by part while scrolling ----------
// If the sketches SVG is split into <g class="sketch-part"> groups
// (images/tool-sketches-v3.svg), the drawing is placed in the page and each part
// fades in, in order, as you scroll through the Sketches section. All parts are
// fully visible by the time the Process section comes into view.
// An SVG without parts is simply shown as a picture.
const sketchSvgs = new Map();
let sketchParts = [];

function loadSketchParts(src, title) {
    const img = modalSketches.querySelector('img');
    modalSketches.querySelector('.sketches-svg')?.remove();
    sketchParts = [];
    img.hidden = false;
    if (!/\.svg$/i.test(src)) return;
    const text = sketchSvgs.get(src) || fetch(src).then(r => r.text());
    sketchSvgs.set(src, text);
    Promise.resolve(text).then(svgText => {
        if (img.getAttribute('src') !== src || !svgText.includes('sketch-part')) return;
        const holder = document.createElement('div');
        holder.innerHTML = svgText.replace(/<\?xml[^>]*>/, '');
        const svg = holder.querySelector('svg');
        if (!svg) return;
        svg.classList.add('sketches-svg');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', `Sketches for ${title}`);
        img.hidden = true;
        img.after(svg);
        sketchParts = [...svg.querySelectorAll('.sketch-part')];
        fitGrid();
        updateSketchParts();
    }).catch(() => {});
}

function updateSketchParts() {
    if (!sketchParts.length) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        sketchParts.forEach(g => { g.style.opacity = 1; });
        return;
    }
    const screen = modal.clientHeight;
    const box = modalSketches.getBoundingClientRect();
    // starts when the top of Sketches reaches 3/4 down the screen,
    // ends when its bottom reaches the bottom of the screen (just before Process)
    const scrolled = screen * 0.75 - box.top;
    const distance = Math.max(box.height - screen * 0.25, 1);
    const progress = Math.min(Math.max(scrolled / distance, 0), 1);
    const n = sketchParts.length;
    sketchParts.forEach((g, i) => {
        g.style.opacity = Math.min(Math.max(progress * n - i, 0), 1);
    });
}

let sketchFrame = 0;
const queueSketchUpdate = () => {
    if (!sketchFrame) sketchFrame = requestAnimationFrame(() => { sketchFrame = 0; updateSketchParts(); });
};
modal.addEventListener('scroll', queueSketchUpdate, { passive: true });
window.addEventListener('resize', queueSketchUpdate);

// ---------- Grid behind the sketches ----------
// The box is 19 grid squares wide (as in the design). Its height is rounded up to
// whole squares, so the grid always ends on a full line — on any screen size.
const GRID_COLUMNS = 19;

function fitGrid() {
    if (modalSketches.hidden) return;
    const square = modalSketches.clientWidth / GRID_COLUMNS;
    modalSketches.style.setProperty('--sq', `${square}px`);
    modalSketches.style.height = 'auto';
    const rows = Math.ceil((modalSketches.offsetHeight - 1) / square - 0.01);
    modalSketches.style.height = `${rows * square + 1}px`;
}

new ResizeObserver(() => { if (modal.open) fitGrid(); }).observe(modal);

// ---------- Process photos: sliding strip ----------
let processPhotos = [];

function buildProcess(list, title) {
    processPhotos = (list || '').split(',').map((s) => s.trim()).filter(Boolean).map(fromRoot);
    modalProcess.hidden = processPhotos.length === 0;
    processTrack.innerHTML = '';
    if (!processPhotos.length) return;

    // The photos are added twice so the strip can loop without a gap
    [...processPhotos, ...processPhotos].forEach((src, i) => {
        const n = i % processPhotos.length;
        const btn = document.createElement('button');
        btn.className = 'process-item';
        btn.setAttribute('aria-label', `Open process photo ${n + 1} of ${processPhotos.length}`);
        if (i >= processPhotos.length) { btn.tabIndex = -1; btn.setAttribute('aria-hidden', 'true'); }
        btn.innerHTML = `<img src="${src.replace(/\.webp$/, '-sm.webp')}" alt="${title} — process ${n + 1}" loading="lazy">`;
        btn.addEventListener('click', () => openLightbox(n));
        processTrack.appendChild(btn);
    });

    // Speed: about 7 seconds per photo (change 7 to make it faster/slower)
    processTrack.style.setProperty('--duration', `${processPhotos.length * 7}s`);
}

// ---------- Photo viewer ----------
const lightbox = document.getElementById('lightbox');
const lightboxImg = lightbox.querySelector('.lightbox-img');
const lightboxCount = lightbox.querySelector('.lightbox-count');
let lightboxIndex = 0;

function showPhoto(i) {
    lightboxIndex = (i + processPhotos.length) % processPhotos.length;
    lightboxImg.src = processPhotos[lightboxIndex];
    lightboxImg.alt = `Process photo ${lightboxIndex + 1}`;
    lightboxCount.textContent = `${lightboxIndex + 1} / ${processPhotos.length}`;
}

function openLightbox(i) {
    showPhoto(i);
    lightbox.showModal();
}

lightbox.querySelector('.lightbox-prev').addEventListener('click', () => showPhoto(lightboxIndex - 1));
lightbox.querySelector('.lightbox-next').addEventListener('click', () => showPhoto(lightboxIndex + 1));
lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
// click on the dark area around the photo closes it
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
lightbox.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') showPhoto(lightboxIndex + 1);
    if (e.key === 'ArrowLeft') showPhoto(lightboxIndex - 1);
});
// swipe on phones
let lbX = null;
lightbox.addEventListener('touchstart', (e) => { lbX = e.touches[0].clientX; }, { passive: true });
lightbox.addEventListener('touchend', (e) => {
    if (lbX === null) return;
    const dx = e.changedTouches[0].clientX - lbX;
    if (Math.abs(dx) > 40) showPhoto(lightboxIndex + (dx < 0 ? 1 : -1));
    lbX = null;
});

modal.querySelector('.modal-close').addEventListener('click', () => modal.close());
modal.addEventListener('close', () => {
    modalMedia.innerHTML = '';              // stops the 3D viewer
    viewerResize?.disconnect();
    viewerResize = null;
    // back to the main address
    if (currentWork()) {
        if (pushedWork) history.back();
        else history.replaceState(null, '', SITE_ROOT);
    }
    pushedWork = false;
    returnToWorks();
});

// After closing an artwork the visitor lands back at the Works row:
// at the spot they left, or — if they came straight from a link — at the Works heading.
// (Some browsers, e.g. Safari, would otherwise jump to the top of the page.)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
let worksReturnY = null;
function returnToWorks() {
    const go = () => {
        if (worksReturnY !== null) window.scrollTo({ top: worksReturnY, behavior: 'instant' });
        else document.getElementById('works').scrollIntoView({ behavior: 'instant' });
    };
    go();
    requestAnimationFrame(go);
    setTimeout(go, 60);       // again, after the browser has handled "back"
}

// ---------- Address of each artwork: …/works/<name> ----------
// <name> is the title in small letters with dashes ("Latvian sayings" → latvian-sayings),
// or data-slug="…" on the artwork if you want a different one.
// Visiting such a link directly is handled by 404.html, which sends the visitor
// to the main page with ?work=<name>; the pop-up then opens here.
let pushedWork = false;

function slugOf(card) {
    return card.dataset.slug || (card.dataset.title || '').toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')      // ā → a
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
const cardFor = (slug) => [...document.querySelectorAll('.artwork')].find(c => slugOf(c) === slug);
function currentWork() {
    if (!location.href.startsWith(SITE_ROOT)) return null;
    const m = location.href.slice(SITE_ROOT.length).match(/^works\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : null;
}

// open an artwork from the Works row and change the address
function showWork(card) {
    worksReturnY = window.scrollY;     // remember where the visitor was
    openProject(card);
    history.pushState({ work: slugOf(card) }, '', fromRoot(`works/${slugOf(card)}`));
    pushedWork = true;
}

// browser Back / Forward buttons
window.addEventListener('popstate', () => {
    const card = currentWork() && cardFor(currentWork());
    if (card) { pushedWork = true; openProject(card); }
    else if (modal.open) { pushedWork = false; modal.close(); }
});

// arriving with a link to an artwork (…/works/tool, or ?work=tool from 404.html)
{
    const asked = new URLSearchParams(location.search).get('work') || currentWork();
    const card = asked && cardFor(asked);
    if (card) {
        history.replaceState({ work: asked }, '', fromRoot(`works/${asked}`));
        openProject(card);
    } else if (asked) {
        history.replaceState(null, '', SITE_ROOT);
    }
}

// ============================================
// 3. "BLACK" MODE TOGGLE in the footer (remembered between visits)
// ============================================
const themeSwitch = document.getElementById('theme-switch');

try {
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark');
        themeSwitch.checked = true;
    }
} catch (e) { /* storage not available — ignore */ }

themeSwitch.addEventListener('change', () => {
    document.body.classList.toggle('dark', themeSwitch.checked);
    try { localStorage.setItem('theme', themeSwitch.checked ? 'dark' : 'light'); } catch (e) {}
});
