import {
	BackSide,
	BufferGeometry,
	Color,
	DirectionalLight,
	Group,
	HemisphereLight,
	Mesh,
	MeshBasicMaterial,
	PerspectiveCamera,
	Scene,
	SphereGeometry,
	WebGLRenderer
} from 'three';
import { toon } from '$lib/demos/ink';

const LINE = new Color('#16252b');

/** A rubber duck that looks at you. Drawn like everything in the boat demo, in flat colours with a line around it. */
export class DuckView {
	private renderer: WebGLRenderer;
	private scene = new Scene();
	private camera = new PerspectiveCamera(28, 1, 0.1, 40);
	private duck = new Group();
	private head = new Group();
	private lids: Mesh[] = [];
	private frame = 0;
	private last = 0;
	private look = { x: 0, y: 0 };
	private yaw = -0.5;
	private hop = -1;
	private blink = 2;
	private watcher: ResizeObserver;

	constructor(
		private canvas: HTMLCanvasElement,
		private calm: boolean
	) {
		this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
		this.renderer.setPixelRatio(Math.min(2, devicePixelRatio));
		this.scene.add(new HemisphereLight('#ffffff', '#7fb6cc', 2.1));
		const sun = new DirectionalLight('#fff6df', 2.4);
		sun.position.set(-3, 5, 4);
		this.scene.add(sun);
		this.camera.position.set(0, 1.5, 7.4);
		this.camera.lookAt(0, 0.62, 0);
		this.build();
		this.watcher = new ResizeObserver(() => this.size());
		this.watcher.observe(canvas);
		this.size();
		if (calm) this.draw(0);
		else this.frame = requestAnimationFrame(this.tick);
	}

	private build() {
		const yellow = toon('#f7c62f');
		const orange = toon('#ee7f2d');
		const dark = new MeshBasicMaterial({ color: '#1a1a1f' });
		const white = new MeshBasicMaterial({ color: '#ffffff' });
		const line = new MeshBasicMaterial({ color: LINE, side: BackSide });
		const ball = new SphereGeometry(1, 40, 28);
		const add = (
			to: Group,
			shape: BufferGeometry,
			material: typeof yellow | typeof dark,
			at: [number, number, number],
			size: [number, number, number],
			ink = 0.045
		) => {
			const part = new Mesh(shape, material);
			part.position.set(...at);
			part.scale.set(...size);
			to.add(part);
			if (ink) {
				// The line is the same part again, a little bigger and inside out.
				const rim = new Mesh(shape, line);
				rim.position.copy(part.position);
				rim.scale.set(size[0] + ink, size[1] + ink, size[2] + ink);
				to.add(rim);
			}
			return part;
		};

		// The body is one ball pulled into shape: flat below, with a tail that points up.
		const body = ball.clone();
		const p = body.getAttribute('position');
		for (let i = 0; i < p.count; i++) {
			const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
			const tail = Math.max(0, -z - 0.35) ** 2;
			p.setXYZ(i, x * (1 - tail * 1.05), (y < 0 ? y * 0.72 : y) + tail * 1.5, z - tail * 0.35);
		}
		body.computeVertexNormals();
		add(this.duck, body, yellow, [0, 0, 0], [1.02, 0.78, 1.3]);
		for (const side of [-1, 1]) {
			const wing = add(this.duck, ball, yellow, [side * 0.93, 0.14, -0.18], [0.2, 0.36, 0.66]);
			wing.rotation.z = side * 0.18;
		}

		this.head.position.set(0, 1.12, 0.52);
		add(this.head, ball, yellow, [0, 0, 0], [0.72, 0.68, 0.7]);
		add(this.head, ball, orange, [0, -0.06, 0.76], [0.36, 0.09, 0.36], 0.035);
		add(this.head, ball, orange, [0, -0.19, 0.68], [0.28, 0.07, 0.26], 0.035);
		for (const side of [-1, 1]) {
			add(this.head, ball, white, [side * 0.3, 0.2, 0.56], [0.17, 0.2, 0.1], 0.03);
			add(this.head, ball, dark, [side * 0.29, 0.19, 0.64], [0.1, 0.13, 0.06], 0);
			add(this.head, ball, white, [side * 0.26, 0.25, 0.695], [0.035, 0.04, 0.02], 0);
			const lid = add(this.head, ball, yellow, [side * 0.3, 0.2, 0.575], [0.19, 0.22, 0.14], 0);
			lid.visible = false;
			this.lids.push(lid);
		}
		this.duck.add(this.head);
		this.scene.add(this.duck);
	}

	private size() {
		const { clientWidth: w, clientHeight: h } = this.canvas;
		if (!w || !h) return;
		this.renderer.setSize(w, h, false);
		this.camera.aspect = w / h;
		this.camera.updateProjectionMatrix();
		if (this.calm) this.draw(0);
	}

	/** From -1 to 1 in both directions, as seen from the duck. */
	watch(x: number, y: number) {
		this.look.x = Math.max(-1, Math.min(1, x));
		this.look.y = Math.max(-1, Math.min(1, y));
	}

	poke() {
		if (this.calm) this.draw(0);
		else this.hop = 0;
	}

	private tick = (now: number) => {
		this.frame = requestAnimationFrame(this.tick);
		const dt = Math.min(0.05, (now - this.last) / 1000);
		this.last = now;
		// The head goes first and the body follows, like it does on a real one.
		const ease = 1 - Math.exp(-dt * 7);
		this.head.rotation.y += (this.look.x * 0.95 - this.yaw * 0.6 - this.head.rotation.y) * ease;
		this.head.rotation.x += (this.look.y * 0.4 - this.head.rotation.x) * ease;
		this.yaw += (this.look.x * 0.85 - this.yaw) * (1 - Math.exp(-dt * 2.2));

		const t = now / 1000;
		let up = Math.sin(t * 1.7) * 0.05;
		let squash = 0;
		if (this.hop >= 0) {
			this.hop += dt / 0.62;
			const h = Math.min(1, this.hop);
			up += Math.sin(h * Math.PI) * 0.75;
			squash = Math.sin(h * Math.PI * 2) * 0.12 * (1 - h * 0.4);
			this.duck.rotation.x = Math.sin(h * Math.PI) * -0.22;
			if (this.hop >= 1) this.hop = -1;
		} else this.duck.rotation.x = Math.sin(t * 1.3) * 0.03;
		this.duck.rotation.z = Math.sin(t * 1.1) * 0.05;
		this.duck.scale.set(1 - squash, 1 + squash, 1 - squash);

		this.blink -= dt;
		for (const lid of this.lids) lid.visible = this.blink < 0.12;
		if (this.blink < 0) this.blink = 2 + Math.random() * 3.5;
		this.draw(up);
	};

	private draw(up: number) {
		this.duck.position.y = up;
		this.duck.rotation.y = this.yaw;
		this.renderer.render(this.scene, this.camera);
	}

	destroy() {
		cancelAnimationFrame(this.frame);
		this.watcher.disconnect();
		this.scene.traverse((part) => {
			if (!(part instanceof Mesh)) return;
			part.geometry.dispose();
			for (const m of [part.material].flat()) m.dispose();
		});
		this.renderer.dispose();
		this.renderer.forceContextLoss();
	}
}
