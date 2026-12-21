/** Draws the course. It only ever looks at the boat and the buoys; all the decisions are made in course.ts. */
import {
	AmbientLight,
	BoxGeometry,
	CanvasTexture,
	CapsuleGeometry,
	CircleGeometry,
	Color,
	ConeGeometry,
	CylinderGeometry,
	DirectionalLight,
	DoubleSide,
	DynamicDrawUsage,
	Group,
	InstancedMesh,
	Mesh,
	MeshBasicMaterial,
	Object3D,
	PerspectiveCamera,
	Plane,
	Quaternion,
	Raycaster,
	Scene,
	SphereGeometry,
	Sprite,
	SpriteMaterial,
	SRGBColorSpace,
	TorusGeometry,
	Vector2,
	Vector3,
	WebGLRenderer,
	type BufferGeometry,
	type MeshToonMaterial
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
	BREAK,
	CAMERA_FOV,
	CAMERA_RANGE,
	LIDAR_RANGE,
	TEMPER,
	WORLD,
	castRay,
	type Boat,
	type Buoy,
	type Colour,
	type Vec
} from './course';
import { CloudView } from './cloud';
import { Ducks } from './ducks';
import type { Sound } from './sound';
import { INK, Parts, outline, pen, toon } from './ink';
import { MapView } from './map';
import { Nessie } from './nessie';
import { Water, wave } from './water';

const HEX = {
	red: '#f0503a',
	green: '#46b57a',
	yellow: '#ffc93f',
	cream: '#fff3e2',
	dark: '#27363d',
	amber: '#ffb52e',
	sky: '#8fd6ef',
	ink: '#16252b'
};
const WHITE = new Color('#ffffff');
const CONFETTI = [HEX.red, HEX.green, HEX.yellow, HEX.cream, HEX.sky].map((c) => new Color(c));
/** Things only the overview shows: the plan, the sensor beams. The boat's own camera can't see them. */
const HELPERS = 1;
const SIZE = 0.66;
const BUOY = 0.8;

export interface Box {
	id: number;
	x: number;
	y: number;
	w: number;
	h: number;
	colour: Colour;
	metres: number;
}

interface Bit {
	at: Vector3;
	v: Vector3;
	size: number;
	born: number;
	life: number;
	colour: Color;
	/** Steam drifts up, everything else falls. */
	steam?: boolean;
}

const flat = (g: CircleGeometry) => g.rotateX(-Math.PI / 2);
const spring = (a: number) => (a >= 1 ? 1 : a <= 0 ? 0 : 1 - Math.cos(a * 8) * Math.exp(-a * 5));

export class CourseScene {
	private renderer: WebGLRenderer;
	private scene = new Scene();
	private camera = new PerspectiveCamera(28, 1, 1, 200);
	private eye = new PerspectiveCamera(44, 16 / 10, 0.1, 40);
	private water = new Water();
	private boat = new Group();
	private ducks = new Ducks(toon);
	private nessie = new Nessie();
	private nextNessie = 200 + Math.random() * 300;
	/** What the boat breaks into, and where each piece belongs. */
	private pieces: { mesh: Mesh; home: Vector3; to: Vector3; turn: Vector3 }[] = [];
	private wasBroken = 0;
	private hopFrom = 0;
	private stirred = 0;
	private snores: Sprite[] = [];
	private cloud = new CloudView();
	private lidar!: Mesh;
	private eyes: Object3D[] = [];
	private brows: Mesh[] = [];
	private paint: MeshToonMaterial[] = [];
	private made = 0;
	private rage!: Sprite;
	private rageFrom = 0;
	private lastSteam = 0;
	private lastKnock = 0;
	private sweep: Mesh;
	private cone: Mesh;
	private plan: InstancedMesh;
	private hits: InstancedMesh;
	private foam: InstancedMesh;
	private bits: InstancedMesh;
	private cursor: Mesh;
	private buoys = new Map<number, Group>();
	private flags: Group[] = [];
	private sinking: { group: Group; at: number }[] = [];
	private hitList: { at: Vector3; born: number }[] = [];
	private foamList: { x: number; z: number; born: number }[] = [];
	private bitList: Bit[] = [];
	private lastFoam = 0;
	private lastTarget = 0;
	private lastHeading = 0;
	private roll = 0;
	private pitch = 0;
	/** Which way it really points: where it steers, plus whatever a dance or a bad mood adds. */
	private facing = 0;
	private danceFrom = 0;
	private frame = 0;
	private crossDucks = 0;
	private boxes: Box[] = [];
	/** Fewer pixels and fewer small pictures, for a device that can't keep up. */
	private light = false;
	private danceAt = 0;
	private angle = 0;
	private size = { w: 0, h: 0 };
	private fitted = '';
	private lean = { x: 0, y: 0, tx: 0, ty: 0 };
	private base = new Vector3();
	private helper = new Object3D();
	private signs: Record<'?' | '!', CanvasTexture>;

