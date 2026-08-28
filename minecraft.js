const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const start = document.getElementById('start');
const scoreElement = document.getElementById('score');
const waveElement = document.getElementById('wave');
const livesElement = document.getElementById('lives');
let width = 0;
let height = 0;
let lastTime = 0;
const keys = new Set();
const state = { active: false, paused: false, score: 0, wave: 1, lives: 3, targets: [], particles: [], aim: { x: 0, y: 0 }, camera: { x: 0, y: 0 } };

function resize() {
	const box = canvas.getBoundingClientRect();
	const ratio = window.devicePixelRatio || 1;
	width = box.width; height = box.height;
	canvas.width = width * ratio; canvas.height = height * ratio;
	ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
	if (!state.aim.x) state.aim = { x: width / 2, y: height / 2 };
}

function updateHud() {
	scoreElement.textContent = String(state.score).padStart(5, '0');
	waveElement.textContent = String(state.wave).padStart(2, '0');
	livesElement.textContent = '♥'.repeat(state.lives) + '♡'.repeat(3 - state.lives);
}

function spawnTarget() {
	state.targets.push({ x: (Math.random() - 0.5) * 12, z: 18 + Math.random() * 28, size: 0.7 + Math.random() * 0.35, speed: 1.2 + state.wave * 0.18 + Math.random() * 0.8, phase: Math.random() * Math.PI * 2 });
}

function project(x, y, z) {
	const focal = Math.min(width, height) * 0.83;
	return { x: width / 2 + (x - state.camera.x) * focal / z, y: height * 0.48 - (y - state.camera.y) * focal / z, scale: focal / z };
}

function reset() {
	state.active = true; state.paused = false; state.score = 0; state.wave = 1; state.lives = 3; state.targets = []; state.particles = []; state.camera.x = 0; state.camera.y = 0;
	for (let i = 0; i < 5; i += 1) spawnTarget();
	updateHud(); overlay.classList.add('hidden'); canvas.focus();
}

function finish() {
	state.active = false;
	document.getElementById('title').textContent = 'Range lost';
	document.getElementById('message').innerHTML = 'Final score: <strong>' + String(state.score).padStart(5, '0') + '</strong><br>The drones breached the perimeter.';
	start.textContent = 'TRY AGAIN'; overlay.classList.remove('hidden');
}

function fire() {
	if (!state.active || state.paused) return;
	const hit = state.targets.map((target, index) => ({ target, index, point: project(target.x, 0, target.z) })).filter(item => Math.hypot(item.point.x - state.aim.x, item.point.y - state.aim.y) < 32 * item.point.scale / 40 + 18).sort((a, b) => a.target.z - b.target.z)[0];
	if (!hit) return;
	state.score += 100 + Math.round(hit.target.z);
	const point = project(hit.target.x, 0, hit.target.z);
	for (let i = 0; i < 18; i += 1) state.particles.push({ x: point.x, y: point.y, vx: (Math.random() - 0.5) * 280, vy: (Math.random() - 0.5) * 280, life: 0.7 });
	state.targets.splice(hit.index, 1); updateHud();
}

function update(delta) {
	if (!state.active || state.paused) return;
	const horizontal = (keys.has('a') || keys.has('arrowleft') ? -1 : 0) + (keys.has('d') || keys.has('arrowright') ? 1 : 0);
	const vertical = (keys.has('w') || keys.has('arrowup') ? 1 : 0) + (keys.has('s') || keys.has('arrowdown') ? -1 : 0);
	state.camera.x = Math.max(-4, Math.min(4, state.camera.x + horizontal * delta * 5));
	state.camera.y = Math.max(-2.5, Math.min(2.5, state.camera.y + vertical * delta * 3));
	state.targets.forEach(target => { target.z -= target.speed * delta; target.x += Math.sin(performance.now() / 850 + target.phase) * delta * 0.55; });
	for (let i = state.targets.length - 1; i >= 0; i -= 1) if (state.targets[i].z < 3) { state.targets.splice(i, 1); state.lives -= 1; updateHud(); if (!state.lives) finish(); }
	state.particles.forEach(particle => { particle.x += particle.vx * delta; particle.y += particle.vy * delta; particle.life -= delta; });
	state.particles = state.particles.filter(particle => particle.life > 0);
	if (!state.targets.length && state.active) { state.wave += 1; for (let i = 0; i < 4 + state.wave; i += 1) spawnTarget(); updateHud(); }
}

function drawTarget(target) {
	const point = project(target.x, 0, target.z); const radius = Math.max(4, target.size * point.scale * 0.12);
	ctx.save(); ctx.translate(point.x, point.y); ctx.shadowBlur = 22; ctx.shadowColor = '#ff5b88'; ctx.fillStyle = '#ff5b88'; ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
	ctx.shadowBlur = 0; ctx.fillStyle = '#071522'; ctx.beginPath(); ctx.arc(0, 0, radius * 0.58, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, radius * 0.19, 0, Math.PI * 2); ctx.fill();
	ctx.strokeStyle = '#ff9db8'; ctx.lineWidth = Math.max(1, radius * 0.08); ctx.strokeRect(-radius * 1.3, -radius * 1.3, radius * 2.6, radius * 2.6); ctx.restore();
}

function draw() {
	ctx.clearRect(0, 0, width, height);
	const sky = ctx.createLinearGradient(0, 0, 0, height); sky.addColorStop(0, '#102e42'); sky.addColorStop(0.52, '#071522'); sky.addColorStop(0.53, '#0b1b25'); sky.addColorStop(1, '#03080e'); ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
	ctx.strokeStyle = '#55f5d01c'; ctx.lineWidth = 1;
	for (let z = 4; z < 55; z += 4) { const y = project(0, 0, z).y; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
	for (let x = -20; x <= 20; x += 2) { const near = project(x, 0, 3.2); const far = project(x, 0, 55); ctx.beginPath(); ctx.moveTo(near.x, near.y); ctx.lineTo(far.x, far.y); ctx.stroke(); }
	[...state.targets].sort((a, b) => b.z - a.z).forEach(drawTarget);
	state.particles.forEach(particle => { ctx.globalAlpha = particle.life; ctx.fillStyle = '#55f5d0'; ctx.fillRect(particle.x, particle.y, 4, 4); ctx.globalAlpha = 1; });
	const { x, y } = state.aim; ctx.strokeStyle = '#55f5d0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.moveTo(x - 25, y); ctx.lineTo(x - 8, y); ctx.moveTo(x + 8, y); ctx.lineTo(x + 25, y); ctx.moveTo(x, y - 25); ctx.lineTo(x, y - 8); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 25); ctx.stroke();
}

function loop(time) { const delta = Math.min((time - lastTime) / 1000, 0.04); lastTime = time; update(delta); draw(); requestAnimationFrame(loop); }
function point(event) { const box = canvas.getBoundingClientRect(); state.aim = { x: event.clientX - box.left, y: event.clientY - box.top }; }
canvas.addEventListener('pointermove', point); canvas.addEventListener('pointerdown', event => { point(event); fire(); }); start.addEventListener('click', reset);
document.getElementById('pause').addEventListener('click', () => { if (state.active) state.paused = !state.paused; });
window.addEventListener('keydown', event => { keys.add(event.key.toLowerCase()); if (event.key.toLowerCase() === 'p' && state.active) state.paused = !state.paused; if (event.code === 'Space') { event.preventDefault(); fire(); } });
window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase())); window.addEventListener('resize', resize); resize(); updateHud(); requestAnimationFrame(loop);

