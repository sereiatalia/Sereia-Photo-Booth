
        // ========================================= 
        // --- BOOT SEQUENCE LOGIC ADDED ---         
        // ========================================= 
        document.addEventListener("DOMContentLoaded", () => {
            const bootScreen = document.getElementById('boot-screen');
            const bootLines = document.querySelectorAll('.boot-line');
            let delay = 500; // Initial delay
            
            bootLines.forEach((line) => {
                setTimeout(() => {
                    line.style.display = 'block';
                    const bar = document.getElementById('boot-progress-bar');
                    if (bar) bar.style.width = Math.min(100, (Array.from(bootLines).indexOf(line) + 1) * 20) + '%';
                }, delay);
                delay += 800; // Time between each line appearing
            });
            
            // Fade out the boot screen after all lines are shown
            setTimeout(() => {
                bootScreen.style.opacity = '0';
                setTimeout(() => { bootScreen.style.display = 'none'; }, 500); 
            }, delay + 1000); 
        });

        // --- AUDIO ---
        const snapSound = new Audio('https://cdn.pixabay.com/download/audio/2022/03/15/audio_2910d6e665.mp3'); 
        const popSound = new Audio('https://cdn.pixabay.com/download/audio/2021/08/04/audio_32c0356bf3.mp3'); 
        function playPop() { popSound.currentTime = 0; popSound.play().catch(()=>{}); }
        document.addEventListener('click', (e) => {
            if (e.target.closest('button') || e.target.closest('.list-btn') || e.target.closest('.gallery-item')) {
                if (e.target.id !== 'btn-snap') playPop();
            }
        });

        // --- STATE ---
        const Q = 3; 
        let gallery = [], gallerySelected = [], selectedPhotos = [], currentFilter = 'none', currentLayoutId = '3cut', customHistory = [], redoHistory = [];
        let timerSetting = 0;
        let beautyIntensity = Number(localStorage.getItem('cottonCandyBeauty') || 0);
        let overlayStyle = localStorage.getItem('cottonCandyOverlay') || 'none';
        let overlayOpacity = Number(localStorage.getItem('cottonCandyOverlayOpacity') || 55);

        const layouts = {
            'solo': { shots: 1, w: 440, h: 340, coords: [{x:20, y:20}] },
            '2cut': { shots: 2, w: 440, h: 660, coords: [{x:20, y:20}, {x:20, y:340}] },
            '3cut': { shots: 3, w: 440, h: 980, coords: [{x:20, y:20}, {x:20, y:340}, {x:20, y:660}] },
            '4cut': { shots: 4, w: 440, h: 1300, coords: [{x:20, y:20}, {x:20, y:340}, {x:20, y:660}, {x:20, y:980}] },
            'grid': { shots: 4, w: 860, h: 660, coords: [{x:20, y:20}, {x:440, y:20}, {x:20, y:340}, {x:440, y:340}] }
        };

        const filters = [
            { name: "Normal", css: "none" }, { name: "Kawaii", css: "brightness(1.2) saturate(1.4)" },
            { name: "Bubblegum", css: "sepia(1) hue-rotate(290deg) saturate(2)" }, { name: "Doll Face", css: "contrast(1.5) brightness(1.1) saturate(1.4)" },
            { name: "Fluorescent", css: "sepia(0.3) contrast(0.9) saturate(1.1) brightness(0.95)" }, { name: "Night Flash", css: "contrast(2) brightness(1.1) saturate(0.7)" },
            { name: "Euphoria", css: "blur(1px) contrast(0.8) saturate(1.6)" }, { name: "8-Bit Gray", css: "grayscale(1) contrast(1.2)" },
            { name: "Cyber Pink", css: "hue-rotate(320deg) saturate(2.5)" }, { name: "Angel Aura", css: "brightness(1.2) saturate(1.5) blur(0.5px)" },
            { name: "Disposable", css: "sepia(0.5) contrast(1.5) saturate(0.8)" }, { name: "Twilight", css: "hue-rotate(200deg) saturate(0.8) contrast(1.3)" },
            { name: "Peach Milk", css: "sepia(0.4) hue-rotate(350deg) saturate(1.8)" }, { name: "Overexposed", css: "brightness(1.4) contrast(0.8) saturate(1.2)" },
            { name: "Cool Pink", css: "brightness(1.2) saturate(0.8) sepia(0.2) hue-rotate(310deg)" }, { name: "Airy Glow", css: "brightness(1.1) contrast(1.05) saturate(0.85) blur(0.5px)" },
            { name: "Moody Fade", css: "brightness(0.9) contrast(1.15) saturate(0.7) sepia(0.1)" }, { name: "Detroit Mono", css: "grayscale(0.9) contrast(1.25) brightness(0.9)" },
            { name: "Chicago Dark", css: "grayscale(0.6) sepia(0.4) contrast(1.2) brightness(0.85)" }, { name: "Fuzzy Dream", css: "brightness(1.25) contrast(1.2) saturate(1.1) hue-rotate(330deg) blur(0.6px)" },
            { name: "Candy Bloom", css: "brightness(1.18) saturate(1.7) contrast(0.95) blur(0.35px)" }, { name: "Pink Flash", css: "brightness(1.35) saturate(1.8) contrast(1.25) hue-rotate(345deg)" },
            { name: "Soft Focus", css: "brightness(1.08) contrast(0.9) saturate(1.25) blur(1px)" }
        ];

        // --- INIT UI ---
        const LOCAL_KEY = 'cottonCandyPhotoboothState';
        let cursorMode = localStorage.getItem('cottonCandyCursor') || 'sparkle';
        function saveLocalState() {
            try { localStorage.setItem(LOCAL_KEY, JSON.stringify({ screen: document.querySelector('.screen.active')?.id || 'screen-camera', gallery, gallerySelected, selectedPhotos, currentFilter, currentLayoutId, timerSetting, cursorMode })); } catch (e) { console.warn('Local save unavailable', e); }
        }
        function loadLocalState() {
            try { const saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); if (!saved) return;
                gallery = saved.gallery || []; gallerySelected = saved.gallerySelected || []; selectedPhotos = saved.selectedPhotos || [];
                currentFilter = saved.currentFilter || 'none'; currentLayoutId = saved.currentLayoutId || '3cut'; timerSetting = saved.timerSetting || 0; cursorMode = saved.cursorMode || cursorMode;
                if (document.getElementById('cursorMode')) document.getElementById('cursorMode').value = cursorMode;
                setTimeout(async () => { if (saved.screen && document.getElementById(saved.screen)) {
                    if (saved.screen === 'screen-gallery') buildGalleryView();
                    if (saved.screen === 'screen-create') renderSelection();
                    if (saved.screen === 'screen-customize' && selectedPhotos.length) { await compileBaseCanvas(); redrawWorkspace(); }
                    showScreen(saved.screen);
                } }, 100);
            } catch (e) { console.warn('Local restore unavailable', e); }
        }
        function showScreen(screenId) {
            document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
            document.getElementById(screenId).classList.add('active');
            saveLocalState();
        }

        function setupMagicalUI() {
            const symbols = { sparkle: ['✦','✧','⋆'], heart: ['♡','♥','❤'], bow: ['୨୧','🎀','⌁'], star: ['★','☆','✦'] };
            const decor = document.getElementById('floating-decorations');
            ['♡','✦','☆','☁','♥','✧','★','♡'].forEach((s, i) => { const el = document.createElement('span'); el.className = 'float-deco'; el.textContent = s; el.style.left = (8 + i * 12) + '%'; el.style.animationDelay = (-i * 1.6) + 's'; el.style.animationDuration = (10 + i % 4) + 's'; decor.appendChild(el); });
            let lastTrail = 0;
            document.addEventListener('pointermove', e => { if (Date.now() - lastTrail < 55) return; lastTrail = Date.now(); const el = document.createElement('span'); el.className = 'trail-deco'; const set = symbols[cursorMode] || symbols.sparkle; el.textContent = set[Math.floor(Math.random() * set.length)]; el.style.left = e.clientX + 'px'; el.style.top = e.clientY + 'px'; document.getElementById('cursor-trail').appendChild(el); setTimeout(() => el.remove(), 700); });
            const cursor = document.getElementById('cursorMode'); cursor.value = cursorMode; cursor.onchange = () => { cursorMode = cursor.value; localStorage.setItem('cottonCandyCursor', cursorMode); saveLocalState(); };
        }
        setupMagicalUI();
        loadLocalState();
        document.addEventListener('click', () => setTimeout(saveLocalState, 0));

        filters.forEach((f, i) => {
            const btn = document.createElement('button');
            btn.className = `list-btn filter-btn interactive ${i === 0 ? 'active' : ''}`;
            btn.innerText = `[${(i+1).toString().padStart(2, '0')}] ${f.name}`;
            btn.onclick = () => {
                currentFilter = f.css; applyCameraLook();
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            };
            document.getElementById('filterList').appendChild(btn);
        });

        document.querySelectorAll('.timer-btn').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.timer-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                timerSetting = parseInt(btn.getAttribute('data-val'));
            };
        });

        // Added playsinline to the HTML tag, but also setting it via JS for strict mobile browser policies (like iOS Safari)
        const videoElement = document.getElementById('videoElement');
        videoElement.setAttribute('playsinline', '');
        
        navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } })
            .then(s => videoElement.srcObject = s)
            .catch(e => {
                console.error("Camera access error:", e);
                alert("Please allow camera access to use the photobooth! 🌸");
            });

        // --- SNAP LOGIC WITH TIMER ---
        document.getElementById('btn-snap').onclick = () => {
            if (timerSetting === 0) { takeSnapshot(); } 
            else {
                let count = timerSetting;
                const btnSnap = document.getElementById('btn-snap');
                const cdOverlay = document.getElementById('countdownOverlay');
                btnSnap.disabled = true; btnSnap.style.opacity = '0.5';
                cdOverlay.style.display = 'block'; cdOverlay.innerText = count;
                playPop();

                const timer = setInterval(() => {
                    count--;
                    if (count > 0) { cdOverlay.innerText = count; playPop(); } 
                    else {
                        clearInterval(timer); cdOverlay.style.display = 'none';
                        takeSnapshot(); btnSnap.disabled = false; btnSnap.style.opacity = '1';
                    }
                }, 1000);
            }
        };

        function takeSnapshot() {
            const video = document.getElementById('videoElement');
            const hCanvas = document.getElementById('hiddenCanvas');
            const flash = document.getElementById('flashOverlay');
            const galleryBtn = document.getElementById('nav-to-gallery');
            
            const targetW = 400 * Q; const targetH = 300 * Q;
            hCanvas.width = targetW; hCanvas.height = targetH;
            const ctx = hCanvas.getContext('2d');
            
            snapSound.currentTime = 0; snapSound.play().catch(e => console.log(e));
            flash.classList.add('flash-active'); setTimeout(() => flash.classList.remove('flash-active'), 100);

            let sw = video.videoWidth || targetW; 
            let sh = video.videoHeight || targetH; 
            let sx = 0, sy = 0;
            
            if (video.videoWidth > 0 && video.videoHeight > 0) {
                const vRatio = video.videoWidth / video.videoHeight;
                const tRatio = targetW / targetH;
                if (vRatio > tRatio) { sh = video.videoHeight; sw = sh * tRatio; sx = (video.videoWidth - sw)/2; sy = 0; }
                else { sw = video.videoWidth; sh = sw / tRatio; sx = 0; sy = (video.videoHeight - sh)/2; }
            }

            const beauty = Number(document.getElementById('beautyIntensity')?.value || 0);
            ctx.save(); ctx.filter = currentFilter + (beauty ? ` brightness(${1 + beauty * .035}) saturate(${1 + beauty * .08}) contrast(${1 - beauty * .015}) blur(${beauty * .12}px)` : ''); ctx.translate(targetW, 0); ctx.scale(-1, 1); 
            ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH); ctx.restore();
            const overlaySymbols = { sparkles: '✦  ✧  ✦\n  ✧  ✦  ✧', hearts: '♡  ♥  ♡\n  ♥  ♡  ♥', bubbles: '○   o   ○\n  O   ○   o', bows: '୨୧                 ୨୧' };
            if (overlaySymbols[overlayStyle]) { ctx.save(); ctx.globalAlpha = Number(overlayOpacity) / 100; ctx.fillStyle = '#ffb6c1'; ctx.font = `${34 * Q}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(overlaySymbols[overlayStyle], targetW / 2, targetH / 2); ctx.restore(); }
            
            const dataUrl = hCanvas.toDataURL('image/png');
            gallery.push(dataUrl);

            // Fly-to-Gallery Animation
            const clone = document.createElement('img'); clone.src = dataUrl; clone.className = 'anim-snap-clone';
            const rect = video.getBoundingClientRect(); Object.assign(clone.style, { left: rect.left+'px', top: rect.top+'px', width: rect.width+'px', height: rect.height+'px' });
            document.body.appendChild(clone);
            const dest = galleryBtn.getBoundingClientRect();
            try {
                clone.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `translate(${dest.left - rect.left}px, ${dest.top - rect.top}px) scale(0.1)`, opacity: 0 }], { duration: 600, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }).onfinish = () => clone.remove();
            } catch(e) { clone.remove(); }
        }

        // --- NAVIGATION & GALLERY MULTI-SELECT ---
        document.getElementById('nav-to-gallery').onclick = () => { gallerySelected = []; buildGalleryView(); showScreen('screen-gallery'); };
        document.getElementById('gal-back-camera').onclick = () => showScreen('screen-camera');
        
        let activeModalIndex = -1;
        function buildGalleryView() {
            const grid = document.getElementById('galleryGridFull'); grid.innerHTML = '';
            if(gallery.length === 0) { grid.innerHTML = '<p>No photos yet!</p>'; return; }
            
            gallery.forEach((src, index) => {
                const div = document.createElement('div');
                div.className = 'gallery-item interactive';
                if (gallerySelected.includes(index)) div.classList.add('selected');
                div.innerHTML = `<img src="${src}">`;
                
                const viewBtn = document.createElement('div'); viewBtn.innerHTML = '🔍'; viewBtn.className = 'view-icon interactive';
                viewBtn.onclick = (e) => { e.stopPropagation(); document.getElementById('modalImage').src = src; document.getElementById('photoModal').style.display = 'flex'; window.currentDeleteIndex = index; };
                div.appendChild(viewBtn);

                if (gallerySelected.includes(index)) {
                    const badge = document.createElement('div'); badge.className = 'selection-badge'; badge.innerText = '✓'; div.appendChild(badge);
                }

                div.onclick = () => {
                    const pos = gallerySelected.indexOf(index);
                    if (pos > -1) gallerySelected.splice(pos, 1); else gallerySelected.push(index);
                    buildGalleryView();
                };
                grid.appendChild(div);
            });
        }

        // --- BATCH ACTIONS ---
        document.getElementById('btn-check-all').onclick = () => { gallerySelected = gallery.map((_, i) => i); buildGalleryView(); };
        document.getElementById('btn-uncheck-all').onclick = () => { gallerySelected = []; buildGalleryView(); };
        document.getElementById('btn-delete-selected').onclick = () => {
            if (gallerySelected.length === 0) return;
            gallery = gallery.filter((_, i) => !gallerySelected.includes(i));
            gallerySelected = []; buildGalleryView();
        };

        // Save All as Polaroids
        document.getElementById('btn-save-selected').onclick = async () => {
            if (gallerySelected.length === 0) return;
            
            const imgW = 400 * Q; const imgH = 300 * Q;
            const padTop = 20 * Q; const padSide = 20 * Q; const padBottom = 80 * Q;
            
            for (let i = 0; i < gallerySelected.length; i++) {
                const pCanvas = document.createElement('canvas');
                pCanvas.width = imgW + (padSide * 2);
                pCanvas.height = imgH + padTop + padBottom;
                const pCtx = pCanvas.getContext('2d');
                
                pCtx.fillStyle = 'white'; pCtx.fillRect(0, 0, pCanvas.width, pCanvas.height);
                pCtx.strokeStyle = '#1a1a1a'; pCtx.lineWidth = 4 * Q; pCtx.strokeRect(0, 0, pCanvas.width, pCanvas.height);
                
                const img = new Image(); img.src = gallery[gallerySelected[i]];
                await new Promise(r => { img.onload = r; img.onerror = r; });
                
                pCtx.drawImage(img, padSide, padTop, imgW, imgH);
                pCtx.lineWidth = 2 * Q; pCtx.strokeRect(padSide, padTop, imgW, imgH);
                
                const link = document.createElement('a'); link.href = pCanvas.toDataURL('image/png');
                link.download = `polaroid_export_${i + 1}.png`; link.click();
                
                await new Promise(r => setTimeout(r, 400)); 
            }
        };

        document.getElementById('modal-close').onclick = () => document.getElementById('photoModal').style.display = 'none';
        document.getElementById('modal-delete').onclick = () => {
            gallery.splice(window.currentDeleteIndex, 1);
            document.getElementById('photoModal').style.display = 'none';
            document.getElementById('nav-to-gallery').click();
        };

        // --- CREATE STRIP ---
        document.getElementById('nav-to-create').onclick = () => {
            selectedPhotos = []; const lList = document.getElementById('layoutList'); lList.innerHTML = '';
            Object.keys(layouts).forEach(key => {
                const btn = document.createElement('button'); btn.className = `list-btn interactive ${key === currentLayoutId ? 'active' : ''}`; btn.innerText = layouts[key].shots + ' Shots - ' + key.toUpperCase();
                btn.onclick = () => { currentLayoutId = key; selectedPhotos = []; document.querySelectorAll('#layoutList .list-btn').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); renderSelection(); };
                lList.appendChild(btn);
            });
            renderSelection(); showScreen('screen-create');
        };
        document.getElementById('gal-to-create').onclick = document.getElementById('nav-to-create').onclick;

        function renderSelection() {
            const grid = document.getElementById('galleryGridSelect'); grid.innerHTML = ''; const needed = layouts[currentLayoutId].shots;
            document.getElementById('selectNeeded').innerText = needed; document.getElementById('selectCount').innerText = selectedPhotos.length;
            document.getElementById('btn-proceed-custom').disabled = selectedPhotos.length !== needed;
            gallery.forEach((src, i) => {
                const div = document.createElement('div'); div.className = 'gallery-item interactive'; const idx = selectedPhotos.indexOf(i); if (idx > -1) div.classList.add('selected');
                div.innerHTML = `<img src="${src}">${idx > -1 ? `<div class="selection-badge">${idx+1}</div>` : ''}`;
                div.onclick = () => { const pos = selectedPhotos.indexOf(i); if (pos > -1) selectedPhotos.splice(pos, 1); else if (selectedPhotos.length < needed) selectedPhotos.push(i); renderSelection(); };
                grid.appendChild(div);
            });
        }
        document.getElementById('create-back-camera').onclick = () => showScreen('screen-camera');
        document.getElementById('btn-proceed-custom').onclick = () => showScreen('screen-prompt');

        // --- CUSTOMIZE ---
        const mainCanvas = document.getElementById('mainCanvas'), mCtx = mainCanvas.getContext('2d');
        let baseImagesLoaded = [];
        document.getElementById('btn-no-custom').onclick = async () => { await compileBaseCanvas(); redrawWorkspace(); document.getElementById('finalImagePreview').src = mainCanvas.toDataURL(); showScreen('screen-download'); };
        document.getElementById('btn-yes-custom').onclick = async () => { customHistory = []; redoHistory = []; await compileBaseCanvas(); redrawWorkspace(); showScreen('screen-customize'); };

        async function compileBaseCanvas() {
            const layout = layouts[currentLayoutId]; mainCanvas.width = layout.w * Q; mainCanvas.height = layout.h * Q;
            baseImagesLoaded = [];
            for (let i of selectedPhotos) {
                const img = new Image(); img.src = gallery[i];
                await new Promise(r => { img.onload = r; img.onerror = r; }); baseImagesLoaded.push(img);
            }
        }

        function redrawWorkspace() {
            const layout = layouts[currentLayoutId], w = mainCanvas.width, h = mainCanvas.height, bg = document.getElementById('frameSelect').value;
            mCtx.clearRect(0,0,w,h);
            const frameColors = { white: '#ffffff', pink: '#ffe6ea', black: '#1a1a1a', lavender: '#e8d9ff', mint: '#d9f7e8', blue: '#d9efff', peach: '#ffe2d1' };
            mCtx.fillStyle = frameColors[bg] || '#ffffff';
            mCtx.fillRect(0,0,w,h);
            if (bg === 'checkered') {
                mCtx.fillStyle = '#ffb6c1';
                const s = 44*Q; for(let i=0; i<w; i+=s) for(let j=0; j<h; j+=s) if((Math.floor(i/s) + Math.floor(j/s))%2===0) mCtx.fillRect(i,j,s,s);
            }
            if (bg === 'candy') {
                mCtx.fillStyle = '#ffb6c1';
                for (let i = -h; i < w + h; i += 56 * Q) mCtx.fillRect(i, 0, 24 * Q, h);
            }
            baseImagesLoaded.forEach((img, i) => { const p = layout.coords[i]; mCtx.drawImage(img, p.x*Q, p.y*Q, 400*Q, 300*Q); mCtx.strokeStyle = bg === 'black' ? '#ffffff' : '#1a1a1a'; mCtx.lineWidth = 2*Q; mCtx.strokeRect(p.x*Q, p.y*Q, 400*Q, 300*Q); });
            customHistory.forEach(h => {
                if (h.type === 'draw') {
                    mCtx.beginPath(); mCtx.strokeStyle = h.color; mCtx.lineWidth = h.size * Q; mCtx.lineCap='round';
                    h.pts.forEach((pt, j) => j ? mCtx.lineTo(pt.x*Q, pt.y*Q) : mCtx.moveTo(pt.x*Q, pt.y*Q));
                    mCtx.stroke();
                } else if (h.type === 'sticker') {
                    mCtx.font = (h.size*Q)+'px sans-serif'; mCtx.fillStyle = h.color || '#ff69b4'; mCtx.textAlign='center'; mCtx.textBaseline='middle';
                    mCtx.fillText(h.val, h.x*Q, h.y*Q);
                } else if (h.type === 'text') {
                    mCtx.font = (h.fSize*Q)+'px ' + h.font; mCtx.fillStyle = h.color; mCtx.textAlign='center'; mCtx.textBaseline='middle';
                    mCtx.fillText(h.text, h.x*Q, h.y*Q);
                }
            });
        }

        // --- TOOLS ---
        let isDrawing = false, curPath = null, toolMode = 'draw';
        function selectTool(mode) {
            toolMode = mode;
            document.querySelectorAll('.tool-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === mode));
        }
        document.querySelectorAll('.tool-mode-btn').forEach(b => b.onclick = () => selectTool(b.dataset.tool));
        
        // Touch support added for mobile drawing alongside mouse events
        function startDraw(e) {
            e.preventDefault();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            
            const r = mainCanvas.getBoundingClientRect(), x = (clientX - r.left) * (mainCanvas.width / r.width) / Q, y = (clientY - r.top) * (mainCanvas.height / r.height) / Q;
            if (toolMode === 'draw') {
                isDrawing = true; curPath = { type: 'draw', color: document.getElementById('brushColor').value, size: document.getElementById('brushSize').value, pts: [{x,y}] };
                customHistory.push(curPath); redoHistory = [];
            } else if (toolMode === 'sticker') {
                const val = document.querySelector('.sticker-btn.active').dataset.val, size = document.getElementById('stickerSize').value;
                customHistory.push({ type: 'sticker', val, x, y, size, color: document.getElementById('stickerColor').value }); redoHistory = [];
            } else if (toolMode === 'text') {
                const txt = document.getElementById('textInput').value; if(!txt) return;
                const fSize = document.getElementById('fontSize').value;
                customHistory.push({ type: 'text', text: txt, x, y, color: document.getElementById('textColor').value, font: document.getElementById('fontSelect').value, fSize }); redoHistory = [];
            }
            redrawWorkspace();
        }
        
        function moveDraw(e) {
            if (!isDrawing) return;
            e.preventDefault();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            
            const r = mainCanvas.getBoundingClientRect();
            curPath.pts.push({ x: (clientX - r.left) * (mainCanvas.width / r.width) / Q, y: (clientY - r.top) * (mainCanvas.height / r.height) / Q });
            redrawWorkspace();
        }
        
        function endDraw() { isDrawing = false; }

        mainCanvas.addEventListener('mousedown', startDraw);
        mainCanvas.addEventListener('mousemove', moveDraw);
        window.addEventListener('mouseup', endDraw);
        
        // Touch events for mobile
        mainCanvas.addEventListener('touchstart', startDraw, {passive: false});
        mainCanvas.addEventListener('touchmove', moveDraw, {passive: false});
        window.addEventListener('touchend', endDraw);
        
        document.getElementById('btn-undo').onclick = () => { if (!customHistory.length) return; redoHistory.push(customHistory.pop()); redrawWorkspace(); };
        document.getElementById('btn-redo').onclick = () => { if (!redoHistory.length) return; customHistory.push(redoHistory.pop()); redrawWorkspace(); };
        document.addEventListener('keydown', e => {
            if (!document.getElementById('screen-customize').classList.contains('active')) return;
            if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y')) { e.preventDefault(); if (e.key.toLowerCase() === 'y' || e.shiftKey) document.getElementById('btn-redo').click(); else document.getElementById('btn-undo').click(); }
        });

        function applyCameraLook() {
            const beauty = Number(document.getElementById('beautyIntensity')?.value || beautyIntensity);
            const extra = beauty ? ` brightness(${1 + beauty * .035}) saturate(${1 + beauty * .08}) contrast(${1 - beauty * .015}) blur(${beauty * .12}px)` : '';
            document.getElementById('videoElement').style.filter = currentFilter + extra;
        }
        function updateOverlay() {
            const symbols = { sparkles: '✦  ✧  ✦\n  ✧  ✦  ✧', hearts: '♡  ♥  ♡\n  ♥  ♡  ♥', bubbles: '○   o   ○\n  O   ○   o', bows: '୨୧                 ୨୧' };
            const live = document.getElementById('liveOverlay'); live.textContent = symbols[overlayStyle] || ''; live.style.opacity = Number(overlayOpacity) / 100;
        }
        const beautyControl = document.getElementById('beautyIntensity'); beautyControl.value = beautyIntensity; beautyControl.oninput = () => { beautyIntensity = Number(beautyControl.value); localStorage.setItem('cottonCandyBeauty', beautyIntensity); applyCameraLook(); };
        const overlayControl = document.getElementById('overlaySelect'); overlayControl.value = overlayStyle; overlayControl.onchange = () => { overlayStyle = overlayControl.value; localStorage.setItem('cottonCandyOverlay', overlayStyle); updateOverlay(); };
        const opacityControl = document.getElementById('overlayOpacity'); opacityControl.value = overlayOpacity; opacityControl.oninput = () => { overlayOpacity = Number(opacityControl.value); localStorage.setItem('cottonCandyOverlayOpacity', overlayOpacity); updateOverlay(); };
        updateOverlay();
        document.getElementById('frameSelect').onchange = redrawWorkspace;
        document.getElementById('fontSelect').onchange = () => { document.getElementById('textInput').style.fontFamily = document.getElementById('fontSelect').value; };
        document.getElementById('fontSize').oninput = () => { document.getElementById('textInput').style.fontSize = document.getElementById('fontSize').value + 'px'; };
        
        document.querySelectorAll('.sticker-btn').forEach(b => b.onclick = () => {
            document.querySelectorAll('.sticker-btn').forEach(s=>s.classList.remove('active'));
            b.classList.add('active'); selectTool('sticker');
        });

        document.getElementById('btn-finish-custom').onclick = () => { document.getElementById('finalImagePreview').src = mainCanvas.toDataURL('image/png'); showScreen('screen-download'); };
        document.getElementById('btn-start-over').onclick = () => showScreen('screen-camera');
        document.getElementById('btn-download').onclick = () => { const a = document.createElement('a'); a.href = document.getElementById('finalImagePreview').src; a.download = 'y2k_cotdy.png'; a.click(); };
    
