(function () {
	'use strict';

	const params = new URLSearchParams(location.search);
	const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
	if (!isTouch && !params.has('dpad')) return;

	const iframe = document.querySelector('iframe');
    const KEY_INFO = {
        ArrowUp:    { key: 'ArrowUp',    code: 'ArrowUp',    keyCode: 38 },
        ArrowDown:  { key: 'ArrowDown',  code: 'ArrowDown',  keyCode: 40 },
        ArrowLeft:  { key: 'ArrowLeft',  code: 'ArrowLeft',  keyCode: 37 },
        ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
    };
	const activeKeys = new Set();

	function getCanvas() {
		const local = document.getElementById('canvas');
		if (local) return local;
		if (iframe) {
			try { return iframe.contentDocument?.getElementById('canvas') || null; }
			catch { return null; } // cross-origin — refuse silently
		}
		return null;
	}

	function splashVisible() {
		if (!iframe) return false;
		try { return !!iframe.contentDocument?.getElementById('status'); }
		catch { return false; }
	}

    function makeKeyEvent(type, key) {
        const info = KEY_INFO[key];
        const ev = new KeyboardEvent(type, {
            key: info.key,
            code: info.code,       // "ArrowUp" — string, not 38
            bubbles: true,
            cancelable: true,
        });
        // The constructor silently ignores keyCode/which — re-define them as getters.
        Object.defineProperty(ev, 'keyCode', { get: () => info.keyCode });
        Object.defineProperty(ev, 'which',   { get: () => info.keyCode });
        return ev;
    }

    function send(type, key) {
        const canvas = getCanvas();
        if (!canvas) return;
        if (type === 'keydown' && splashVisible()) return;
        if (!KEY_INFO[key]) return;
        if (iframe) {
            try { iframe.contentWindow.focus(); } catch {}
        }
        canvas.focus();
        canvas.dispatchEvent(makeKeyEvent(type, key));
    }

    function press(key)   { if (activeKeys.has(key)) return; activeKeys.add(key); send('keydown', key); }
    function release(key) { if (!activeKeys.has(key)) return; activeKeys.delete(key); send('keyup', key); }

	// ---- UI ----
	const dpad = document.createElement('div');
	dpad.id = 'dpad';
	dpad.innerHTML = `
		<div class="dpad-btn dpad-up"    data-key="ArrowUp">▲</div>
		<div class="dpad-btn dpad-down"  data-key="ArrowDown">▼</div>
		<div class="dpad-btn dpad-left"  data-key="ArrowLeft">◀</div>
		<div class="dpad-btn dpad-right" data-key="ArrowRight">▶</div>
	`;
	document.body.appendChild(dpad);
	dpad.style.display = 'block';

	dpad.querySelectorAll('.dpad-btn').forEach((btn) => {
		const key = btn.dataset.key;
		const down = (e) => { e.preventDefault(); e.stopPropagation(); btn.classList.add('pressed'); press(key); };
		const up   = (e) => { e.preventDefault(); e.stopPropagation(); btn.classList.remove('pressed'); release(key); };
		btn.addEventListener('pointerdown', down);
		btn.addEventListener('pointerup', up);
		btn.addEventListener('pointerleave', up);
		btn.addEventListener('pointercancel', up);
	});

	window.addEventListener('pointerup', () => {
		dpad.querySelectorAll('.dpad-btn.pressed').forEach((btn) => {
			const key = btn.dataset.key;
			btn.classList.remove('pressed');
			release(key);
		});
	});

	console.log('[dpad] ready');
})();