	constructor(
		canvas: HTMLCanvasElement,
		private small: CanvasRenderingContext2D,
		private depth: CanvasRenderingContext2D,
		private sound: Sound,
		private map: MapView
	) {
		this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true });
		const { scene } = this;
		scene.add(new AmbientLight('#dff1ff', 1.35));
		const sun = new DirectionalLight('#fff4e0', 2.5);
		sun.position.set(-8, 15, 9);
		scene.add(sun, this.water.mesh);

		const glow = (color: string, opacity: number) => {
			const m = new MeshBasicMaterial({
				color,
				transparent: opacity < 1,
				opacity,
				side: DoubleSide,
				depthWrite: opacity === 1
			});
			return m;
		};
		this.sweep = new Mesh(flat(new CircleGeometry(1, 60, 0, 0.42)), glow(HEX.red, 0.34));
		this.sweep.add(
			new Mesh(new BoxGeometry(1, 0.03, 0.09).translate(0.5, 0, 0), glow(HEX.red, 0.95))
		);
		this.cone = new Mesh(
			flat(new CircleGeometry(1, 120, -CAMERA_FOV / 2, CAMERA_FOV)),
			glow('#ffffff', 0.34)
		);
		this.plan = this.instances(new SphereGeometry(0.15, 12, 9), toon(HEX.amber), 160, HELPERS);
		this.hits = this.instances(new SphereGeometry(0.1, 8, 6), glow(HEX.red, 1), 300, HELPERS);
		this.foam = this.instances(flat(new CircleGeometry(0.25, 16)), glow('#f6feff', 1), 110, 0);
		this.bits = this.instances(new SphereGeometry(0.13, 10, 8), glow('#ffffff', 1), 260, 0);
		this.cursor = new Mesh(
			new TorusGeometry(0.62, 0.08, 10, 40).rotateX(Math.PI / 2),
			glow('#ffffff', 0.95)
		);
		this.cursor.visible = false;
		for (const m of [this.sweep, this.cone, this.cursor]) {
			// Their shape changes all the time.
			m.frustumCulled = false;
			m.traverse((o) => o.layers.set(HELPERS));
			scene.add(m);
		}
		this.camera.layers.enable(HELPERS);
		this.camera.layers.enable(INK);
		this.eye.layers.enable(INK);
		this.signs = {
			'?': this.sign('?', HEX.cream, HEX.ink),
			'!': this.sign('!', HEX.red, '#ffffff')
		};

		this.buildBoat();
		this.rage = this.badge(this.temper(), 0.01, 2.3);
		this.boat.add(this.rage);
		this.boat.scale.setScalar(SIZE);
		scene.add(this.boat);
		scene.add(this.ducks.group);
		outline(this.boat, 1);
		outline(this.ducks.group, 2);
		scene.add(this.nessie.group);
		outline(this.nessie.group, 254);
		this.snores = [0, 1, 2].map(() => {
			const z = this.badge(this.letter('z'), 0.01, 0);
			scene.add(z);
			return z;
		});
	}

	private instances(
		g: BufferGeometry,
		m: MeshBasicMaterial | MeshToonMaterial,
		count: number,
		layer: number
	) {
		const mesh = new InstancedMesh(g, m, count);
		mesh.instanceMatrix.setUsage(DynamicDrawUsage);
		mesh.frustumCulled = false;
		mesh.count = 0;
		mesh.layers.set(layer);
		this.scene.add(mesh);
		return mesh;
	}

	/** A round comic badge with one character in it. */
	private sign(text: string, fill: string, ink: string) {
		const c = document.createElement('canvas');
		c.width = c.height = 160;
		const g = c.getContext('2d')!;
		g.beginPath();
		g.arc(80, 80, 70, 0, 7);
		g.fillStyle = fill;
		g.fill();
		g.lineWidth = 11;
		g.strokeStyle = HEX.ink;
		g.stroke();
		g.fillStyle = ink;
		g.font = '900 100px "Google Sans Flex", sans-serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText(text, 80, 88);
		const map = new CanvasTexture(c);
		map.colorSpace = SRGBColorSpace;
		return map;
	}

	/** The bulging vein that cartoons use for a bad mood. */
	private temper() {
		const c = document.createElement('canvas');
		c.width = c.height = 160;
		const g = c.getContext('2d')!;
		g.translate(80, 80);
		g.lineCap = 'round';
		for (const [width, colour] of [
			[34, HEX.ink],
			[17, HEX.red]
		] as const) {
			g.lineWidth = width;
			g.strokeStyle = colour;
			for (let i = 0; i < 4; i++) {
				g.beginPath();
				g.moveTo(14, 56);
				g.quadraticCurveTo(14, 14, 56, 14);
				g.stroke();
				g.rotate(Math.PI / 2);
			}
		}
		const map = new CanvasTexture(c);
		map.colorSpace = SRGBColorSpace;
		return map;
	}

	private letter(text: string) {
		const c = document.createElement('canvas');
		c.width = c.height = 128;
		const g = c.getContext('2d')!;
		g.font = '900 120px "Google Sans Flex", sans-serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.lineJoin = 'round';
		g.lineWidth = 22;
		g.strokeStyle = HEX.ink;
		g.strokeText(text, 64, 56);
		g.fillStyle = '#ffffff';
		g.fillText(text, 64, 56);
		const map = new CanvasTexture(c);
		map.colorSpace = SRGBColorSpace;
		return map;
	}

	private badge(map: CanvasTexture, size: number, y: number) {
		const s = new Sprite(new SpriteMaterial({ map, depthTest: false, toneMapped: false }));
		s.scale.setScalar(size);
		s.position.y = y;
		s.layers.set(HELPERS);
		s.renderOrder = 5;
		return s;
	}

	/** Two hulls with the real boat's shark face, a striped box, a LiDAR and a camera on a bar. */
	private buildBoat() {
		const put = (parts: Parts, x = 0, y = 0, z = 0) => {
			const mesh = parts.build();
			mesh.position.set(x, y, z);
			this.paint.push(mesh.material);
			// A piece turns around its own middle.
			mesh.geometry.computeBoundingBox();
			const middle = mesh.geometry.boundingBox!.getCenter(new Vector3());
			mesh.geometry.translate(-middle.x, -middle.y, -middle.z);
			mesh.position.add(middle);
			const a = Math.random() * 7;
			const home = mesh.position.clone();
			const out = 1.1 + Math.random() * 1.1;
			this.pieces.push({
				mesh,
				home,
				to: new Vector3(home.x * 1.5 + Math.cos(a) * out, 0.1, home.z * 1.5 + Math.sin(a) * out),
				turn: new Vector3(Math.random() * 5 - 2.5, Math.random() * 6 - 3, Math.random() * 5 - 2.5)
			});
			this.boat.add(mesh);
			return mesh;
		};
		const hull = new CapsuleGeometry(0.27, 1.12, 10, 20).rotateZ(Math.PI / 2);
		const tooth = new ConeGeometry(0.075, 0.17, 4).rotateX(Math.PI);
		for (const side of [-1, 1]) {
			const z = side * 0.52;
			const body = new Parts();
			body.add(hull, HEX.dark, 0, 0.14, z);
			for (let i = 0; i < 4; i++)
				body.add(tooth, '#ffffff', 0.17 + i * 0.14, 0.12, z + side * (0.262 - i * 0.014));
			[HEX.sky, HEX.yellow, HEX.red].forEach((c, i) =>
				body.add(
					new BoxGeometry(0.12, 0.2, 0.04),
					c,
					-0.22 - i * 0.16,
					0.17,
					z + side * 0.262,
					-0.35
				)
			);
			body.add(
				new CylinderGeometry(0.1, 0.1, 0.22, 14).rotateZ(Math.PI / 2),
				HEX.red,
				-0.86,
				0.02,
				z
			);
			put(body);
			this.eyes.push(
				put(
					new Parts()
						.add(new SphereGeometry(0.15, 18, 14), '#ffffff', 0, 0, 0)
						.add(new SphereGeometry(0.085, 12, 10), HEX.ink, 0.075, 0.035, side * 0.065),
					0.52,
					0.33,
					z + side * 0.12
				)
			);
			const brow = new RoundedBoxGeometry(0.4, 0.1, 0.2, 3, 0.035);
			this.brows.push(put(new Parts().add(brow, HEX.ink, 0, 0, 0), 0.53, 0.49, z + side * 0.13));
		}
		const body = new Parts();
		for (const x of [-0.42, 0.4])
			body.add(new BoxGeometry(0.12, 0.09, 1.16), '#c9d6da', x, 0.44, 0);
		// The stripes sit flush on top of each other.
		[HEX.red, HEX.yellow, HEX.sky].forEach((c, i) =>
			body.add(new BoxGeometry(1, 0.14, 0.78), c, -0.06, 0.55 + i * 0.14, 0)
		);
		put(body);
		const lid = new Parts();
		lid.add(new RoundedBoxGeometry(1.14, 0.17, 0.92, 4, 0.07), HEX.cream, -0.06, 0.98, 0);
		lid.add(new CylinderGeometry(0.1, 0.1, 0.13, 16), HEX.red, -0.42, 1.1, 0.24);
		put(lid);
		const mast = new Parts();
		mast.add(new CylinderGeometry(0.035, 0.035, 0.6, 8), HEX.dark, -0.44, 1.32, -0.26);
		mast.add(new SphereGeometry(0.09, 12, 10), HEX.amber, -0.44, 1.64, -0.26);
		put(mast);
		put(new Parts().add(new CylinderGeometry(0.23, 0.23, 0.07, 24), '#dfe8ea', 0.18, 1.37, 0));
		const bar = new Parts();
		bar.add(new RoundedBoxGeometry(0.16, 0.18, 0.54, 3, 0.07), '#4a5b62', 0.62, 0.66, 0);
		for (const z of [-0.15, 0.15]) bar.add(new SphereGeometry(0.06, 12, 10), HEX.sky, 0.7, 0.66, z);
		put(bar);
		this.lidar = put(
			new Parts()
				.add(new CylinderGeometry(0.22, 0.22, 0.27, 24), HEX.dark, 0, 0, 0)
				.add(new BoxGeometry(0.06, 0.12, 0.18), HEX.red, 0.205, 0, 0),
			0.18,
			1.2,
			0
		);
	}

	private buildBuoy(colour: Colour) {
		const group = new Group();
		const parts = new Parts();
		const add = (g: BufferGeometry, c: string, y: number) => parts.add(g, c, 0, y, 0);
		const c = HEX[colour];
		if (colour === 'yellow') {
			add(new SphereGeometry(0.56, 30, 22), c, 0.22);
			add(new CylinderGeometry(0.572, 0.572, 0.12, 36), HEX.cream, 0.24);
			add(new CylinderGeometry(0.11, 0.13, 0.16, 16), HEX.dark, 0.82);
		} else {
			add(new CylinderGeometry(0.52, 0.56, 0.26, 28), c, 0.08);
			// Red ones come to a point and green ones are flat on top, as on the real course.
			if (colour === 'red') {
				add(new CylinderGeometry(0.31, 0.38, 0.42, 24), c, 0.42);
				add(new CylinderGeometry(0.275, 0.31, 0.24, 24), HEX.cream, 0.75);
				add(new CylinderGeometry(0.12, 0.275, 0.52, 24), c, 1.13);
				add(new SphereGeometry(0.14, 16, 12), HEX.cream, 1.43);
			} else {
				add(new CylinderGeometry(0.34, 0.34, 0.44, 24), c, 0.43);
				add(new CylinderGeometry(0.34, 0.34, 0.24, 24), HEX.cream, 0.77);
				add(new CylinderGeometry(0.34, 0.34, 0.36, 24), c, 1.07);
				add(new CylinderGeometry(0.39, 0.39, 0.14, 24), c, 1.3);
			}
		}
		const body = parts.build();
		outline(body, 3 + (this.made++ % 200));
		const note = this.badge(this.signs['?'], 0.01, 2.15);
		group.add(body, note);
		group.userData = { body, note, seen: 0, said: 0, born: 0 };
		return group;
	}

	private buildFlag(n: number) {
		const group = new Group();
		const ring = new Mesh(
			new TorusGeometry(0.85, 0.13, 14, 48).rotateX(Math.PI / 2),
			toon(HEX.amber)
		);
		ring.layers.set(HELPERS);
		outline(ring, 210 + n, HELPERS);
		// The number floats in the middle of its ring, where it doesn't cover anything else.
		group.add(ring, this.badge(this.sign(String(n), HEX.amber, HEX.ink), 0.95, 0.3));
		return group;
	}

	/**
	 * Fits the course into the part of the canvas that nothing is covering, turned lengthways on a tall screen.
	 * The sea carries on underneath everything else.
	 */
	resize(
		w: number,
		h: number,
		covered: { top: number; right: number; bottom: number; left: number }
	) {
		const key = [w, h, ...Object.values(covered)].join();
		if (!w || !h || key === this.fitted) return;
		this.fitted = key;
		this.size = { w, h };
		this.renderer.setPixelRatio(this.light ? 1 : Math.min(devicePixelRatio, 2));
		this.renderer.setSize(w, h, false);
		const { camera } = this;
		const free = { w: w - covered.left - covered.right, h: h - covered.top - covered.bottom };
		const tall = free.w / free.h < 1.15;
		camera.aspect = w / h;
		camera.setViewOffset(
			w,
			h,
			(covered.right - covered.left) / 2,
			(covered.bottom - covered.top) / 2,
			w,
			h
		);
		const turn = tall ? Math.PI / 2 - 0.05 : 0.07;
		const tilt = tall ? 1.02 : 0.96;
		const dir = new Vector3(
			Math.sin(turn) * Math.cos(tilt),
			Math.sin(tilt),
			Math.cos(turn) * Math.cos(tilt)
		);
		const corners = [-1, 1].flatMap((x) =>
			[-1, 1].map((z) => new Vector3((x * (WORLD.w - 1)) / 2, 0.3, (z * (WORLD.h - 1)) / 2))
		);
		for (let d = 16; d < 160; d += 0.5) {
			camera.position.copy(dir).multiplyScalar(d);
			camera.lookAt(0, 0, 0);
			camera.updateMatrixWorld();
			const fits = corners.every((c) => {
				const p = c.clone().project(camera);
				const px = ((p.x + 1) / 2) * w;
				const py = ((1 - p.y) / 2) * h;
				return (
					px > covered.left && px < w - covered.right && py > covered.top && py < h - covered.bottom
				);
			});
			if (fits) break;
		}
		this.base.copy(camera.position);
	}

	/** Returns false when it was light already. */
	lighten() {
		if (this.light) return false;
		this.light = true;
		this.renderer.setPixelRatio(1);
		return true;
	}

	/** Where on the level of the water a point of the canvas is. It may be past the edge of the course. */
	pick(nx: number, ny: number): Vec | null {
		const ray = new Raycaster();
		ray.setFromCamera(new Vector2(nx, ny), this.camera);
		const p = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -0.1), new Vector3());
		return p && { x: p.x + WORLD.w / 2, y: p.z + WORLD.h / 2 };
	}

	setLean(x: number, y: number) {
		this.lean.tx = x;
		this.lean.ty = y;
	}

	setCursor(at: Vec | null) {
		this.cursor.visible = !!at;
		if (at) this.cursor.position.set(at.x - WORLD.w / 2, 0.3, at.y - WORLD.h / 2);
	}

	sync(buoys: Buoy[], goals: Vec[], now: number, doomed: Vec | null = null) {
		let fresh = 0;
		const drop = (group: Group) => this.sinking.push({ group, at: now });
		for (const [id, group] of this.buoys) {
			if (buoys.some((b) => b.id === id)) continue;
			this.buoys.delete(id);
			drop(group);
		}
		for (const b of buoys) {
			let group = this.buoys.get(b.id);
			if (!group) {
				group = this.buildBuoy(b.colour);
				group.userData.born = now;
				this.buoys.set(b.id, group);
				this.scene.add(group);
				this.splash(b.x - WORLD.w / 2, b.y - WORLD.h / 2, now, 7);
				// A whole new course makes one sound, not a dozen.
				if (buoys.length === this.buoys.size && fresh === 0) this.sound.play('plop', 0.8);
				fresh++;
			}
			group.position.set(b.x - WORLD.w / 2, 0, b.y - WORLD.h / 2);
			group.userData.out = b === doomed;
		}
		while (this.flags.length > goals.length) drop(this.flags.pop()!);
		while (this.flags.length < goals.length) {
			const flag = this.buildFlag(this.flags.length + 1);
			flag.userData.born = now;
			this.flags.push(flag);
			this.scene.add(flag);
		}
		goals.forEach((g, i) => {
			this.flags[i].position.set(g.x - WORLD.w / 2, 0, g.y - WORLD.h / 2);
			this.flags[i].userData.out = g === doomed;
		});
	}

	private place(mesh: InstancedMesh, i: number, at: Vector3, scale: number) {
		this.helper.position.copy(at);
		this.helper.scale.setScalar(Math.max(0.0001, scale));
		this.helper.updateMatrix();
		mesh.setMatrixAt(i, this.helper.matrix);
	}

	private splash(x: number, z: number, now: number, count: number) {
		for (let i = 0; i < count; i++) {
			const a = Math.random() * Math.PI * 2;
			const out = 0.8 + Math.random() * 1.2;
			this.bitList.push({
				at: new Vector3(x + Math.cos(a) * 0.35, 0.2, z + Math.sin(a) * 0.35),
				v: new Vector3(Math.cos(a) * out, 2.4 + Math.random() * 1.7, Math.sin(a) * out),
				size: 0.7 + Math.random() * 0.8,
				born: now,
				life: 700,
				colour: CONFETTI[3]
			});
		}
	}

	/** Water flies up where something hit the boat. */
	knock(at: Vec, now: number) {
		if (now - this.lastKnock < 400) return;
		this.lastKnock = now;
		this.sound.play('bonk', 0.9);
		this.sound.play('grumble', 0.6, 1, 1.5, 0.2);
		this.sound.play('steam', 0.2, 1, 1.5, 0.3);
		this.splash(at.x - WORLD.w / 2, at.y - WORLD.h / 2, now, 14);
	}

	private celebrate(at: Vector3, now: number, last: boolean) {
		for (let i = 0; i < (last ? 150 : 46); i++) {
			const a = Math.random() * Math.PI * 2;
			const out = 1 + Math.random() * 3.2;
			this.bitList.push({
				at: at.clone().setY(1),
				v: new Vector3(Math.cos(a) * out, 5 + Math.random() * 5, Math.sin(a) * out),
				size: 0.9 + Math.random() * 0.9,
				born: now,
				life: 1500,
				colour: CONFETTI[i % 5]
			});
		}
	}

	/** Draws one frame. Returns what the boat's camera recognises, in fractions of its picture. */
	draw(boat: Boat, buoys: Buoy[], goals: Vec[], held: Vec | null, now: number, dt: number): Box[] {
		const ox = -WORLD.w / 2;
		const oz = -WORLD.h / 2;
		const t = now / 1000;
		const active = !boat.broken && (boat.state === 'sailing' || boat.state === 'blocked');
		const wet: { at: Vector3; r: number; amount: number }[] = [];

		for (const [id, group] of this.buoys) {
			const { body, note, born, out } = group.userData;
			const { x, z } = group.position;
			const size = spring((now - born) / 700) * (out ? 0.5 : 1);
			const full = size * BUOY;
			// Over the bin it hangs in the air and shivers.
			group.position.y = out ? 0.7 : wave(x, z, t) - 0.02;
			body.rotation.set(
				Math.sin(t * 1.7 + x) * 0.13,
				0,
				out ? Math.sin(t * 34) * 0.12 : Math.cos(t * 1.4 + z) * 0.13
			);
			const known = boat.known.get(id);
			const says = !known ? 0 : known.colour ? 2 : 1;
			if (says !== group.userData.says) {
				group.userData.says = says;
				group.userData.said = now;
				if (says) this.sound.play('blip', 0.35, says === 1 ? 1 : 1.35, 0.12);
				if (says) (note as Sprite).material.map = this.signs[says === 1 ? '?' : '!'];
			}
			const since = now - group.userData.said;
			// It jumps a little when it is noticed.
			const hop = says && since < 420 ? Math.sin((since / 420) * Math.PI) : 0;
			body.scale.set(full * (1 - hop * 0.12), full * (1 + hop * 0.24), full * (1 - hop * 0.12));
			group.position.y += hop * 0.3;
			const shown =
				says === 1 ? 1 : says === 2 ? Math.min(1, Math.max(0, (1100 - since) / 200)) : 0;
			(note as Sprite).scale.setScalar(Math.max(0.0001, 1.15 * shown * spring(since / 500)));
			(note as Sprite).position.y = 1.78 + Math.sin(t * 3 + x) * 0.07;
			if (!out) wet.push({ at: group.position, r: 0.56 * BUOY, amount: Math.min(1, size) });
		}

		if (boat.target > this.lastTarget && this.flags[this.lastTarget]) {
			const last = boat.target >= this.flags.length;
			this.celebrate(this.flags[this.lastTarget].position, now, last);
			this.sound.play(last ? 'fanfare' : 'chime', 0.6);
		}
		this.lastTarget = boat.target;
		this.flags.forEach((f, i) => {
			const done = active ? i < boat.target : boat.state === 'done';
			const goal = done ? 0.6 : i === boat.target && active ? 1.12 + Math.sin(t * 5) * 0.08 : 1;
			f.scale.setScalar(
				Math.max(0.0001, spring((now - f.userData.born) / 700) * goal * (f.userData.out ? 0.5 : 1))
			);
			f.position.y = f.userData.out ? 0.7 : 0.32 + wave(f.position.x, f.position.z, t);
		});
		this.sinking = this.sinking.filter(({ group, at }) => {
			const a = (now - at) / 260;
			group.rotation.y += dt * 14;
			group.scale.setScalar(Math.max(0.0001, 1 - a * a));
			if (a < 1) return true;
			this.scene.remove(group);
			return false;
		});

		this.float(boat, t, dt, now);
		wet.push({ at: this.boat.position, r: 0.47, amount: 0.9 });
		this.ducks.update(
			t,
			dt,
			{ x: this.boat.position.x, z: this.boat.position.z, speed: boat.speed },
			buoys.map((b) => ({ x: b.x + ox, z: b.y + oz })),
			(x, z, count) => {
				this.splash(x, z, now, count);
				const landing = count > 6;
				this.sound.play('splash', landing ? 0.22 : 0.12, 1.5, 0.15);
				if (!landing) this.sound.play('flap', 0.4);
				if (!landing && Math.random() < 0.6) this.sound.play('quack', 0.4, 1, 0.5);
			},
			held && { x: held.x + ox, z: held.y + oz }
		);
		const crossDucks = this.ducks.cross();
		if (crossDucks > this.crossDucks) this.sound.play('angry', 0.7);
		this.crossDucks = crossDucks;
		this.sound.hum(boat.speed);
		for (const d of this.ducks.spots()) {
			if (d.y < 0.75) wet.push({ at: new Vector3(d.x, 0, d.z), r: d.r * 0.8, amount: 0.75 });
		}
		// Now and then, for people who stay.
		this.nextNessie -= dt;
		if (this.nextNessie < 0 && this.nessie.rise(t)) this.nextNessie = 400 + Math.random() * 400;
		this.nessie.update(t);
		if (this.nessie.group.visible) this.egg('nessie');
		this.water.update(t, wet);
		this.scan(boat, buoys, now, dt, active);

		const c = Math.cos(boat.heading);
		const s = Math.sin(boat.heading);
		const bx = this.boat.position.x;
		const bz = this.boat.position.z;
		if (boat.speed > 0.5 && now - this.lastFoam > 80) {
			this.lastFoam = now;
			for (const side of [-0.34, 0.34]) {
				this.foamList.push({ x: bx - c * 0.54 - s * side, z: bz - s * 0.54 + c * side, born: now });
				if (Math.random() < 0.75) {
					const push = 0.5 + Math.random() * 0.8;
					this.bitList.push({
						at: new Vector3(bx + c * 0.52 - s * side, 0.18, bz + s * 0.52 + c * side),
						v: new Vector3(
							c * 1.4 - s * side * push * 1.4,
							1.2 + Math.random() * boat.speed * 0.7,
							s * 1.4 + c * side * push
						),
						size: 0.4 + Math.random() * 0.5,
						born: now,
						life: 520,
						colour: CONFETTI[3]
					});
				}
			}
		}
		this.foamList = this.foamList.filter((f) => now - f.born < 2000).slice(-110);
		this.foamList.forEach((f, i) => {
			const a = (now - f.born) / 2000;
			const at = new Vector3(f.x, wave(f.x, f.z, t) + 0.05, f.z);
			this.place(this.foam, i, at, Math.sin(Math.min(1, a * 1.08 + 0.08) * Math.PI) * 0.75);
		});
		this.show(this.foam, this.foamList.length);

		this.bitList = this.bitList.filter((b) => now - b.born < b.life).slice(-260);
		this.bitList.forEach((b, i) => {
			b.v.y += (b.steam ? 1.5 : -11) * dt;
			b.at.addScaledVector(b.v, dt);
			this.place(this.bits, i, b.at, b.size * (1 - ((now - b.born) / b.life) ** 3));
			this.bits.setColorAt(i, b.colour);
		});
		if (this.bits.instanceColor) this.bits.instanceColor.needsUpdate = true;
		this.show(this.bits, this.bitList.length);

		const dots = boat.route.filter((_, i) => i % 3 === 0).slice(0, 160);
		dots.forEach((p, i) => {
			const x = p.x + ox;
			const z = p.y + oz;
			this.place(
				this.plan,
				i,
				new Vector3(x, wave(x, z, t) + 0.3, z),
				1 + Math.sin(t * 7 - i * 0.8) * 0.3
			);
		});
		this.show(this.plan, dots.length);

		// The two small pictures take turns, which nobody can see and saves a lot of drawing.
		if (this.frame % 3 === 0) this.map.draw(boat, buoys, goals, this.facing, t);
		const turn = this.frame++ % (this.light ? 4 : 2);
		if (turn === 0) this.boxes = this.look(boat, buoys);
		else if (turn === (this.light ? 2 : 1)) this.measure(t);
		this.lean.x += (this.lean.tx - this.lean.x) * 0.06;
		this.lean.y += (this.lean.ty - this.lean.y) * 0.06;
		this.camera.position.copy(this.base).applyAxisAngle(new Vector3(0, 1, 0), this.lean.x * -0.13);
		this.camera.position.y += this.lean.y * 1.6;
		this.camera.lookAt(0, 0, 0);
		this.renderer.setScissorTest(false);
		this.renderer.setViewport(0, 0, this.size.w, this.size.h);
		this.renderer.setClearColor(0, 0);
		this.renderer.clear();
		pen.size.value.set(this.size.w, this.size.h);
		pen.width.value = Math.min(2.4, Math.max(1.5, this.size.w / 460));
		this.renderer.render(this.scene, this.camera);
		return this.boxes;
	}

	private show(mesh: InstancedMesh, count: number) {
		mesh.count = count;
		mesh.instanceMatrix.needsUpdate = true;
	}

	/** Rides the waves, digs in when it speeds up and leans into its turns. */
	private float(boat: Boat, t: number, dt: number, now: number) {
		const x = boat.x - WORLD.w / 2;
		const z = boat.y - WORLD.h / 2;
		const c = Math.cos(boat.heading);
		const s = Math.sin(boat.heading);
		const at = (f: number, r: number) => wave(x + c * f - s * r, z + s * f + c * r, t);
		const turning = Math.atan2(
			Math.sin(boat.heading - this.lastHeading),
			Math.cos(boat.heading - this.lastHeading)
		);
		this.lastHeading = boat.heading;
		const ease = 1 - Math.exp(-dt * 6);
		const nose =
			Math.atan2(at(0.7, 0) - at(-0.7, 0), 1.4) * 1.25 +
			boat.speed * 0.055 +
			Math.sin(t * 9) * boat.speed * 0.008;
		const tilt = Math.atan2(at(0, 0.55) - at(0, -0.55), 1.1) + (dt ? (turning / dt) * 0.13 : 0);
		const dance = boat.anger ? this.fume(boat, now) : this.dance(boat, now);
		if (!boat.anger && now - this.hopFrom < 600)
			dance.up += Math.sin(((now - this.hopFrom) / 600) * Math.PI) * 0.55;
		this.shatter(boat, t, now);
		const asleep = this.doze(boat, t, now);
		this.scowl(boat, now);
		if (dance.lands) {
			this.splash(x, z, now, 12);
			this.sound.play('splash', 0.35, 1.25);
		}
		this.facing = boat.heading + dance.spin;
		this.pitch += (nose - this.pitch) * ease;
		this.roll += (Math.max(-0.4, Math.min(0.4, tilt)) - this.roll) * ease;
		this.boat.position.set(
			x,
			(at(0.6, 0) + at(-0.6, 0)) / 2 + 0.04 + boat.speed * 0.03 + dance.up,
			z
		);
		this.boat.quaternion
			.setFromAxisAngle(new Vector3(0, 1, 0), -boat.heading - dance.spin)
			.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), this.pitch + dance.nod))
			.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -this.roll - dance.sway));
		// It blinks now and then.
		const blink = asleep || now % 3400 < 130 ? 0.15 : 1;
		for (const e of this.eyes) e.scale.y = blink;
	}

	/** Stamps on the spot, rattles, and shakes it off at the end. */
	private fume(boat: Boat, now: number) {
		const a = TEMPER - boat.anger;
		const calm = Math.min(1, boat.anger / 0.7);
		const stamp = a > 0.35 && boat.anger > 0.7 ? Math.abs(Math.sin((a - 0.35) * 10)) : 0;
		if (now - this.lastSteam > 70 && a > 0.25 && boat.anger > 0.5) {
			this.lastSteam = now;
			const { x, y, z } = this.boat.position;
			for (const side of [-1, 1]) {
				const out = boat.heading + (side * Math.PI) / 2;
				this.bitList.push({
					at: new Vector3(x + Math.cos(out) * 0.3, y + 0.75, z + Math.sin(out) * 0.3),
					v: new Vector3(Math.cos(out) * 1.5, 1.3 + Math.random(), Math.sin(out) * 1.5),
					size: 1 + Math.random() * 0.8,
					born: now,
					life: 620,
					colour: WHITE,
					steam: true
				});
			}
		}
		return {
			spin: Math.sin(a * 34) * (boat.anger < 0.7 ? 0.32 * calm : 0.05),
			sway: Math.sin(a * 41) * 0.07 * calm,
			nod: -stamp * 0.2 - Math.max(0, 1 - a * 4) * 0.35,
			up: stamp * 0.28,
			lands: false
		};
	}

	/** Bursts, bobs about in pieces, and pulls itself together. */
	private shatter(boat: Boat, t: number, now: number) {
		const { x, z } = this.boat.position;
		if (boat.broken && !this.wasBroken) {
			this.splash(x, z, now, 40);
			this.egg('broken');
			this.sound.play('bin', 1, 0.8);
			this.sound.play('bonk', 1, 0.7);
			this.sound.play('splash', 0.6, 1, 0.08, 0.35);
		}
		if (!boat.broken && this.wasBroken) {
			this.splash(x, z, now, 12);
			this.sound.play('pop', 0.8);
			this.hopFrom = now;
		}
		if (!boat.broken && !this.wasBroken) return;
		this.wasBroken = boat.broken;
		const a = BREAK - boat.broken;
		const smooth = (v: number) => v * v * (3 - 2 * v);
		this.pieces.forEach(({ mesh, home, to, turn }, i) => {
			const out = Math.min(1, a / 0.7);
			// They come back one after the other.
			const back = smooth(Math.min(1, Math.max(0, (a - 3.6 - i * 0.11) / 0.6)));
			const far = boat.broken ? (1 - (1 - out) ** 2) * (1 - back) : 0;
			mesh.position.lerpVectors(home, to, far);
			mesh.position.y +=
				Math.sin(out * Math.PI) * 2.2 * (1 - back) +
				Math.sin(back * Math.PI) * 0.9 +
				Math.sin(t * 2.4 + i) * 0.09 * far;
			// The laser keeps turning by itself.
			mesh.rotation.x = turn.x * far;
			if (mesh !== this.lidar) mesh.rotation.y = turn.y * far;
			mesh.rotation.z = turn.z * far;
		});
	}

	/** Nobody has touched anything for a while, so it has a nap. */
	private doze(boat: Boat, t: number, now: number) {
		this.stirred ||= now;
		const asleep = boat.state === 'waiting' && !boat.broken && now - this.stirred > 40000;
		if (asleep) this.egg('nap');
		const { x, y, z } = this.boat.position;
		this.snores.forEach((s, i) => {
			const a = (t * 0.32 + i / 3) % 1;
			s.visible = asleep;
			s.position.set(x + 0.4 + a * 0.8 + Math.sin(t * 2 + i) * 0.1, y + 1 + a * 1.9, z);
			s.scale.setScalar((0.35 + a * 0.6) * Math.min(1, (1 - a) * 4));
		});
		return asleep;
	}

	private eggs = new Set<string>();

	private egg(id: string) {
		if (this.eggs.has(id)) return;
		this.eggs.add(id);
		window.dispatchEvent(new CustomEvent('egg', { detail: id }));
	}

	/** Somebody is there. */
	stir() {
		this.stirred = performance.now();
	}

	/** Returns true if there was something alive at this place. */
	poke(at: Vec, boat: Boat) {
		const now = performance.now();
		if (this.ducks.poke({ x: at.x - WORLD.w / 2, z: at.y - WORLD.h / 2 })) {
			this.sound.play('quack', 0.6);
			return true;
		}
		if (Math.hypot(at.x - boat.x, at.y - boat.y) > 0.9 || boat.broken) return false;
		if (now - this.hopFrom > 600) {
			this.hopFrom = now;
			this.egg('poke');
			this.sound.play('pop', 0.6, 0.7);
		}
		return true;
	}

	surface() {
		return this.nessie.rise(performance.now() / 1000);
	}

	/** Brows down, red in the face. */
	private scowl(boat: Boat, now: number) {
		if (!boat.anger) this.rageFrom = 0;
		else this.rageFrom ||= now;
		const since = (now - this.rageFrom) / 420;
		const mood = boat.anger ? spring(since) * Math.min(1, boat.anger / 0.4) : 0;
		for (const b of this.brows) {
			b.visible = mood > 0.02;
			b.scale.setScalar(Math.max(0.001, mood));
			b.rotation.z = -0.55 * mood;
		}
		const red = Math.min(1, mood) * (0.3 + Math.sin(now / 60) * 0.06);
		for (const m of this.paint) m.emissive.setRGB(red, 0, 0);
		this.rage.scale.setScalar(Math.max(0.001, mood * (1.5 + Math.sin(now / 70) * 0.12)));
	}

	/** Two spins, a wiggle and a couple of hops, for getting everywhere it was asked to go. */
	private dance(boat: Boat, now: number) {
		const none = { spin: 0, sway: 0, nod: 0, up: 0, lands: false };
		if (boat.state !== 'done') {
			this.danceFrom = 0;
			return none;
		}
		const before = this.danceFrom ? (this.danceAt - this.danceFrom) / 1000 : 0;
		this.danceFrom ||= now;
		this.danceAt = now;
		const a = (now - this.danceFrom) / 1000;
		if (a > 4.4) return none;
		const part = (from: number, to: number) => Math.min(1, Math.max(0, (a - from) / (to - from)));
		const turn = part(0.1, 1.5);
		const back = part(2.7, 3.7);
		const smooth = (v: number) => v * v * (3 - 2 * v);
		const wiggle = Math.sin(part(1.4, 2.8) * Math.PI);
		const hops = [0.1, 0.85, 1.6, 2.7, 3.35];
		let up = 0;
		let lands = false;
		for (const from of hops) {
			const h = part(from, from + 0.6);
			up = Math.max(up, Math.sin(h * Math.PI) * 0.75);
			if (before < from + 0.6 && a >= from + 0.6) lands = true;
		}
		return {
			spin: (smooth(turn) * 2 - smooth(back)) * Math.PI * 2,
			sway: Math.sin(a * 15) * 0.42 * wiggle,
			nod: Math.sin(a * 11) * 0.16 * (1 - part(3.7, 4.4)),
			up,
			lands
		};
	}

	/** LiDAR goes round and round, and lights up whatever it touches. */
	private scan(boat: Boat, buoys: Buoy[], now: number, dt: number, active: boolean) {
		const before = this.angle;
		this.angle += dt * 5.2;
		const { x, z } = this.boat.position;
		this.lidar.rotation.y = -this.angle + boat.heading;
		this.sweep.visible = this.cone.visible = active;
		this.sweep.position.set(x, 0.5, z);
		this.sweep.rotation.y = -this.angle;
		this.cone.position.set(x, 0.46, z);
		this.cone.rotation.y = -boat.heading;
		if (active) {
			this.fan(this.sweep, boat, this.angle, 0, 0.42, buoys, LIDAR_RANGE);
			this.sweep.children[0].scale.x = Math.max(
				0.01,
				castRay(boat, this.angle, buoys, LIDAR_RANGE)
			);
			this.fan(this.cone, boat, boat.heading, -CAMERA_FOV / 2, CAMERA_FOV, buoys, CAMERA_RANGE);
			const full = 2 * Math.PI;
			for (const b of buoys) {
				if (Math.hypot(b.x - boat.x, b.y - boat.y) > LIDAR_RANGE) continue;
				const dir = Math.atan2(b.y - boat.y, b.x - boat.x);
				if ((((dir - before) % full) + full) % full > this.angle - before) continue;
				const round = b.colour === 'yellow';
				for (let i = 0; i < 12; i++) {
					const a = dir + Math.PI + (Math.random() - 0.5) * 2.3;
					const r = (round ? 0.6 : 0.42) * BUOY;
					const y = (round ? 0.15 + Math.random() * 0.6 : 0.3 + Math.random() * 1.1) * BUOY;
					const at = new Vector3(
						b.x - WORLD.w / 2 + Math.cos(a) * r,
						y,
						b.y - WORLD.h / 2 + Math.sin(a) * r
					);
					// Only the side that faces the boat, and nothing behind another buoy.
					const px = at.x + WORLD.w / 2;
					const py = at.z + WORLD.h / 2;
					const away = Math.hypot(px - boat.x, py - boat.y);
					const bearing = Math.atan2(py - boat.y, px - boat.x);
					const others = buoys.filter((o) => o !== b);
					if (castRay(boat, bearing, others, away) < away) continue;
					this.hitList.push({ at, born: now });
				}
			}
		}
		this.hitList = this.hitList.filter((h) => now - h.born < 850).slice(-300);
		this.hitList.forEach((h, i) => this.place(this.hits, i, h.at, 1 - (now - h.born) / 850));
		this.show(this.hits, this.hitList.length);
	}

	/** Cuts a sector to what can be seen, so that everything casts a shadow in it. */
	private fan(
		mesh: Mesh,
		from: Vec,
		bearing: number,
		start: number,
		width: number,
		buoys: Buoy[],
		range: number
	) {
		const at = mesh.geometry.getAttribute('position');
		const last = at.count - 2;
		for (let i = 0; i <= last; i++) {
			const a = start + (i / last) * width;
			const r = castRay(from, bearing - a, buoys, range);
			at.setXYZ(i + 1, Math.cos(a) * r, 0, -Math.sin(a) * r);
		}
		at.needsUpdate = true;
	}

	/** Points the boat's camera and clears a corner of the canvas to draw a small picture in. */
	private aim(background: string) {
		const { small, eye, renderer } = this;
		const ratio = renderer.getPixelRatio();
		const w = Math.min(small.canvas.width / ratio, this.size.w);
		const h = (w * small.canvas.height) / small.canvas.width;
		// Held level like a camera on a gimbal, with just a little of the rocking left in.
		const c = Math.cos(this.facing);
		const s = Math.sin(this.facing);
		const { x: ex, y: ey, z: ez } = this.boat.position;
		eye.position.set(ex + c * 0.6, ey * 0.5 + 0.8, ez + s * 0.6);
		eye.lookAt(ex + c * 7, 0.42 + this.pitch * 1.1, ez + s * 7);
		// The lens is described by its width, three.js wants the height.
		eye.aspect = w / h;
		eye.fov = (2 * Math.atan(Math.tan(CAMERA_FOV / 2) / eye.aspect) * 180) / Math.PI;
		eye.updateProjectionMatrix();
		eye.updateMatrixWorld();
		renderer.setScissorTest(true);
		renderer.setScissor(0, 0, w, h);
		renderer.setViewport(0, 0, w, h);
		renderer.setClearColor(background, 1);
		renderer.clear();
		return { w: w * ratio, h: h * ratio };
	}

	private measure(t: number) {
		const { w, h } = this.aim('#0b1417');
		this.cloud.measure(this.renderer, this.scene, this.eye);
		const beam = this.sweep.visible ? this.angle : null;
		this.cloud.draw(this.renderer, this.boat.position, this.facing, beam, t, w);
		this.copy(this.depth, w, h);
	}

	/** Renders the scene from the boat's own camera and copies it into the small picture. */
	private look(boat: Boat, buoys: Buoy[]): Box[] {
		const { eye } = this;
		const { w, h } = this.aim('#d9f1fa');
		pen.size.value.set(this.small.canvas.width, this.small.canvas.height);
		pen.width.value = 3.6;
		this.renderer.render(this.scene, eye);
		this.copy(this.small, w, h);

		return buoys.flatMap((b) => {
			const group = this.buoys.get(b.id);
			if (!group || !boat.known.get(b.id)?.colour || !boat.canSee(b, buoys, this.facing)) return [];
			const high = (b.colour === 'yellow' ? 0.9 : 1.55) * BUOY;
			const xs: number[] = [];
			const ys: number[] = [];
			for (const dx of [-0.42, 0.42])
				for (const dz of [-0.42, 0.42])
					for (const y of [-0.05, high]) {
						const p = new Vector3(
							group.position.x + dx,
							group.position.y + y,
							group.position.z + dz
						);
						if (p.clone().applyMatrix4(eye.matrixWorldInverse).z > -0.5) return [];
						p.project(eye);
						xs.push((p.x + 1) / 2);
						ys.push((1 - p.y) / 2);
					}
			const x = Math.min(...xs);
			const y = Math.min(...ys);
			// Half out of the picture is no detection.
			if (x < -0.12 || y < -0.25 || Math.max(...xs) > 1.12) return [];
			const metres = Math.hypot(b.x - boat.x, b.y - boat.y);
			return [
				{ id: b.id, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, colour: b.colour, metres }
			];
		});
	}

	/** Copies the bottom left corner of the canvas into one of the small pictures. */
	private copy(to: CanvasRenderingContext2D, w: number, h: number) {
		const from = this.renderer.domElement;
		const { width, height } = to.canvas;
		to.drawImage(from, 0, from.height - h, w, h, 0, 0, width, height);
	}

	destroy() {
		this.cloud.destroy();
		this.scene.traverse((o) => {
			const mesh = o as Mesh;
			mesh.geometry?.dispose();
			for (const m of [mesh.material].flat()) m?.dispose();
		});
		this.renderer.dispose();
	}
}
