document.addEventListener("DOMContentLoaded", () => {
    const state = { lang: getInitialLanguage(), theme: localStorage.getItem('theme') || 'dark', data: {} };
    const dom = {
        title: document.getElementById('typingTitle'),
        bio: document.getElementById('bioContent'),
        journals: document.getElementById('journalList'),
        conferences: document.getElementById('confList'),
        patents: document.getElementById('patentList'),
        projects: document.getElementById('projectList'),
        sJournal: document.getElementById('serviceJournalList'),
        sConf: document.getElementById('serviceConfList'),
        cursorDot: document.getElementById('cursorDot'),
        cursorOutline: document.getElementById('cursorOutline'),
        progress: document.getElementById('scrollProgress')
    };

    const cursor = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const mouseEffects = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

    init();

    function getInitialLanguage() {
        const savedLanguage = localStorage.getItem('language');
        if (savedLanguage === 'en' || savedLanguage === 'zh') return savedLanguage;

        const preferences = navigator.languages?.length ? navigator.languages : [navigator.language];
        const supportedLanguage = preferences.find(language => /^(zh|en)(-|$)/i.test(language));
        return /^zh(-|$)/i.test(supportedLanguage ?? '') ? 'zh' : 'en';
    }

    async function init() {
        applyTheme();
        playOpening();
        await loadData();
        if (state.data.profile) {
            const { en, zh_Hans } = state.data.profile.intro;
            dom.bio.innerHTML = `
                <div class="bio-text" lang="en">${en}</div>
                <div class="bio-text" lang="zh-Hans">${zh_Hans}</div>
            `;
        }
        renderAll();
        setupEffects();
        setupTabs();
        setupSteganography();
        setupClickEffects();
    }

    function playOpening() {
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
        const opening = document.createElement('dialog');
        opening.className = 'site-opening';
        opening.setAttribute('aria-labelledby', 'openingTitle');
        const zh = state.lang === 'zh';
        opening.lang = zh ? 'zh-Hans' : 'en';
        opening.innerHTML = `
            <div class="opening-scene">
                <canvas class="opening-sky" aria-hidden="true"></canvas>
                <div class="opening-meteors" aria-hidden="true"><i></i><i></i><i></i></div>
                <div class="opening-grid-cell" aria-hidden="true"></div>
                <div class="opening-orbits" aria-hidden="true"><i></i><i></i><i></i></div>
                <div class="opening-mark">
                    <div class="opening-monogram" aria-hidden="true">
                        <svg viewBox="0 0 76 54" fill="currentColor">
                            <path d="M1 5h13l10 17L40 5h15L29 33l-5 16H11l6-18z"/>
                            <path fill="var(--accent)" d="M37 30l17-18-8 26h28L64 49H31z"/>
                        </svg>
                    </div>
                    <h1 id="openingTitle" lang="en">Yijie Lin</h1>
                    <button class="opening-enter" autofocus>
                        ${zh ? '进入主页' : 'Enter Profile'}
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M3 12h17m-7-7 7 7-7 7"/>
                        </svg>
                    </button>
                </div>
            </div>
            <div class="opening-scan" aria-hidden="true"></div>
        `;
        document.body.appendChild(opening);
        const enter = opening.querySelector('.opening-enter');
        const gridCell = opening.querySelector('.opening-grid-cell');
        const sky = opening.querySelector('.opening-sky');
        const orbits = opening.querySelector('.opening-orbits');
        const skyObserver = new ResizeObserver(() => drawOpeningSky(sky, orbits));

        function lightGridCell(event) {
            gridCell.style.left = `${Math.floor(event.clientX / 42) * 42}px`;
            gridCell.style.top = `${Math.floor(event.clientY / 42) * 42}px`;
        }

        opening.addEventListener('cancel', event => event.preventDefault());
        opening.addEventListener('pointermove', event => {
            event.stopPropagation();
            if (reducedMotion.matches || event.pointerType !== 'mouse') return;
            lightGridCell(event);
            opening.style.setProperty('--opening-x', `${event.clientX}px`);
            opening.style.setProperty('--opening-y', `${event.clientY}px`);
        });
        opening.addEventListener('pointerleave', () => {
            gridCell.style.removeProperty('left');
            opening.style.removeProperty('--opening-x');
            opening.style.removeProperty('--opening-y');
        });
        opening.addEventListener('click', event => {
            event.stopPropagation();
            if (reducedMotion.matches || event.target.closest('.opening-mark') || opening.classList.contains('is-entering')) return;
            lightGridCell(event);
            const pulses = opening.querySelectorAll('.opening-pulse');
            if (pulses.length >= 8) pulses[0].remove();
            const pulse = document.createElement('span');
            pulse.className = 'opening-pulse';
            pulse.setAttribute('aria-hidden', 'true');
            pulse.style.left = `${event.clientX}px`;
            pulse.style.top = `${event.clientY}px`;
            opening.appendChild(pulse);
            pulse.addEventListener('animationend', () => pulse.remove(), { once: true });
        });
        enter.addEventListener('click', event => {
            if (opening.classList.contains('is-entering')) return;
            const finish = () => {
                skyObserver.disconnect();
                opening.close();
                opening.remove();
                if (event.detail === 0) document.querySelector('.tab-btn.active').focus({ preventScroll: true });
            };
            setupSmartCanvas();
            typeWriter("Yijie Lin（林翼洁）", dom.title);
            if (reducedMotion.matches) {
                finish();
                return;
            }
            opening.classList.add('is-entering');
            const reveal = opening.getAnimations().find(animation => animation.animationName === 'opening-reveal');
            if (reveal) reveal.finished.then(finish, finish);
            else finish();
        });
        opening.showModal();
        skyObserver.observe(sky);
    }

    // Paint the star field once per size. Only the lights on the ellipse move.
    function drawOpeningSky(canvas, orbits) {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        const scale = Math.min(window.devicePixelRatio, 2);
        canvas.width = w * scale;
        canvas.height = h * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.scale(scale, scale);
        const dark = state.theme === 'dark';
        const blue = dark ? '#68acff' : '#306cdc';
        const ice = dark ? '#dcf4ff' : '#2056b5';
        const tau = Math.PI * 2;
        let seed = 728;
        const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

        function star(x, y, r, alpha) {
            ctx.fillStyle = ice;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, tau);
            ctx.fill();
            if (r > 1.35) {
                ctx.globalAlpha *= 0.6;
                ctx.fillRect(x - r * 3, y - 0.4, r * 6, 0.8);
                ctx.fillRect(x - 0.4, y - r * 3, 0.8, r * 6);
            }
        }

        // Rotate the orbit towards vertical as the viewport narrows.
        const portrait = Math.min(1, Math.max(0, (1.2 - w / h) * 2));
        const rx = Math.min(w * (0.41 + 0.19 * portrait), Math.max(h * 0.72, 240), 780);
        const ry = Math.min(w * (0.29 + 0.12 * portrait), Math.max(h * 0.29, 130), 360);
        const angle = -15 - 43 * portrait;
        orbits.style.transform = `rotate(${angle}deg)`;
        orbits.style.setProperty('--track', `ellipse(${rx}px ${ry}px at 50% 50%)`);
        ctx.translate(w / 2, h / 2);
        for (let i = 0; i < Math.min(w * h / 1600, 1800); i++) {
            const x = (random() - 0.5) * w, y = (random() - 0.5) * h;
            const distance = Math.hypot(x / Math.max(rx * 0.48, 130), y / Math.max(ry * 0.7, 108));
            const fade = Math.min(1, Math.max(0, (distance - 0.7) * 2));
            star(x, y, 0.35 + random() ** 5 * 1.1, fade * (random() * 0.65 + 0.12));
        }
        ctx.rotate(angle * Math.PI / 180);

        // Narrow, inclined arcs and a halo of dust share the same centre.
        const light = ctx.createLinearGradient(-rx, 0, rx, 0);
        light.addColorStop(0, blue);
        light.addColorStop(0.11, ice);
        light.addColorStop(0.48, dark ? '#255499' : '#87b9fa');
        light.addColorStop(0.88, ice);
        light.addColorStop(1, blue);
        ctx.strokeStyle = light;
        function ring(a, b, tilt, opacity, width) {
            ctx.beginPath();
            ctx.ellipse(0, 0, rx * a, ry * b, tilt, 0, tau);
            ctx.lineWidth = width;
            ctx.globalAlpha = opacity;
            ctx.stroke();
        }
        ring(1.16, 1.18, 0.06, 0.18, 0.8);
        ring(0.93, 1.04, -0.12, 0.32, 0.8);
        ring(1.03, 0.96, 0.06, 0.42, 0.7);
        ctx.shadowColor = dark ? '#378cff' : '#5998ff';
        ctx.shadowBlur = 10 * scale;
        ring(1, 1, 0, 0.95, 1.25);
        ctx.shadowBlur = 0;
        ctx.setLineDash([1, 6]);
        ring(1.08, 1.1, 0, 0.55, 1);
        for (let i = 0; i < Math.min(rx * 4, 2400); i++) {
            const t = random() * tau;
            const radius = 1 + (random() - 0.5) * random() ** 2 * 0.45;
            star(rx * radius * Math.cos(t), ry * radius * Math.sin(t), random() + 0.15, random() * 0.57);
        }
    }

    async function loadData() {
        try {
            const [profile, journals, conferences, patents, service, projects] = await Promise.all([
                fetch('data/profile.json').then(r => r.json()),
                fetch('data/journals.json').then(r => r.json()),
                fetch('data/conferences.json').then(r => r.json()),
                fetch('data/patents.json').then(r => r.json()),
                fetch('data/service.json').then(r => r.json()),
                fetch('data/projects.json').then(r => r.json()).catch(() => [])
            ]);
            state.data = { profile, journals, conferences, patents, service, projects };
        } catch (e) {
            console.error(e);
            dom.bio.innerHTML = "<span style='color:red'>Data load failed. Please use Live Server.</span>";
        }
    }

    function renderAll() {
        if (!state.data.profile) return;

        renderList(state.data.journals, dom.journals, true);
        renderList(state.data.conferences, dom.conferences, true);
        renderPatents(state.data.patents);
        renderProjects(state.data.projects);
        renderService(state.data.service);
        updateStaticText();
    }

    function renderRankingTags(tags = []) {
        const zones = { 1: '一', 2: '二', 3: '三', 4: '四' };
        const order = ['CCF', 'CAS', 'JCR'];
        return tags.filter(tag => !/^JCR Q[234]$/.test(tag))
            .sort((a, b) => order.indexOf(a.split(' ')[0]) - order.indexOf(b.split(' ')[0]))
            .map(tag => {
                const label = state.lang === 'en' ? tag : tag
                    .replace(/^JCR Q([1-4])$/, (_, zone) => `JCR${zones[zone]}区`)
                    .replace(/^CAS T([1-4])( TOP)?$/, (_, zone, top) => `中科院${zones[zone]}区${top ?? ''}`);
                return `<span class="tag" data-type="${tag}">${label}</span>`;
            }).join('');
    }

    function renderList(data, container, showIndex) {
        container.innerHTML = '';
        if (!data) return;
        const sortedData = [...data].sort((a, b) => (b.id || 0) - (a.id || 0));

        sortedData.forEach((p, idx) => {
            const card = document.createElement('div');
            card.className = 'paper-card tilt-card record-card publication-card';
            card.style.animationDelay = `${idx * 100}ms`;

            const authors = p.authors.replace(/(Yijie Lin|林翼洁)/g, '<strong class="record-person">$1</strong>');
            const tags = renderRankingTags(p.tags);

            let publicationInfo = p.journal || p.conference;
            const parts = [];
            if (p.volume) parts.push(`Vol. ${p.volume}`);
            if (p.issue) parts.push(`No. ${p.issue}`);
            if (p.articleId) parts.push(`Article ${p.articleId}`);
            if (p.pages) parts.push(`pp. ${p.pages}`);
            if (p.year) parts.push(`${p.year}`);
            if (parts.length > 0) publicationInfo += `, ${parts.join(', ')}`;

            let linksHtml = '';
            if (p.links) {
                if (p.links.doi) linksHtml += `<a class="paper-link" href="${p.links.doi}" target="_blank"><i class="fas fa-link"></i> DOI</a>`;
                if (p.links.publisher) linksHtml += `<a class="paper-link" href="${p.links.publisher}" target="_blank"><i class="fas fa-link"></i> ${state.lang === 'zh' ? '期刊原文' : 'Publisher'}</a>`;
                if (p.links.pdf) linksHtml += `<a class="paper-link" href="${p.links.pdf}" target="_blank"><i class="fas fa-file-pdf"></i> PDF</a>`;
            }

            const indexHtml = showIndex ? `<span class="index-num">#${idx + 1}</span>` : '';

            card.innerHTML = `
                <h3 class="paper-title">${indexHtml}${p.title}</h3>
                <div class="record-detail">
                    <div>${authors}</div>
                    <div class="publication-venue">${publicationInfo}</div>
                </div>
                ${tags ? `<div class="record-tags">${tags}</div>` : ''}
                ${linksHtml ? `<div class="paper-links">${linksHtml}</div>` : ''}
            `;
            container.appendChild(card);
            initTilt(card);
        });
    }

    function renderPatents(data) {
        dom.patents.innerHTML = '';
        if (!data) return;
        const isEnglish = state.lang === 'en';
        data.forEach((p, idx) => {
            const card = document.createElement('div');
            card.className = 'paper-card tilt-card record-card';
            card.style.animationDelay = `${idx * 100}ms`;

            const title = isEnglish ? p.titleEn ?? p.title : p.title;
            const names = isEnglish ? p.authorsEn ?? p.authors : p.authors;
            const authors = (names ?? '').replace(/(Yijie Lin|林翼洁)/g, '<strong class="record-person">$1</strong>');
            const statusLabels = { '实质审查': 'Substantive Examination', '发明授权': 'Granted' };
            const status = isEnglish ? statusLabels[p.status] ?? p.status : p.status;

            card.innerHTML = `
                <h3 class="paper-title">${title}</h3>
                <div class="record-meta">
                    ${p.id ? `<span class="record-id">${p.id}</span>` : ''}
                    ${status ? `<span class="tag" data-status="${p.status}">${status}</span>` : ''}
                </div>
                ${authors ? `<div class="record-detail"><div><span class="record-label">${isEnglish ? 'Inventors' : '发明人'}</span> ${authors}</div></div>` : ''}
            `;

            dom.patents.appendChild(card);
            initTilt(card);
        });
    }

    function renderProjects(data) {
        dom.projects.innerHTML = '';
        if (!data || data.length === 0) return;

        const isEnglish = state.lang === 'en';
        const sponsorLabel = isEnglish ? 'Sponsor' : '机构';
        const idLabel = isEnglish ? 'No.' : '编号';
        const amountLabel = isEnglish ? 'Funding' : '经费';
        const periodLabel = isEnglish ? 'Period' : '期间';

        data.forEach((p, idx) => {
            const card = document.createElement('div');
            card.className = 'paper-card tilt-card record-card';
            card.style.animationDelay = `${idx * 100}ms`;

            const title = isEnglish ? p.titleEn ?? p.title : p.title;
            const role = isEnglish ? p.roleEn ?? p.role : p.role;
            const amount = isEnglish ? p.amountEn ?? p.amount : p.amount;
            const roles = Array.isArray(role) ? role : [role].filter(Boolean);
            const roleTags = roles.map(label => `<span class="tag">${label}</span>`).join('');

            card.innerHTML = `
                <h3 class="paper-title">${title}</h3>
                ${roleTags ? `<div class="record-tags">${roleTags}</div>` : ''}
                <div class="record-detail">
                    ${p.sponsor ? `<div><span class="record-label">${sponsorLabel}</span> ${p.sponsor}</div>` : ''}
                    ${p.id ? `<div><span class="record-label">${idLabel}</span> ${p.id}</div>` : ''}
                    ${amount ? `<div><span class="record-label">${amountLabel}</span> ${amount}</div>` : ''}
                    ${p.period ? `<div><span class="record-label">${periodLabel}</span> ${p.period}</div>` : ''}
                </div>
            `;

            if (p.presentation) {
                const { event, description, descriptionEn } = p.presentation;
                const row = document.createElement('div');
                const label = document.createElement('span');
                label.className = 'record-label';
                label.textContent = isEnglish ? 'Presentation' : '发表';
                row.append(label, ` ${event} · ${isEnglish ? descriptionEn : description}`);
                card.querySelector('.record-detail').appendChild(row);
            }

            dom.projects.appendChild(card);
            initTilt(card);
        });
    }

    function renderService(data) {
        const rank = (tags, pattern, fallback) => {
            const match = tags.map(tag => tag.match(pattern)).find(Boolean);
            return match ? Number(match[1]) : fallback;
        };
        const rankJournal = journal => {
            const tags = journal.tags ?? [];
            const ccf = ['CCF A', 'CCF B', 'CCF C'].findIndex(tag => tags.includes(tag));
            return [
                ccf === -1 ? 3 : ccf,
                rank(tags, /^CAS T([12])(?: TOP)?$/, 3),
                tags.some(tag => tag.endsWith(' TOP')) ? 0 : 1,
                rank(tags, /^JCR Q([1-4])$/, 5),
                -(journal.impactFactor ?? 0)
            ];
        };
        const journals = [...(data.journals ?? [])].sort((a, b) => {
            const first = rankJournal(a);
            const second = rankJournal(b);
            return first.map((value, index) => value - second[index]).find(value => value !== 0) ?? 0;
        });
        const fill = (list, target) => {
            target.innerHTML = '';
            if (!list) return;
            list.forEach((i, idx) => {
                const li = document.createElement('li');
                li.style.animation = `fadeSlideUpStagger 0.5s ease backwards ${idx * 50}ms`;
                const tags = renderRankingTags(i.tags);
                li.innerHTML = `<span>${i.name}</span>${tags ? `<div class="service-tags">${tags}</div>` : ''}`;
                target.appendChild(li);
            });
        };
        fill(journals, dom.sJournal);
        fill(data.conferences, dom.sConf);
    }

    function setupClickEffects() {
        document.addEventListener('click', (e) => {
            if (e.detail === 0) return;
            const target = e.target;

            if (target.closest('button') || target.closest('a') || target.closest('.tab-btn') || target.closest('.decrypt-btn')) {
                spawnBurst(e.clientX, e.clientY);
                return;
            }

            if (target.closest('.paper-card') || target.closest('.stego-console')) {
                spawnSonicRing(e.clientX, e.clientY);
                return;
            }

            spawnRipple(e.clientX, e.clientY);
        });

        function spawnRipple(x, y) {
            const el = document.createElement('div');
            el.className = 'click-ripple';
            el.style.left = `${x}px`;
            el.style.top = `${y}px`;
            document.body.appendChild(el);
            setTimeout(() => el.remove(), 600);
        }

        function spawnBurst(x, y) {
            const particleCount = 8;
            for (let i = 0; i < particleCount; i++) {
                const el = document.createElement('div');
                el.className = 'click-burst-particle';
                el.style.left = `${x}px`;
                el.style.top = `${y}px`;

                const angle = (Math.PI * 2 * i) / particleCount;
                const dist = 20 + Math.random() * 30;

                el.style.setProperty('--tx', `calc(-50% + ${Math.cos(angle) * dist}px)`);
                el.style.setProperty('--ty', `calc(-50% + ${Math.sin(angle) * dist}px)`);

                document.body.appendChild(el);
                setTimeout(() => el.remove(), 500);
            }
        }

        function spawnSonicRing(x, y) {
            const el = document.createElement('div');
            el.className = 'click-sonic';
            el.style.left = `${x}px`;
            el.style.top = `${y}px`;
            document.body.appendChild(el);
            setTimeout(() => el.remove(), 500);
        }
    }

    function setupEffects() {
        document.addEventListener('pointermove', (e) => {
            if (!mouseEffects.matches || e.pointerType !== 'mouse') return;
            cursor.targetX = e.clientX;
            cursor.targetY = e.clientY;
            dom.cursorDot.style.left = `${e.clientX}px`;
            dom.cursorDot.style.top = `${e.clientY}px`;
            if (!document.body.classList.contains('custom-cursor')) {
                cursor.x = cursor.targetX;
                cursor.y = cursor.targetY;
                document.body.classList.add('custom-cursor');
                animateCursor();
            }
        });

        function animateCursor() {
            if (!mouseEffects.matches) {
                document.body.classList.remove('custom-cursor');
                return;
            }
            const speed = 0.15;
            cursor.x += (cursor.targetX - cursor.x) * speed;
            cursor.y += (cursor.targetY - cursor.y) * speed;
            dom.cursorOutline.style.left = `${cursor.x}px`;
            dom.cursorOutline.style.top = `${cursor.y}px`;
            requestAnimationFrame(animateCursor);
        }

        document.querySelectorAll('.magnetic-btn').forEach(btn => {
            btn.addEventListener('pointermove', (e) => {
                if (!mouseEffects.matches || e.pointerType !== 'mouse') return;
                const r = btn.getBoundingClientRect();
                const x = e.clientX - r.left - r.width / 2;
                const y = e.clientY - r.top - r.height / 2;
                btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px)`;
            });
            btn.addEventListener('mouseleave', () => btn.style.transform = 'translate(0,0)');
        });

        const frame = document.querySelector('.stego-console');
        const container = document.querySelector('.profile-image-container');
        if (container && frame) {
            container.addEventListener('pointermove', (e) => {
                if (!mouseEffects.matches || e.pointerType !== 'mouse') return;
                const rect = container.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;
                const rotateX = ((y - centerY) / centerY) * -4;
                const rotateY = ((x - centerX) / centerX) * 4;
                frame.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
            });
            container.addEventListener('mouseleave', () => {
                frame.style.transform = `perspective(1000px) rotateX(0) rotateY(0)`;
            });
        }

        const scrollBtn = document.getElementById('scrollTop');
        function updateScroll() {
            const h = document.documentElement.scrollHeight - document.documentElement.clientHeight;
            const progress = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
            dom.progress.style.width = `${progress * 100}%`;
            scrollBtn.classList.toggle('visible', window.scrollY > 100);
        }
        window.addEventListener('scroll', updateScroll);
        window.addEventListener('resize', updateScroll);
        new ResizeObserver(updateScroll).observe(document.body);

        scrollBtn.addEventListener('click', (e) => {
            window.scrollTo({ top: 0, behavior: 'smooth' });

            const rect = scrollBtn.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;

            for (let i = 0; i < 12; i++) {
                createRocketParticle(centerX, centerY);
            }
        });

        function createRocketParticle(x, y) {
            const p = document.createElement('div');
            p.className = 'rocket-particle';
            p.style.left = `${x}px`;
            p.style.top = `${y}px`;

            const vx = (Math.random() - 0.5) * 40 + 'px';
            p.style.setProperty('--vx', vx);

            document.body.appendChild(p);
            setTimeout(() => p.remove(), 600);
        }
    }

    function initTilt(element) {
        element.addEventListener('pointermove', (e) => {
            if (!mouseEffects.matches || e.pointerType !== 'mouse') return;
            const rect = element.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const cx = rect.width / 2;
            const cy = rect.height / 2;
            const rx = -((y - cy) / cy) * 3;
            const ry = ((x - cx) / cx) * 3;
            element.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.02)`;
        });
        element.addEventListener('mouseleave', () => {
            element.style.transition = 'transform 0.5s ease';
            element.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale(1)';
            setTimeout(() => { element.style.transition = ''; }, 500);
        });
    }

    function setupSmartCanvas() {
        const cvs = document.getElementById('neuralCanvas'), ctx = cvs.getContext('2d');
        if (!ctx) return;
        const nodes = [];
        let w, h;
        const resize = () => {
            const width = window.innerWidth, height = window.innerHeight;
            if (!width || !height) return;
            for (const node of nodes) {
                node.x *= width / w;
                node.y *= height / h;
            }
            w = cvs.width = width;
            h = cvs.height = height;
        };
        window.addEventListener('resize', resize); resize();
        let mouse = { x: null, y: null, radius: 150 };
        window.addEventListener('mousemove', e => { mouse.x = e.x; mouse.y = e.y; });
        window.addEventListener('mouseleave', () => { mouse.x = null; mouse.y = null; });

        class Node {
            constructor() {
                this.x = Math.random() * w; this.y = Math.random() * h;
                this.vx = (Math.random() - .5) * 0.5; this.vy = (Math.random() - .5) * 0.5;
            }
            update() {
                this.x += this.vx; this.y += this.vy;
                if (this.x < 0 || this.x > w) this.vx *= -1; if (this.y < 0 || this.y > h) this.vy *= -1;
                if (mouse.x !== null) {
                    let dx = mouse.x - this.x;
                    let dy = mouse.y - this.y;
                    let distance = Math.sqrt(dx * dx + dy * dy);
                    if (distance > 0 && distance < mouse.radius) {
                        const forceDirectionX = dx / distance;
                        const forceDirectionY = dy / distance;
                        const force = (mouse.radius - distance) / mouse.radius;
                        this.x -= forceDirectionX * force * 2;
                        this.y -= forceDirectionY * force * 2;
                    }
                }
            }
            draw() {
                ctx.beginPath(); ctx.arc(this.x, this.y, 2, 0, Math.PI * 2);
                ctx.fillStyle = state.theme === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)';
                ctx.fill();
            }
        }

        for (let i = 0; i < 100; i++) nodes.push(new Node());

        (function animate() {
            ctx.clearRect(0, 0, w, h);
            const opacityFactor = 0.4;
            nodes.forEach((n, i) => {
                n.update(); n.draw();
                for (let j = i + 1; j < nodes.length; j++) {
                    const d = Math.hypot(n.x - nodes[j].x, n.y - nodes[j].y);
                    if (d < 150) {
                        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(nodes[j].x, nodes[j].y);
                        ctx.strokeStyle = state.theme === 'dark' ? `rgba(255,255,255,${opacityFactor * (1 - d / 150)})` : `rgba(0,0,0,${opacityFactor * (1 - d / 150)})`;
                        ctx.stroke();
                    }
                }
            });
            requestAnimationFrame(animate);
        })();
    }

    function typeWriter(text, element) {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            element.textContent = text;
            return;
        }
        let i = 0;
        const interval = setInterval(() => {
            element.textContent = text.slice(0, ++i);
            if (i === text.length) clearInterval(interval);
        }, 100);
    }

    function setupSteganography() {
        const btn = document.getElementById('decryptBtn');
        const txt = document.getElementById('secretText');
        const btnText = document.getElementById('btnText');
        const frame = document.querySelector('.stego-frame');
        const email = "yjlin.phd@gmail.com";
        const imgEnc = document.querySelector('.encrypted-layer .profile-img');
        const imgDec = document.getElementById('decryptedImg');

        let isProcessing = false;
        let isDone = false;
        let isImagesLoaded = false;

        btn.style.opacity = '0.5';
        btn.style.cursor = 'not-allowed';
        btnText.innerText = "LOADING ASSETS...";

        function checkImages() {
            if (imgEnc.complete && imgDec.complete) {
                isImagesLoaded = true;
                btn.style.opacity = '1';
                btn.style.cursor = 'pointer';
                btnText.innerText = "DECRYPT";
                document.querySelector('.console-header').style.borderColor = 'var(--accent)';
            }
        }

        if (imgEnc.complete && imgDec.complete) {
            checkImages();
        } else {
            imgEnc.onload = checkImages;
            imgDec.onload = checkImages;
        }

        btn.addEventListener('click', () => {
            if (isProcessing || isDone || !isImagesLoaded) return;
            isProcessing = true;

            btnText.innerText = "INITIALIZING...";

            startAnimation();
        });

        function startAnimation() {
            frame.classList.add('revealing');

            btnText.innerText = "PROCESSING...";

            let iter = 0;
            const duration = 3500;
            const intervalTime = 40;
            const increment = email.length / (duration / intervalTime);

            const timer = setInterval(() => {
                txt.innerText = email.split("").map((l, i) => {
                    if (i < iter) return email[i];
                    return "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*"[Math.floor(Math.random() * 36)];
                }).join("");

                if (iter >= email.length) {
                    clearInterval(timer);
                    txt.innerText = email;
                    finish();
                }
                iter += increment;
            }, intervalTime);
        }

        function finish() {
            setTimeout(() => {
                document.querySelector('.stego-console').classList.add('decrypted');
                btn.classList.add('success');
                btn.innerHTML = '<i class="fas fa-check-circle"></i> RECOVERED';
                isDone = true;
                isProcessing = false;
            }, 500);
        }
    }

    function setupTabs() {
        const navigation = document.querySelector('.tab-navigation');
        const btns = navigation.querySelectorAll('.tab-btn');
        const panes = document.querySelectorAll('.tab-pane');
        const indicator = document.createElement('span');
        indicator.className = 'tab-indicator';
        indicator.setAttribute('aria-hidden', 'true');
        navigation.prepend(indicator);
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
        let active = navigation.querySelector('.tab-btn.active');
        let animation;

        function placeIndicator(btn) {
            indicator.style.width = `${btn.offsetWidth}px`;
            indicator.style.height = `${btn.offsetHeight}px`;
            indicator.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop}px)`;
        }

        placeIndicator(active);
        navigation.classList.add('has-tab-indicator');
        new ResizeObserver(() => placeIndicator(active)).observe(navigation);
        btns.forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn === active) return;
                const sameRow = active.offsetTop === btn.offsetTop;
                const previousTransform = getComputedStyle(indicator).transform;
                animation?.cancel();
                btns.forEach(b => b.classList.remove('active'));
                panes.forEach(p => p.classList.remove('active', 'language-changed'));
                btn.classList.add('active');
                document.getElementById(btn.dataset.tab).classList.add('active');
                active = btn;
                placeIndicator(btn);
                indicator.classList.remove('is-travelling');
                if (!reducedMotion.matches) {
                    void indicator.offsetWidth;
                    indicator.classList.add('is-travelling');
                    const frames = sameRow
                        ? [{ transform: previousTransform }, { transform: indicator.style.transform }]
                        : [{ opacity: 0 }, { opacity: 1 }];
                    animation = indicator.animate(frames, { duration: sameRow ? 240 : 160, easing: 'ease-out' });
                }
            });
        });
    }

    function updateStaticText() {
        document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-Hans';
        const map = {
            navAbout: { en: "Biography", zh: "个人简介" },
            navJournals: { en: "Journal Papers", zh: "期刊论文" },
            navConferences: { en: "Conference Papers", zh: "会议论文" },
            navPatents: { en: "Patents", zh: "申请专利" },
            navProjects: { en: "Projects", zh: "科研项目" },
            navService: { en: "Service", zh: "学术服务" },
            serviceJournal: { en: "Journal Reviewer", zh: "期刊审稿" },
            serviceConf: { en: "Conference Reviewer", zh: "会议审稿" }
        };
        document.querySelectorAll('[data-i18n]').forEach(e => e.innerText = map[e.dataset.i18n][state.lang === 'en' ? 'en' : 'zh']);
    }

    document.getElementById('langBtn').addEventListener('click', () => {
        let scan = document.getElementById('scanOverlay');
        if (!scan) {
            scan = document.createElement('div');
            scan.id = 'scanOverlay';
            scan.className = 'scan-overlay';
            scan.setAttribute('aria-hidden', 'true');
            document.body.appendChild(scan);
        }
        scan.classList.remove('effect-scan');
        void scan.offsetWidth;
        scan.classList.add('effect-scan');

        document.querySelector('.tab-pane.active').classList.add('language-changed');
        state.lang = state.lang === 'en' ? 'zh' : 'en';
        localStorage.setItem('language', state.lang);
        renderAll();
    });

    document.getElementById('themeBtn').addEventListener('click', () => {
        document.body.classList.add('effect-quantum');
        setTimeout(() => document.body.classList.remove('effect-quantum'), 400);
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', state.theme);
        applyTheme();
    });

    function applyTheme() {
        document.body.dataset.theme = state.theme;
        document.querySelector('#themeBtn i').className = state.theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
    }
});
