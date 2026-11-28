/* PulsearSpec Data Workshop: free in-browser viewer for transient absorption (TA) data.
   Used by tool.html (English) and tool-cn.html (Chinese). Needs Plotly (pinned in the HTML).
   Data never leaves the browser: files are read with FileReader, nothing is uploaded. */
(function () {
    'use strict';

    const ZH = (document.documentElement.lang || '').toLowerCase().startsWith('zh');
    const T = ZH ? {
        map: 'TA 二维图', spec: '光谱（固定延时）', kin: '动力学（固定波长）',
        wl: '波长 / nm', delay: '延时 / ps', signal: 'ΔA',
        copied: '已复制，可直接粘贴到 Excel / Origin', copyFail: '复制失败，请改用"下载 CSV"',
        badFile: '无法读取这个文件：', noBg: '在设定的时间之前没有数据，未扣除背景',
        needTwo: '至少需要 2 个波长和 2 个延时', noPos: '没有正的延时，已切换为线性坐标',
        loaded: '已加载', points: '个波长 ×', delays: '个延时', example: '示例数据',
        cite: 'PulsearSpec 数据工坊（免费在线 TA 数据查看器），https://pulsearspec.com/tool-cn.html'
    } : {
        map: 'TA map', spec: 'Spectrum at fixed delay', kin: 'Kinetics at fixed wavelength',
        wl: 'Wavelength / nm', delay: 'Delay / ps', signal: 'ΔA',
        copied: 'Copied. Paste straight into Excel or Origin.', copyFail: 'Copy failed. Use "Download CSV" instead.',
        badFile: 'Could not read this file: ', noBg: 'No data before the chosen time, background not subtracted',
        needTwo: 'Need at least 2 wavelengths and 2 delays', noPos: 'No positive delays, switched to linear axis',
        loaded: 'Loaded', points: 'wavelengths ×', delays: 'delays', example: 'example data',
        cite: 'PulsearSpec Data Workshop (free online TA data viewer), https://pulsearspec.com/tool.html'
    };

    const $ = id => document.getElementById(id);
    const state = {
        raw: null,          // {wl:[], delay:[], z:[delayIdx][wlIdx]} as loaded
        data: null,         // same shape after time-zero shift and background subtraction
        fileName: 'Example_MAPbI3.csv',
        mapLog: true, kinLog: true,
        iw: 0, id: 0,       // selected wavelength / delay index
        savedSpec: [], savedKin: []   // saved delay / wavelength indices
    };
    const PLOT_CONFIG = {
        responsive: true, displaylogo: false, showSendToCloud: false,
        toImageButtonOptions: { format: 'png', scale: 2 },
        displayModeBar: window.matchMedia('(max-width: 700px)').matches ? false : 'hover'
    };
    const FONT = { family: '-apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", Arial, sans-serif', size: 12, color: '#1d1d1f' };

    // ---------- small helpers ----------
    function toast(msg, isError) {
        const el = $('toast');
        el.textContent = msg;
        el.className = 'toast show' + (isError ? ' error' : '');
        clearTimeout(toast.timer);
        toast.timer = setTimeout(() => { el.className = 'toast'; }, 3200);
    }
    function nearest(arr, v) {
        let best = 0, bestD = Infinity;
        for (let i = 0; i < arr.length; i++) {
            const d = Math.abs(arr[i] - v);
            if (d < bestD) { bestD = d; best = i; }
        }
        return best;
    }
    function fmt(v, digits) {
        if (v === null || v === undefined || !isFinite(v)) return '';
        return Number(v.toPrecision(digits || 6)).toString();
    }
    function num(id, fallback) {
        const v = parseFloat($(id).value);
        return isFinite(v) ? v : fallback;
    }

    // ---------- parsing ----------
    // Matrix layout: first row = delays (first cell ignored), first column = wavelengths.
    // Accepts comma, tab, semicolon or space separated text. Anything after "file info" is ignored.
    function parseMatrix(text) {
        const cut = text.search(/file info/i);
        if (cut >= 0) text = text.slice(0, cut);
        const lines = text.split(/\r?\n/).filter(l => l.trim() !== '');
        if (lines.length < 3) throw new Error(T.needTwo);
        const first = lines[0];
        const delim = first.includes('\t') ? '\t' : first.includes(',') ? ',' : first.includes(';') ? ';' : /\s+/;
        const split = l => l.trim().split(delim).map(s => s.trim());

        const head = split(first).slice(1).map(parseFloat);
        const keep = [];                       // columns with a valid delay
        head.forEach((d, k) => { if (isFinite(d)) keep.push(k); });
        const delay = keep.map(k => head[k]);
        const wl = [], rows = [];
        for (let i = 1; i < lines.length; i++) {
            const cells = split(lines[i]);
            const w = parseFloat(cells[0]);
            if (!isFinite(w)) continue;
            const vals = keep.map(k => { const v = parseFloat(cells[k + 1]); return isFinite(v) ? v : null; });
            if (vals.every(v => v === null)) continue;
            wl.push(w);
            rows.push(vals);
        }
        if (wl.length < 2 || delay.length < 2) throw new Error(T.needTwo);
        const z = delay.map((_, j) => rows.map(r => r[j]));   // z[delay][wl]
        return { wl, delay, z };
    }

    function transpose(raw) {
        const z = raw.wl.map((_, i) => raw.z.map(r => r[i]));
        return { wl: raw.delay.slice(), delay: raw.wl.slice(), z };
    }

    // ---------- processing: time zero shift + background subtraction ----------
    function processData() {
        const r = state.raw;
        const t0 = num('t0', 0);
        const delay = r.delay.map(d => d - t0);
        let z = r.z;
        if ($('bgOn').checked) {
            const cutT = num('bgCut', -1);
            const pre = [];
            delay.forEach((d, j) => { if (d < cutT) pre.push(j); });
            if (pre.length) {
                const bg = r.wl.map((_, i) => {
                    let s = 0, n = 0;
                    pre.forEach(j => { const v = r.z[j][i]; if (v !== null) { s += v; n++; } });
                    return n ? s / n : 0;
                });
                z = r.z.map(row => row.map((v, i) => v === null ? null : v - bg[i]));
            } else {
                toast(T.noBg, true);
            }
        }
        state.data = { wl: r.wl, delay, z };
    }

    // ---------- plots ----------
    function colorRange(rows) {
        let lo = Infinity, hi = -Infinity;
        rows.forEach(row => row.forEach(v => { if (v !== null) { if (v < lo) lo = v; if (v > hi) hi = v; } }));
        if ($('symZ').checked) { const m = Math.max(Math.abs(lo), Math.abs(hi)); lo = -m; hi = m; }
        const zmin = parseFloat($('zmin').value), zmax = parseFloat($('zmax').value);
        if (isFinite(zmin)) lo = zmin;
        if (isFinite(zmax)) hi = zmax;
        return [lo, hi];
    }

    function drawMap() {
        const d = state.data;
        let rowsIdx = d.delay.map((_, j) => j);
        if (state.mapLog) {
            rowsIdx = rowsIdx.filter(j => d.delay[j] > 0);
            if (!rowsIdx.length) { state.mapLog = false; updateLogButtons(); toast(T.noPos, true); return drawMap(); }
        }
        const y = rowsIdx.map(j => d.delay[j]);
        const z = rowsIdx.map(j => d.z[j]);
        const [lo, hi] = colorRange(z);
        const contour = $('mapStyle').value === 'contour';
        const cmap = $('cmap').value;
        const main = {
            type: contour ? 'contour' : 'heatmap',
            x: d.wl, y, z, zmin: lo, zmax: hi, zauto: false,
            colorscale: cmap,
            colorbar: { title: { text: T.signal }, thickness: 14, len: 0.9 },
            hovertemplate: '%{x:.1f} nm<br>%{y:.4g} ps<br>ΔA %{z:.4g}<extra></extra>',
            connectgaps: false
        };
        if (contour) { main.contours = { coloring: 'heatmap', showlines: false }; main.line = { width: 0 }; main.ncontours = 40; main.autocontour = true; }
        const ySel = d.delay[state.id], wSel = d.wl[state.iw];
        const yMin = Math.min(...y), yMax = Math.max(...y);
        const wMin = Math.min(...d.wl), wMax = Math.max(...d.wl);
        const cross = { mode: 'lines', type: 'scatter', hoverinfo: 'skip', showlegend: false, line: { color: 'rgba(0,0,0,0.55)', width: 1, dash: 'dot' } };
        const traces = [main];
        if (!state.mapLog || ySel > 0) traces.push(Object.assign({ x: [wMin, wMax], y: [ySel, ySel] }, cross));
        traces.push(Object.assign({ x: [wSel, wSel], y: [yMin, yMax] }, cross));
        const layout = {
            font: FONT, margin: { l: 64, r: 10, t: 36, b: 52 },
            title: { text: T.map, x: 0.02, font: { size: 14 } },
            xaxis: { title: { text: T.wl }, range: [wMin, wMax] },
            yaxis: { title: { text: T.delay }, type: state.mapLog ? 'log' : 'linear' },
            uirevision: state.fileName + state.mapLog
        };
        const div = $('mapPlot');
        Plotly.react(div, traces, layout, PLOT_CONFIG).then(() => {
            if (!div._taBound) {
                div._taBound = true;
                div.on('plotly_click', ev => {
                    const p = ev.points && ev.points.find(q => q.curveNumber === 0) || (ev.points || [])[0];
                    if (!p) return;
                    state.iw = nearest(state.data.wl, p.x);
                    state.id = nearest(state.data.delay, p.y);
                    drawAll(false);
                });
            }
        });
    }

    function lineLayout(title, xTitle, xLog) {
        return {
            font: FONT, margin: { l: 64, r: 10, t: 40, b: 48 },
            title: { text: title, x: 0.02, font: { size: 14 } },
            xaxis: { title: { text: xTitle }, type: xLog ? 'log' : 'linear' },
            yaxis: { title: { text: T.signal }, zeroline: true, zerolinecolor: '#c7c7cc' },
            legend: { orientation: 'h', x: 1, xanchor: 'right', y: 1.0, yanchor: 'bottom', font: { size: 11 } },
            showlegend: true
        };
    }
    function specTraces() {
        const d = state.data;
        const idx = [state.id].concat(state.savedSpec.filter(j => j !== state.id));
        return idx.map((j, n) => ({ type: 'scatter', mode: 'lines', x: d.wl, y: d.z[j], name: fmt(d.delay[j], 4) + ' ps', line: { width: n ? 1.5 : 2.2 } }));
    }
    function kinTraces() {
        const d = state.data;
        const idx = [state.iw].concat(state.savedKin.filter(i => i !== state.iw));
        return idx.map((i, n) => ({ type: 'scatter', mode: 'lines+markers', marker: { size: 3 }, x: d.delay, y: d.z.map(r => r[i]), name: fmt(d.wl[i], 5) + ' nm', line: { width: n ? 1.5 : 2.2 } }));
    }
    function drawSlices() {
        Plotly.react('specPlot', specTraces(), lineLayout(T.spec, T.wl, false), PLOT_CONFIG);
        Plotly.react('kinPlot', kinTraces(), lineLayout(T.kin, T.delay, state.kinLog), PLOT_CONFIG);
        $('selInfo').textContent = fmt(state.data.wl[state.iw], 5) + ' nm · ' + fmt(state.data.delay[state.id], 4) + ' ps';
    }
    function drawAll(reprocess) {
        if (reprocess) processData();
        drawMap();
        drawSlices();
    }

    // ---------- export ----------
    function sliceTable(kind, sep) {
        const d = state.data;
        let header, xs, cols;
        if (kind === 'spec') {
            const idx = [state.id].concat(state.savedSpec.filter(j => j !== state.id));
            header = ['Wavelength (nm)'].concat(idx.map(j => fmt(d.delay[j], 6) + ' ps'));
            xs = d.wl; cols = idx.map(j => d.z[j]);
        } else {
            const idx = [state.iw].concat(state.savedKin.filter(i => i !== state.iw));
            header = ['Delay (ps)'].concat(idx.map(i => fmt(d.wl[i], 6) + ' nm'));
            xs = d.delay; cols = idx.map(i => d.z.map(r => r[i]));
        }
        const out = [header.join(sep)];
        xs.forEach((x, k) => out.push([fmt(x, 8)].concat(cols.map(c => fmt(c[k], 8))).join(sep)));
        return out.join('\r\n') + '\r\n';
    }
    function matrixCSV() {
        const d = state.data;
        const out = ['0,' + d.delay.map(v => fmt(v, 8)).join(',')];
        d.wl.forEach((w, i) => out.push(fmt(w, 8) + ',' + d.z.map(r => fmt(r[i], 8)).join(',')));
        return out.join('\r\n') + '\r\n';
    }
    function baseName() { return state.fileName.replace(/\.[^.]+$/, ''); }
    function download(text, name) {
        const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }
    function copyText(text) {
        const fallback = () => {
            const ta = document.createElement('textarea');
            ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            let ok = false;
            try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
            ta.remove();
            toast(ok ? T.copied : T.copyFail, !ok);
        };
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => toast(T.copied), fallback);
        } else {
            fallback();
        }
    }
    function track(action) {
        if (typeof window.gtag === 'function') window.gtag('event', 'ta_tool_' + action);
    }

    // ---------- loading ----------
    function setData(raw, name, isExample) {
        state.raw = raw;
        state.fileName = name;
        state.savedSpec = [];
        state.savedKin = [];
        processData();
        const d = state.data;
        // start at the delay nearest 1 ps and the wavelength with the strongest signal there
        const bj = nearest(d.delay, 1);
        let best = -1, bi = 0;
        d.z[bj].forEach((v, i) => { if (v !== null && Math.abs(v) > best) { best = Math.abs(v); bi = i; } });
        state.iw = bi; state.id = bj;
        $('fileName').textContent = name + (isExample ? ' (' + T.example + ')' : '');
        $('fileInfo').textContent = T.loaded + ' ' + d.wl.length + ' ' + T.points + ' ' + d.delay.length + ' ' + T.delays;
        drawAll(false);
    }
    function loadText(text, name, isExample) {
        try {
            setData(parseMatrix(text), name, isExample);
            if (!isExample) track('open_file');
        } catch (e) {
            toast(T.badFile + e.message, true);
        }
    }
    function readFile(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = e => loadText(e.target.result, file.name, false);
        reader.readAsText(file);
    }
    function loadExample() {
        fetch('data/Example_MAPbI3.csv')
            .then(r => r.text())
            .then(t => loadText(t, 'Example_MAPbI3.csv', true))
            .catch(e => toast(T.badFile + e.message, true));
    }

    function updateLogButtons() {
        $('mapLogBtn').textContent = state.mapLog ? 'log' : 'linear';
        $('kinLogBtn').textContent = state.kinLog ? 'log' : 'linear';
    }

    // ---------- wire up ----------
    function on(id, ev, fn) { const el = $(id); if (el) el.addEventListener(ev, fn); }
    on('openBtn', 'click', () => $('fileInput').click());
    on('fileInput', 'change', e => { readFile(e.target.files[0]); e.target.value = ''; });
    on('exampleBtn', 'click', loadExample);
    on('mapLogBtn', 'click', () => { state.mapLog = !state.mapLog; updateLogButtons(); drawMap(); });
    on('kinLogBtn', 'click', () => { state.kinLog = !state.kinLog; updateLogButtons(); drawSlices(); });
    ['mapStyle', 'cmap', 'symZ', 'zmin', 'zmax'].forEach(id => on(id, 'change', drawMap));
    ['t0', 'bgOn', 'bgCut'].forEach(id => on(id, 'change', () => drawAll(true)));
    on('transposeBtn', 'click', () => { if (state.raw) { setData(transpose(state.raw), state.fileName, false); } });
    on('exportMatrix', 'click', () => { download(matrixCSV(), baseName() + '_processed.csv'); track('export_matrix'); });

    on('specAdd', 'click', () => { if (!state.savedSpec.includes(state.id)) state.savedSpec.push(state.id); drawSlices(); });
    on('specClear', 'click', () => { state.savedSpec = []; drawSlices(); });
    on('specCopy', 'click', () => { copyText(sliceTable('spec', '\t')); track('copy'); });
    on('specCsv', 'click', () => { download(sliceTable('spec', ','), baseName() + '_spectra.csv'); track('export_csv'); });
    on('kinAdd', 'click', () => { if (!state.savedKin.includes(state.iw)) state.savedKin.push(state.iw); drawSlices(); });
    on('kinClear', 'click', () => { state.savedKin = []; drawSlices(); });
    on('kinCopy', 'click', () => { copyText(sliceTable('kin', '\t')); track('copy'); });
    on('kinCsv', 'click', () => { download(sliceTable('kin', ','), baseName() + '_kinetics.csv'); track('export_csv'); });

    document.querySelectorAll('[data-img]').forEach(btn => btn.addEventListener('click', () => {
        const [plot, format] = btn.dataset.img.split(':');
        Plotly.downloadImage(plot, { format, filename: baseName() + '_' + plot.replace('Plot', ''), width: 900, height: plot === 'mapPlot' ? 640 : 480, scale: format === 'png' ? 2 : 1 });
        track('export_image');
    }));

    on('citeCopy', 'click', () => copyText(T.cite + ' (' + new Date().getFullYear() + ')'));

    // drag and drop anywhere on the page
    let dragDepth = 0;
    window.addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; document.body.classList.add('dragging'); });
    window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) document.body.classList.remove('dragging'); });
    window.addEventListener('dragover', e => e.preventDefault());
    window.addEventListener('drop', e => {
        e.preventDefault(); dragDepth = 0; document.body.classList.remove('dragging');
        if (e.dataTransfer && e.dataTransfer.files.length) readFile(e.dataTransfer.files[0]);
    });

    updateLogButtons();
    loadExample();

    // exposed for testing in the browser console
    window.TATool = { parseMatrix, state, loadText };
})();
