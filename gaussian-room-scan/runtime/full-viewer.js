import * as pc from './playcanvas.min.mjs';

const variant = ['with-people','room-only'].find(name => location.pathname.split('/').includes(name));
const status = document.getElementById('status');
const canvas = document.getElementById('scene');
const picker = document.getElementById('views');
document.getElementById('title').textContent = variant === 'room-only' ? 'Room only' : 'With people';

try {
    const [cameras, result] = await Promise.all([
        fetch('../viewer/cameras.json').then(r => r.json()),
        fetch('../result.json').then(r => r.json())
    ]);
    const app = new pc.Application(canvas, {graphicsDeviceOptions: {
        antialias: false, alpha: false, preserveDrawingBuffer: true
    }});
    app.graphicsDevice.maxPixelRatio = 1;
    app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);
    window.addEventListener('resize', () => app.resizeCanvas());
    const camera = new pc.Entity('Camera');
    camera.addComponent('camera', {nearClip: 0.01, farClip: 500, clearColor: new pc.Color(0,0,0)});
    app.root.addChild(camera);
    let current = cameras.findIndex(c => c.img_name === 'frame_0101.jpg');
    if (current < 0) current = 0;
    const setView = index => {
        current = index;
        const c = cameras[index], R = c.rotation, p = c.position;
        camera.setPosition(...p);
        camera.lookAt(new pc.Vec3(p[0]+R[0][2], p[1]+R[1][2], p[2]+R[2][2]),
            new pc.Vec3(-R[0][1], -R[1][1], -R[2][1]));
        camera.camera.fov = 2*Math.atan(c.height/(2*c.fy))*180/Math.PI;
        picker.value = String(index);
    };
    for (let i=0; i<cameras.length; i++) {
        const frame = cameras[i].img_name;
        if (i % 24 !== 0 && !['frame_0101.jpg','frame_0121.jpg','frame_0181.jpg'].includes(frame)) continue;
        const option = document.createElement('option');
        option.value = String(i);
        option.textContent = frame.replace('frame_', 'View ').replace('.jpg', '');
        picker.appendChild(option);
    }
    picker.addEventListener('change', () => { setView(Number(picker.value)); picker.blur(); });
    setView(current);
    const keys = new Set();
    window.addEventListener('keydown', e => {
        if (['INPUT','SELECT','BUTTON'].includes(e.target.tagName)) return;
        keys.add(e.code);
        if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    });
    window.addEventListener('keyup', e => keys.delete(e.code));
    window.addEventListener('blur', () => keys.clear());
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
        if (e.buttons === 1) camera.rotateLocal(-e.movementY*0.15, -e.movementX*0.15, 0);
        if (e.buttons === 2) camera.translateLocal(-e.movementX*0.006, e.movementY*0.006, 0);
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { e.preventDefault(); camera.translateLocal(0,0,e.deltaY*0.003); }, {passive:false});
    app.on('update', dt => {
        const amount = 3*Math.min(dt,0.05);
        if (keys.has('ArrowUp') || keys.has('KeyW')) camera.translateLocal(0,0,-amount);
        if (keys.has('ArrowDown') || keys.has('KeyS')) camera.translateLocal(0,0,amount);
        if (keys.has('ArrowLeft') || keys.has('KeyA')) camera.translateLocal(-amount,0,0);
        if (keys.has('ArrowRight') || keys.has('KeyD')) camera.translateLocal(amount,0,0);
        if (keys.has('KeyQ')) camera.translateLocal(0,-amount,0);
        if (keys.has('KeyE')) camera.translateLocal(0,amount,0);
    });
    app.start();
    status.textContent = 'Loading full-quality scene…';
    const asset = new pc.Asset('Room', 'gsplat', {url:'../model.compressed.ply'});
    app.assets.add(asset);
    await new Promise((resolve,reject) => {
        asset.once('load', resolve); asset.once('error', reject); app.assets.load(asset);
    });
    const room = new pc.Entity('Room');
    room.addComponent('gsplat', {asset});
    app.root.addChild(room);
    app.once('frameend', () => { status.textContent = 'Ready'; });
} catch (error) { status.textContent = 'Unable to load: '+error.message; console.error(error); }
