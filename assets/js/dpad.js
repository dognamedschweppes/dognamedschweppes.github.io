(function () {
	'use strict';

	const params = new URLSearchParams(location.search);
	const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
	if (!isTouch && !params.has('dpad')) return;

	const iframe = document.querySelector('iframe');
	
	// --- CONFIGURATION ---
	const IMG_PATH = '../media/images/ui/';
	const SPRITES = {
		idle: IMG_PATH + 'dpad_idle.png',
		up: IMG_PATH + 'dpad_up.png',
		down: IMG_PATH + 'dpad_down.png',
		left: IMG_PATH + 'dpad_left.png',
		right: IMG_PATH + 'dpad_right.png',
		'up_left': IMG_PATH + 'dpad_up_left.png',
		'up_right': IMG_PATH + 'dpad_up_right.png',
		'down_left': IMG_PATH + 'dpad_down_left.png',
		'down_right': IMG_PATH + 'dpad_down_right.png'
	};

	const DIR_MAP = {
		'up': ['ArrowUp'],
		'down': ['ArrowDown'],
		'left': ['ArrowLeft'],
		'right': ['ArrowRight'],
		'up_left': ['ArrowUp', 'ArrowLeft'],
		'up_right': ['ArrowUp', 'ArrowRight'],
		'down_left': ['ArrowDown', 'ArrowLeft'],
		'down_right': ['ArrowDown', 'ArrowRight'],
		'center': [] 
	};

	const KEY_INFO = {
		ArrowUp:    { key: 'ArrowUp',    code: 'ArrowUp',    keyCode: 38 },
		ArrowDown:  { key: 'ArrowDown',  code: 'ArrowDown',  keyCode: 40 },
		ArrowLeft:  { key: 'ArrowLeft',  code: 'ArrowLeft',  keyCode: 37 },
		ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
	};

	// --- UPGRADED PRELOADER ---
	// Force the browser to decode the images into RAM so there is zero delay on click
	Object.values(SPRITES).forEach(src => { 
		const img = new Image(); 
		img.src = src; 
		if (img.decode) {
			img.decode().catch(() => {}); // Silently catch errors, just try to decode
		}
	});

	// --- GAME INPUT LOGIC ---
	function getCanvas() {
		const local = document.getElementById('canvas');
		if (local) return local;
		if (iframe) {
			try { return iframe.contentDocument?.getElementById('canvas') || null; }
			catch { return null; }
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
			code: info.code,
			bubbles: true,
			cancelable: true,
		});
		Object.defineProperty(ev, 'keyCode', { get: () => info.keyCode });
		Object.defineProperty(ev, 'which',   { get: () => info.keyCode });
		return ev;
	}

	function send(type, key) {
		const canvas = getCanvas();
		if (!canvas) return;
		if (type === 'keydown' && splashVisible()) return;
		if (iframe) { try { iframe.contentWindow.focus(); } catch {} }
		canvas.focus();
		canvas.dispatchEvent(makeKeyEvent(type, key));
	}

	// --- UI CREATION ---
	const dpad = document.createElement('div');
	dpad.id = 'dpad-wrapper';
	
	// 1. Create the stacked image layers (Prevents flickering)
	const layerElements = {};
	const allDirs = ['idle', 'up_left', 'up', 'up_right', 'left', 'center', 'right', 'down_left', 'down', 'down_right'];
	
	allDirs.forEach(dir => {
		const layer = document.createElement('div');
		layer.className = 'dpad-layer';
		const spriteUrl = SPRITES[dir] || SPRITES.idle; 
		layer.style.backgroundImage = `url('${spriteUrl}')`;
		
		if (dir === 'idle') layer.classList.add('active');
		dpad.appendChild(layer);
		layerElements[dir] = layer;
	});

	// 2. Create the invisible clickable zones
	const zoneDirs = ['up_left', 'up', 'up_right', 'left', 'center', 'right', 'down_left', 'down', 'down_right'];
	zoneDirs.forEach(dir => {
		const zone = document.createElement('div');
		zone.className = `dpad-zone zone-${dir}`;
		zone.dataset.dir = dir;
		dpad.appendChild(zone);
	});

	// 3. Insert the D-pad directly AFTER the iframe in the DOM
	if (iframe) {
		iframe.insertAdjacentElement('afterend', dpad);
	} else {
		document.body.appendChild(dpad);
	}
	dpad.style.display = 'block';

	// --- EVENT LISTENERS ---
	const activePointers = new Map();

	function updateVisuals() {
		// 1. Turn off all layers
		Object.values(layerElements).forEach(el => el.classList.remove('active'));

		if (activePointers.size === 0) {
			layerElements['idle'].classList.add('active');
			return;
		}
		
		const lastDirection = Array.from(activePointers.values()).pop();
		if (layerElements[lastDirection]) {
			layerElements[lastDirection].classList.add('active');
		} else {
			layerElements['idle'].classList.add('active');
		}
	}

	function handleDown(e) {
		e.preventDefault();
		e.stopPropagation();
		const dir = e.target.dataset.dir;
		const keys = DIR_MAP[dir];
		
		activePointers.set(e.pointerId, dir);
		updateVisuals(); // Swaps the opacity instantly

		keys.forEach(k => send('keydown', k));
	}

	function handleUp(e) {
		e.preventDefault();
		e.stopPropagation();
		const pointerId = e.pointerId;
		if (!activePointers.has(pointerId)) return;

		const dir = activePointers.get(pointerId);
		const keys = DIR_MAP[dir];
		
		activePointers.delete(pointerId);
		updateVisuals(); // Swaps the opacity instantly

		keys.forEach(k => send('keyup', k));
	}

	dpad.querySelectorAll('.dpad-zone').forEach(zone => {
		zone.addEventListener('pointerdown', handleDown);
		zone.addEventListener('pointerup', handleUp);
		zone.addEventListener('pointercancel', handleUp);
		zone.addEventListener('pointerleave', handleUp);
		
		zone.addEventListener('contextmenu', (e) => {
			e.preventDefault();
			e.stopPropagation();
		});
	});

	// Safety cleanup
	window.addEventListener('pointerup', (e) => {
		if (activePointers.has(e.pointerId)) {
			handleUp(e);
		}
	});

	console.log('[dpad] Zero-flicker hard-cut D-pad ready.');
})();