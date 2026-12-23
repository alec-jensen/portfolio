/** Draws the Beacon town in the same comic style as the boat course. What happens in it is decided in beacon.ts. */
import {
	AmbientLight,
	BackSide,
	BasicShadowMap,
	BoxGeometry,
	CanvasTexture,
	CircleGeometry,
	Color,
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
	PlaneGeometry,
	Raycaster,
	RingGeometry,
	SRGBColorSpace,
	Scene,
	ShaderMaterial,
	SphereGeometry,
	Sprite,
	TorusGeometry,
	SpriteMaterial,
	Vector2,
	Vector3,
	WebGLRenderer,
	type BufferGeometry,
	type Material
} from 'three';
import {
	BLOCK,
	CRASH,
	LEAVES,
	OPENS,
	RANGE,
	Town,
	dice,
	smooth,
	type Person,
	type Spot,
	type Tower
} from './beacon';
import { boatModel } from './boat';
import {
	block,
	box,
	car,
	engine,
	make,
	mast,
	shutter,
	flash,
	gloom,
	spots,
	withSignal
} from './city';
import { Ducks } from './ducks';
import { Body } from './folk';
import { INK, Parts, outline, pen, toon } from './ink';

/** From the town's units to the ones it is drawn in. */
const U = 1 / 30;
const B = BLOCK * U;
/** Half the width of the road itself, without the pavement. */
const LANE = 0.62;
const CURB = 0.1;
const RED = '#f0503a';
const GREEN = '#46b57a';
const AMBER = '#ffb52e';
const CREAM = '#fff3e2';
const INKY = '#16252b';

const flat = <T extends CircleGeometry | RingGeometry | PlaneGeometry>(g: T) =>
	g.rotateX(-Math.PI / 2) as T;
const paint = (color: string, opacity = 1) =>
	new MeshBasicMaterial({
		color,
		transparent: opacity < 1,
		opacity,
		side: DoubleSide,
		depthWrite: opacity === 1
	});

/** Something that the tornado dropped. */
interface Bit {
	from: Vector3;
	to: Vector3;
	size: Vector3;
	turn: number;
	born: number;
	colour: string;
}

interface Label {
	sprite: Sprite;
	wide: number;
	high: number;
}

export class TownView {
	/** What's under the cursor. */
	near: Person | Tower | null = null;
	private renderer: WebGLRenderer;
	private scene = new Scene();
	private camera = new PerspectiveCamera(26, 1, 1, 220);
	private bodies = new Map<Person, { body: Body; yaw: number; y: number }>();
	private masts = new Map<Tower, { group: Group; lamp: Mesh<SphereGeometry, MeshBasicMaterial> }>();
	private truck = new Group();
	private door = new Group();
	private storm: Group;
	private rain: InstancedMesh;
	private drops: InstancedMesh;
	private gusts: InstancedMesh;
	private bolt = { next: 0, at: -9 };
	private litter: InstancedMesh;
	private litterRims: InstancedMesh;
	private scuffs: InstancedMesh;
	private mess: Bit[] = [];
	private marks: Vector3[] = [];
	private swept: Vector3 | null = null;
	private lights: MeshBasicMaterial[] = [];
	private home = new Vector3();
	private glows: Mesh<CircleGeometry, MeshBasicMaterial>[] = [];
	private rings: { mesh: Mesh<RingGeometry, MeshBasicMaterial>; at: Spot | null; t: number }[] = [];
	private halos: InstancedMesh;
	private shades: InstancedMesh;
	private balls: InstancedMesh;
	private rims: InstancedMesh;
	private walks: InstancedMesh;
	private walkRims: InstancedMesh;
	private hops: InstancedMesh;
	private hopRims: InstancedMesh;
	private puffs: InstancedMesh;
	private waves: { mesh: Mesh<RingGeometry, MeshBasicMaterial>; late: number }[] = [];
	private labels: Record<string, Label> = {};
	private river: ShaderMaterial | null = null;
	private boat: Group | null = null;
	private eyes: Mesh[] = [];
	private lidar: Mesh | null = null;
	/** The middle of the water that the boat has to itself. */
	private pool = { x: 0, z: 0 };
	private flyers = Array.from({ length: 5 }, (_, i) => ({
		x: i * 0.9 - 2,
		z: (i % 2) - 1,
		heading: i * 0.3,
		turn: 0,
		fear: 0,
		beat: i * 1.3
	}));
	private ducks = new Ducks((colour) => withSignal(toon(colour), true));
	private helper = new Object3D();
	private tint = new Color();
	private dirty = 2;
	private box = { w: 1, h: 1 };
	private ids = 0;

	constructor(
		canvas: HTMLCanvasElement,
		private town: Town,
		seed: number
	) {
		this.renderer = new WebGLRenderer({ canvas, antialias: true, stencil: true });
		this.renderer.shadowMap.enabled = true;
		this.renderer.shadowMap.type = BasicShadowMap;
		this.renderer.shadowMap.autoUpdate = false;
		const { scene } = this;
		scene.background = new Color('#122a35');
		scene.add(new AmbientLight('#dff1ff', 1.45));
		const sun = new DirectionalLight('#fff4e0', 2.4);
		sun.position.set(-14, 26, 13);
		sun.castShadow = true;
		const fine = this.renderer.capabilities.maxTextureSize >= 8192 && canvas.clientWidth > 700;
		sun.shadow.mapSize.setScalar(fine ? 4096 : 2048);
		const wide = Math.max(town.w, town.h) * U * 0.5 + B * 1.6;
		Object.assign(sun.shadow.camera, {
			left: -wide,
			right: wide,
			top: wide,
			bottom: -wide,
			near: 1,
			far: 90
		});
		sun.shadow.bias = -0.002;
		sun.shadow.normalBias = 0.03;
		scene.add(sun);
		this.camera.layers.enable(INK);

		this.ground(seed);
		for (const t of town.towers) {
			const group = new Group();
			const mesh = make(mast());
			group.add(mesh);
			outline(group, this.id());
			const lamp = new Mesh(
				new SphereGeometry(0.13, 14, 10),
				new MeshBasicMaterial({ color: RED })
			);
			lamp.position.y = 4.6;
			group.add(lamp);
			scene.add(group);
			this.masts.set(t, { group, lamp });
		}
		for (const p of town.people) {
			const body = new Body(p.id, this.id());
			scene.add(body.group);
			this.bodies.set(p, { body, yaw: (p.id % 7) - 3, y: CURB });
		}

		this.rain = this.copies(new BoxGeometry(0.03, 1.15, 0.03), paint('#d5ecf5', 0.62), 700);
		this.drops = this.copies(flat(new RingGeometry(0.7, 1, 14)), paint('#d5ecf5', 0.6), 90);
		this.gusts = this.copies(new BoxGeometry(1, 0.05, 0.05), paint('#f2fafc', 0.7), 26);
		this.litter = this.copies(new BoxGeometry(1, 1, 1), withSignal(toon('#ffffff')), 260);
		this.litterRims = this.copies(
			new BoxGeometry(1, 1, 1),
			new MeshBasicMaterial({ color: INKY, side: BackSide }),
			260
		);
		this.scuffs = this.copies(flat(new CircleGeometry(1, 18)), paint('#1a2a30', 0.17), 90);
		this.storm = this.twister();
		scene.add(this.storm);
		this.truck.add(make(engine(), false, true));
		outline(this.truck, this.id());
		for (const [z, colour] of [
			[-0.17, '#3f9bff'],
			[0.17, RED]
		] as const) {
			const m = new MeshBasicMaterial({ color: colour });
			const bulb = new Mesh(new BoxGeometry(0.16, 0.13, 0.24), m);
			bulb.position.set(0.72, 0.98, z);
			const glow = new Mesh(flat(new CircleGeometry(1.5, 32)), paint(colour, 0.25));
			glow.position.set(0.5, 0.03, z * 3);
			this.truck.add(bulb, glow);
			this.lights.push(m);
			this.glows.push(glow);
		}
		scene.add(this.truck);
		// Hangs from the top of the doorway, so that it can roll up.
		this.door.add(make(shutter(new Parts(), 0, -1.12, 0), false));
		outline(this.door, this.id());
		this.door.position.copy(this.at(town.house)).add(new Vector3(-0.015, CURB + 1.12, 1.17));
		scene.add(this.door);
		this.sign();

		for (let i = 0; i < 16; i++) {
			const mesh = new Mesh(flat(new RingGeometry(0.965, 1, 72)), paint(RED, 0.8));
			mesh.visible = false;
			scene.add(mesh);
			this.rings.push({ mesh, at: null, t: 1 });
		}
		for (const late of [0, 0.4]) {
			const mesh = new Mesh(new RingGeometry(0.93, 1, 48), paint(GREEN, 0.9));
			mesh.visible = false;
			scene.add(mesh);
			this.waves.push({ mesh, late });
		}
		scene.add(this.ducks.group);
		outline(this.ducks.group, this.id());
		const many = town.people.length;
		this.shades = this.copies(flat(new CircleGeometry(0.27, 20)), paint('#04121a', 0.34), many + 6);
		this.halos = this.copies(flat(new RingGeometry(0.42, 0.56, 36)), paint('#ffffff', 0.95), many);
		const small = new SphereGeometry(1, 14, 10);
		const ink = () => new MeshBasicMaterial({ color: INKY, side: BackSide });
		this.balls = this.copies(small, paint(RED), 40);
		this.rims = this.copies(small, ink(), 40);
		this.walks = this.copies(small, paint(AMBER), 900);
		this.walkRims = this.copies(small, ink(), 900);
		this.hops = this.copies(small, paint(CREAM), 400);
		this.hopRims = this.copies(small, ink(), 400);
		this.puffs = this.copies(small, paint('#d9e4e6', 0.85), 60);

		for (const [text, back, front] of [
			['!', RED, '#ffffff'],
			['SOS', RED, '#ffffff'],
			['They got it!', GREEN, INKY],
			['Help is here', GREEN, INKY]
		])
			this.labels[text] = this.label(text, back, front);
	}

	private id() {
		return (this.ids++ % 250) + 1;
	}

	private at = (p: Spot, y = 0) =>
		new Vector3((p.x - this.town.w / 2) * U, y, (p.y - this.town.h / 2) * U);

	private copies(g: BufferGeometry, m: Material, many: number) {
		const mesh = new InstancedMesh(g, m, many);
		mesh.instanceMatrix.setUsage(DynamicDrawUsage);
		mesh.frustumCulled = false;
		mesh.count = 0;
		this.scene.add(mesh);
		return mesh;
	}

	private put(mesh: InstancedMesh, at: Vector3, scale: number, colour?: string) {
		if (mesh.count >= mesh.instanceMatrix.count) return;
		this.helper.position.copy(at);
		this.helper.scale.setScalar(scale);
		this.helper.updateMatrix();
		mesh.setMatrixAt(mesh.count, this.helper.matrix);
		if (colour) mesh.setColorAt(mesh.count, this.tint.set(colour));
		mesh.count++;
	}

	/** Streets, blocks, a river and everything on them. */
	private ground(seed: number) {
		const { town, scene } = this;
		const { cols, rows } = town;
		const random = dice(seed);
		const wet = cols > 4 ? Math.floor(cols / 2) - 1 : -9;
		const x0 = -(cols * B) / 2;
		const z0 = -(rows * B) / 2;
		const road = (i: number) => (i + 0.5) * B;
		const bank = { from: x0 + road(wet) + LANE + 0.72, to: x0 + road(wet + 1) - LANE - 0.72 };
		const far = 90;

		const land = new Parts();
		const asphalt = '#8a98a0';
		if (wet > 0) {
			box(land, asphalt, (bank.from - far) / 2, -0.6, 0, bank.from + far, 0.6, far * 2);
			box(land, asphalt, (bank.to + far) / 2, -0.6, 0, far - bank.to, 0.6, far * 2);
			for (let j = -2; j <= rows + 1; j++)
				box(
					land,
					asphalt,
					(bank.from + bank.to) / 2,
					-0.24,
					z0 + road(j),
					bank.to - bank.from + 0.02,
					0.24,
					LANE * 2 + 1.5
				);
		} else box(land, asphalt, 0, -0.6, 0, far * 2, 0.6, far * 2);
		// Lines, and stripes to cross on.
		for (let i = -2; i <= cols + 1; i++)
			for (let j = -2; j <= rows + 1; j++) {
				const x = x0 + road(i);
				const z = z0 + road(j);
				for (let k = -2; k <= 2; k++)
					for (const side of [-1, 1]) {
						box(land, '#f6f3ea', x + k * 0.235, 0, z + side * (LANE + 0.24), 0.13, 0.012, 0.34);
						box(land, '#f6f3ea', x + side * (LANE + 0.24), 0, z + k * 0.235, 0.34, 0.012, 0.13);
					}
				for (let k = 0; k < 6; k++) {
					const along = LANE + 0.92 + k * 0.5;
					box(land, '#f6f3ea', x + along, 0, z, 0.27, 0.012, 0.055);
					box(land, '#f6f3ea', x, 0, z + along, 0.055, 0.012, 0.27);
				}
			}
		const mesh = make(land, false);
		scene.add(mesh);

		const s = B - LANE * 2;
		for (let j = -2; j <= rows; j++)
			for (let i = -2; i <= cols; i++) {
				const x = x0 + road(i) + B / 2;
				const z = z0 + road(j) + B / 2;
				if (i === wet) {
					this.quay(x, z, s, bank);
					continue;
				}
				const here = (t: Spot) => Math.hypot(t.x * U + x0 - x, t.y * U + z0 - z) < 0.2;
				const kind = here(town.house) ? 'house' : town.towers.some(here) ? 'tower' : 'any';
				for (const parts of block(x, z, s, random, kind)) {
					const mesh = make(parts);
					outline(mesh, this.id());
					scene.add(mesh);
				}
			}
		if (wet > 0) this.water(bank, z0, rows);
	}

	private quay(x: number, z: number, s: number, bank: { from: number; to: number }) {
		const p = new Parts();
		for (const side of [-1, 1]) {
			const edge = side < 0 ? bank.from : bank.to;
			const outer = x + (side * s) / 2;
			box(p, '#e9dfcd', (edge + outer) / 2, 0, z, Math.abs(outer - edge), CURB, s);
			box(p, '#c9bfae', edge, -0.5, z, 0.14, 0.72, s);
			for (let k = -2; k <= 2; k++) box(p, '#fff3e2', edge, 0.2, z + k * 0.85, 0.16, 0.16, 0.16);
			box(p, '#fff3e2', edge, 0.3, z, 0.07, 0.05, s);
		}
		// The rails of the bridge below.
		const mesh = make(p);
		outline(mesh, this.id());
		this.scene.add(mesh);
		const rail = new Parts();
		const middle = (bank.from + bank.to) / 2;
		const long = bank.to - bank.from;
		for (const side of [-1, 1]) {
			const at = z + B / 2 + side * (LANE + 0.7);
			box(rail, '#e9dfcd', middle, 0, z + B / 2 + side * (LANE + 0.36), long, CURB, 0.72);
			box(rail, '#fff3e2', middle, 0.34, at, long, 0.07, 0.09);
			for (let k = 0; k <= 6; k++)
				box(rail, '#fff3e2', bank.from + (long / 6) * k, 0.06, at, 0.12, 0.34, 0.12);
			box(rail, '#c9bfae', middle, -0.36, at, long, 0.4, 0.12);
		}
		const bridge = make(rail);
		outline(bridge, this.id());
		this.scene.add(bridge);
	}

	private water(bank: { from: number; to: number }, z0: number, rows: number) {
		const long = (rows + 5) * B;
		this.river = new ShaderMaterial({
			uniforms: { t: { value: 0 }, spots, gloom, flash },
			vertexShader: /* glsl */ `
				varying vec3 at;
				void main() {
					at = (modelMatrix * vec4(position, 1.0)).xyz;
					gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
				}`,
			// The same three blues and white crests as the sea in the boat course.
			fragmentShader: /* glsl */ `
				uniform float t;
				uniform vec3 spots[4];
				uniform float gloom;
				uniform float flash;
				varying vec3 at;
				float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
				float noise(vec2 p) {
					vec2 i = floor(p), f = fract(p);
					f = f * f * (3.0 - 2.0 * f);
					return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
				}
				float over(float edge, float v) { float w = fwidth(v) * 0.75 + 0.0001; return smoothstep(edge - w, edge + w, v); }
				void main() {
					vec2 p = at.xz;
					float wob = noise(p * 1.5 + vec2(0.0, -t * 0.4));
					float phase = p.y * 1.7 + sin(p.x * 1.3) * 0.8 - t * 1.1 + wob * 1.4;
					float lift = sin(phase);
					vec3 c = mix(vec3(0.14, 0.44, 0.585), vec3(0.235, 0.61, 0.745), over(-0.35, lift));
					c = mix(c, vec3(0.4, 0.76, 0.86), over(0.55, lift));
					float gaps = noise(vec2(p.x * 1.6, floor(phase / 6.2832) * 7.3));
					c = mix(c, vec3(0.965, 0.995, 1.0), over(0.955, lift) * over(0.5, gaps));
					float inside = -100.0;
					for (int i = 0; i < 4; i++) inside = max(inside, spots[i].z - distance(p, spots[i].xy));
					if (inside < 0.0) c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.45) * vec3(0.14, 0.27, 0.36);
					else c *= mix(vec3(1.0), vec3(0.4, 0.5, 0.6), gloom);
					c += vec3(0.3) * flash;
					if (abs(inside) < 0.07) c = vec3(1.0, 0.87, 0.7);
					gl_FragColor = vec4(c, 1.0);
					#include <colorspace_fragment>
				}`
		});
		const mesh = new Mesh(flat(new PlaneGeometry(bank.to - bank.from, long)), this.river);
		mesh.position.set((bank.from + bank.to) / 2, -0.3, z0 + (rows * B) / 2);
		this.scene.add(mesh);
		// A guest from the other demo, going round between two bridges.
		this.boat = new Group();
		const { eyes, lidar } = boatModel((parts, x = 0, y = 0, z = 0) => {
			const mesh = make(parts, false, true);
			mesh.position.set(x, y, z);
			this.boat!.add(mesh);
			return mesh;
		});
		this.eyes = eyes;
		this.lidar = lidar;
		this.boat.scale.setScalar(0.46);
		outline(this.boat, this.id());
		this.scene.add(this.boat);
		this.pool = { x: (bank.from + bank.to) / 2, z: z0 + B * 1.02 };
	}

	private label(text: string, back: string, front: string): Label {
		const c = document.createElement('canvas');
		const g = c.getContext('2d')!;
		const font = '850 74px "Google Sans Flex", sans-serif';
		g.font = font;
		const wide = Math.max(108, Math.ceil(g.measureText(text).width) + 76);
		c.width = wide + 16;
		c.height = 156;
		g.font = font;
		g.lineJoin = 'round';
		const shape = () => {
			const m = c.width / 2;
			g.beginPath();
			g.roundRect(8, 8, wide, 112, 44);
			g.moveTo(m - 20, 117);
			g.lineTo(m, 146);
			g.lineTo(m + 20, 117);
		};
		g.strokeStyle = INKY;
		g.lineWidth = 14;
		shape();
		g.stroke();
		g.fillStyle = back;
		g.fill();
		g.fillStyle = front;
		g.textAlign = 'center';
		g.textBaseline = 'alphabetic';
		g.fillText(text, c.width / 2, 90);
		const map = new CanvasTexture(c);
		map.colorSpace = SRGBColorSpace;
		const sprite = new Sprite(new SpriteMaterial({ map, depthTest: false, toneMapped: false }));
		sprite.center.set(0.5, 0);
		sprite.renderOrder = 9;
		sprite.visible = false;
		this.scene.add(sprite);
		return { sprite, wide: c.width, high: c.height };
	}

	size(w: number, h: number) {
		if (!w || !h) return;
		this.box = { w, h };
		this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.light ? 1 : 2));
		this.renderer.setSize(w, h, false);
		const { camera, town } = this;
		camera.aspect = w / h;
		const tilt = 0.98;
		const turn = 0.06;
		const dir = new Vector3(
			Math.sin(turn) * Math.cos(tilt),
			Math.sin(tilt),
			Math.cos(turn) * Math.cos(tilt)
		);
		const half = { x: (town.w * U) / 2 - 1.5, z: (town.h * U) / 2 - 1.2 };
		const corners = [-1, 1].flatMap((x) =>
			[-1, 1].map((z) => new Vector3(x * half.x, 0.4, z * half.z))
		);
		for (let d = 14; d < 190; d += 0.4) {
			camera.position.copy(dir).multiplyScalar(d);
			camera.lookAt(0, 0, 0);
			camera.updateProjectionMatrix();
			camera.updateMatrixWorld();
			if (
				corners.every((c) => {
					const p = c.clone().project(camera);
					return Math.abs(p.x) < 1 && Math.abs(p.y) < 0.97;
				})
			)
				break;
		}
		this.home.copy(camera.position);
	}

	private light = false;
	/** Fewer pixels, for a device that can't keep up. */
	lighten() {
		if (this.light) return;
		this.light = true;
		this.size(this.box.w, this.box.h);
	}

	/** Where in the town a point of the canvas is, from -1 to 1 on both sides. `y` is how high above the street. */
	pick(nx: number, ny: number, y = 0.6): Spot | null {
		const ray = new Raycaster();
		ray.setFromCamera(new Vector2(nx, ny), this.camera);
		const p = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -y), new Vector3());
		return p && { x: p.x / U + this.town.w / 2, y: p.z / U + this.town.h / 2 };
	}

	ring(at: Spot) {
		const free = this.rings.find((r) => r.t >= 1);
		if (free) Object.assign(free, { at, t: 0 });
	}

	draw(time: number, dt: number) {
		const { town } = this;
		for (const m of [
			this.shades,
			this.halos,
			this.balls,
			this.rims,
			this.walks,
			this.walkRims,
			this.hops,
			this.hopRims,
			this.puffs,
			this.rain,
			this.drops,
			this.gusts,
			this.litter,
			this.litterRims,
			this.scuffs
		])
			m.count = 0;
		if (this.river) this.river.uniforms.t.value = time;
		if (this.boat) {
			const a = time * 0.34;
			const { x, z } = this.pool;
			this.boat.position.set(
				x + Math.cos(a) * 0.62,
				-0.3 + Math.sin(time * 1.7) * 0.03,
				z + Math.sin(a) * 0.8
			);
			this.boat.rotation.set(
				Math.sin(time * 1.6) * 0.05,
				-a - Math.PI / 2,
				Math.sin(time * 1.2) * 0.04
			);
			this.lidar!.rotation.y = -time * 5;
			const blink = time % 4.3 < 0.12 ? 0.12 : 1;
			for (const e of this.eyes) e.scale.y = blink;
		}
		this.birds(time, Math.min(0.05, dt));
		this.blow(time);
		this.wreck(time);
		this.weather(time);

		town.towers.forEach((t, i) => this.tower(t, i, time));
		const house = this.at(town.house);
		spots.value[3].set(house.x, house.z, town.house.r * U);
		for (const p of town.people) this.person(p, time, dt);
		this.engine(time);

		for (const r of this.rings) {
			r.t = Math.min(1, r.t + dt / 0.95);
			r.mesh.visible = r.t < 1 && !!r.at;
			if (!r.mesh.visible) continue;
			r.mesh.position.copy(this.at(r.at!, 0.16));
			r.mesh.scale.setScalar(RANGE * U * (1 - (1 - r.t) ** 3));
			r.mesh.material.opacity = (1 - r.t) * 0.9;
			r.mesh.material.transparent = true;
		}
		for (const f of town.flights) {
			const k = f.t * f.t * (3 - 2 * f.t);
			const from = this.at(f.from, f.from.hurt ? 0.45 : 0.9);
			const to = this.at(f.to, 0.9);
			const at = from.lerp(to, k);
			at.y += Math.sin(k * Math.PI) * 1.1;
			this.put(this.balls, at, 0.17);
			this.put(this.rims, at, 0.215);
		}
		if (town.done >= 0) this.route();
		this.bubble();

		for (const m of [
			this.shades,
			this.halos,
			this.balls,
			this.rims,
			this.walks,
			this.walkRims,
			this.hops,
			this.hopRims,
			this.puffs,
			this.rain,
			this.drops,
			this.gusts,
			this.litter,
			this.litterRims,
			this.scuffs
		]) {
			m.instanceMatrix.needsUpdate = true;
			if (m.instanceColor) m.instanceColor.needsUpdate = true;
		}
		if (this.dirty > 0) {
			this.dirty--;
			this.renderer.shadowMap.needsUpdate = true;
		}
		// Moves in for the moment that matters, and back out.
		const { close } = town;
		const look = this.at(town.focus, 0.6).multiplyScalar(close);
		this.camera.position
			.copy(this.home)
			.multiplyScalar(1 - 0.63 * close)
			.add(look);
		this.camera.lookAt(look);
		this.camera.updateMatrixWorld();

		pen.size.value.set(this.box.w, this.box.h);
		pen.width.value = Math.min(2.6, Math.max(1.7, this.box.w / 420));
		this.renderer.render(this.scene, this.camera);
	}

	/** Rings of wind, wider towards the top, with things flying around in them. */
	private twister() {
		const group = new Group();
		const id = this.id();
		for (let i = 0; i < 11; i++) {
			const k = i / 10;
			const r = 0.3 + k ** 1.45 * 1.75;
			const thick = 0.17 + k * 0.23;
			const p = new Parts();
			const ring = (paint: string, arc: number, from: number, grow: number) =>
				p.add(
					new TorusGeometry(r, thick * grow, 9, 36, arc)
						.rotateX(Math.PI / 2)
						.rotateY(from)
						.scale(1, 1.25, 1),
					paint,
					0,
					0,
					0
				);
			ring(i % 2 ? '#9fb1b9' : '#b7c6cc', Math.PI * 2, 0, 1);
			ring('#eef4f4', 1.5, i * 1.7, 1.06);
			ring('#eef4f4', 0.7, i * 1.7 + 3, 1.06);
			ring('#7f939d', 0.9, i * 1.7 + 4.4, 1.05);
			const mesh = make(p, false, true);
			mesh.position.y = 0.2 + k * 5.6;
			group.add(mesh);
		}
		for (let i = 0; i < 7; i++) {
			const p = i === 2 ? car('#ffc93f') : new Parts();
			if (i !== 2)
				box(
					p,
					['#b57a50', '#4fa35a', RED, '#e9dfcd'][i % 4],
					0,
					0,
					0,
					0.34,
					0.09,
					0.18 + (i % 3) * 0.1
				);
			const mesh = make(p, false, true);
			mesh.userData.junk = i;
			group.add(mesh);
		}
		outline(group, id);
		group.visible = false;
		return group;
	}

	/** Rain that comes in at an angle, streaks of wind, and lightning now and then. */
	private weather(time: number) {
		const { town, helper } = this;
		const bad = town.gloom;
		gloom.value = bad;
		if (bad > 0.7 && time > this.bolt.next) {
			if (this.bolt.next) this.bolt.at = time;
			this.bolt.next = time + 2.4 + Math.random() * 2.6;
		}
		const since = time - this.bolt.at;
		// Twice in a row, like the real thing.
		flash.value =
			since < 0.5 ? Math.max(0, 1 - since * 9, since > 0.17 ? 0.8 - (since - 0.17) * 5 : 0) : 0;
		(this.scene.background as Color).set('#122a35').lerp(this.tint.set('#0d1c25'), bad);
		if (bad <= 0) return;
		const wide = town.w * U + 12;
		const long = town.h * U + 14;
		const fine = (n: number, k: number) => (((Math.sin(n * k) * 43758.5453) % 1) + 1) % 1;
		const lean = 0.42;
		const set = (mesh: InstancedMesh) => {
			helper.updateMatrix();
			mesh.setMatrixAt(mesh.count++, helper.matrix);
		};
		const many = Math.round(bad * (this.box.w < 560 ? 330 : 700));
		for (let i = 0; i < many; i++) {
			const speed = 1.5 + fine(i, 12.9) * 0.5;
			const fall = (time * speed + fine(i, 78.2)) % 1;
			const y = 9 * (1 - fall);
			const turn = Math.floor(time * speed + fine(i, 78.2));
			helper.position.set(
				(fine(i + turn * 7, 39.3) - 0.5) * wide - y * -Math.tan(lean),
				y,
				(fine(i + turn * 3, 11.1) - 0.5) * long
			);
			helper.rotation.set(0, 0, -lean);
			helper.scale.setScalar(1);
			set(this.rain);
		}
		for (let i = 0; i < Math.round(bad * 90); i++) {
			const beat = time * 2.6 + fine(i, 5.7);
			const turn = Math.floor(beat);
			helper.position.set(
				(fine(i + turn * 13, 91.7) - 0.5) * wide,
				0.14,
				(fine(i + turn * 5, 47.3) - 0.5) * long
			);
			helper.rotation.set(0, 0, 0);
			helper.scale.setScalar(0.05 + (beat % 1) * 0.24);
			set(this.drops);
		}
		for (let i = 0; i < 26; i++) {
			const beat = time * (0.42 + fine(i, 3.3) * 0.2) + fine(i, 8.8);
			const k = beat % 1;
			const turn = Math.floor(beat);
			const size = Math.sin(k * Math.PI) * (2.2 + fine(i, 6.1) * 2.6) * bad;
			helper.position.set(
				wide * (0.62 - k * 1.24),
				1.2 + fine(i, 2.2) * 3.4 + Math.sin(k * 9 + i) * 0.25,
				(fine(i + turn * 11, 17.9) - 0.5) * long
			);
			helper.rotation.set(0, Math.sin(k * 7 + i) * 0.16, 0);
			helper.scale.set(Math.max(0.01, size), 1, 1);
			set(this.gusts);
		}
		helper.rotation.set(0, 0, 0);
	}

	/** Boards, tiles, branches and bent metal, flung out along the way and left where they land. */
	private wreck(time: number) {
		const { town, helper } = this;
		if (town.clock >= 0 && town.clock < 0.2) {
			this.mess = [];
			this.marks = [];
			this.swept = null;
		}
		const spot = town.storm;
		if (spot) {
			const at = this.at(spot);
			const inside = Math.abs(at.x) < town.w * U * 0.62 && Math.abs(at.z) < town.h * U * 0.72;
			if (inside && (!this.swept || this.swept.distanceTo(at) > 0.22)) {
				this.swept = at;
				this.marks.push(
					at.clone().add(new Vector3(Math.sin(time * 9) * 0.35, 0.115, Math.cos(time * 7) * 0.35))
				);
				for (let k = 0; k < 3; k++) this.fling(at, time);
			}
		}
		const set = (mesh: InstancedMesh, grow: number, b: Bit, colour?: string) => {
			if (mesh.count >= mesh.instanceMatrix.count) return;
			helper.scale.set(b.size.x + grow, b.size.y + grow, b.size.z + grow);
			helper.updateMatrix();
			mesh.setMatrixAt(mesh.count, helper.matrix);
			if (colour) mesh.setColorAt(mesh.count, this.tint.set(colour));
			mesh.count++;
		};
		for (const b of this.mess) {
			const k = Math.min(1, (time - b.born) / 0.75);
			helper.position.copy(b.from).lerp(b.to, k);
			helper.position.y = b.to.y + Math.sin(k * Math.PI) * 1.9 + (1 - k) * 1.1;
			helper.rotation.set((1 - k) * 9, b.turn + (1 - k) * 7, 0);
			set(this.litter, 0, b, b.colour);
			set(this.litterRims, 0.055, b);
		}
		helper.rotation.set(0, 0, 0);
		this.marks.forEach((at, i) => this.put(this.scuffs, at, 0.55 + ((i * 7) % 5) * 0.1));
	}

	private fling(at: Vector3, time: number) {
		const { town } = this;
		const off = (v: number, whole: number) => {
			const u = (v / U + whole / 2) / BLOCK;
			return Math.abs((((u % 1) + 1) % 1) - 0.5) * B;
		};
		for (let k = 0; k < 7; k++) {
			const a = Math.random() * Math.PI * 2;
			const r = 0.3 + Math.random() * 2.1;
			const to = new Vector3(at.x + Math.cos(a) * r, 0, at.z + Math.sin(a) * r);
			const near = Math.min(off(to.x, town.w), off(to.z, town.h));
			// On the street or the pavement, not inside somebody's house.
			if (near > LANE + 0.62) continue;
			const kind = Math.random();
			const [size, colour] =
				kind < 0.42
					? [
							new Vector3(0.32 + Math.random() * 0.42, 0.055, 0.1),
							['#b57a50', '#d79a63', '#8a5a3c'][k % 3]
						]
					: kind < 0.68
						? [new Vector3(0.17, 0.06, 0.14), ['#d9563f', '#4f7f8d', '#c9763c'][k % 3]]
						: kind < 0.86
							? [new Vector3(0.24, 0.17, 0.22), ['#4fa35a', '#7cc672', '#3f8f66'][k % 3]]
							: [new Vector3(0.34, 0.035, 0.26), ['#d5dde0', '#fff3e2', '#aab7bd'][k % 3]];
			to.y = (near < LANE ? 0 : CURB) + size.y / 2 + 0.01;
			this.mess.push({
				from: at.clone(),
				to,
				size,
				turn: Math.random() * 7,
				born: time,
				colour
			});
			return;
		}
	}

	private blow(time: number) {
		const spot = this.town.storm;
		this.storm.visible = !!spot;
		if (!spot) return;
		const at = this.at(spot);
		this.storm.position.copy(at);
		this.storm.children.forEach((o, i) => {
			const junk = o.userData.junk as number | undefined;
			if (junk === undefined) {
				const k = i / 10;
				o.rotation.y = -time * (9 - k * 4.5);
				o.position.x = Math.sin(time * 2.6 - k * 3.2) * k * 0.5;
				o.position.z = Math.cos(time * 2.1 - k * 2.6) * k * 0.35;
				return;
			}
			const a = -time * (3.4 + (junk % 3) * 0.5) + junk * 2.1;
			const high = 0.7 + junk * 0.62 + Math.sin(time * 2 + junk) * 0.35;
			const r = 0.8 + high * 0.42;
			o.position.set(Math.cos(a) * r, high, Math.sin(a) * r);
			o.rotation.set(time * 5 + junk, time * 4, junk);
		});
		this.put(this.shades, at.clone().setY(0.13), 4.6);
		for (let n = 0; n < 14; n++) {
			const a = -time * 5 + (n / 14) * Math.PI * 2;
			const r = 0.75 + ((n * 7) % 5) * 0.13;
			this.put(
				this.puffs,
				new Vector3(at.x + Math.cos(a) * r, 0.2 + ((n * 3) % 4) * 0.07, at.z + Math.sin(a) * r),
				0.15 + ((n * 5) % 3) * 0.06
			);
		}
	}

	/** Five wander over the town, more or less together, and keep well clear of the tornado. Two sit on the river. */
	private birds(time: number, dt: number) {
		const { town, flyers } = this;
		const spread = { x: town.w * U * 0.46, z: town.h * U * 0.46 };
		const bad = town.storm && this.at(town.storm);
		flyers.forEach((b, i) => {
			// Somewhere that keeps moving, a little different for each of them.
			const to = {
				x: Math.sin(time * 0.19 + i * 0.22) * spread.x + Math.sin(time * 0.43 + i * 2.1) * 2.2,
				z: Math.sin(time * 0.27 + 1 + i * 0.17) * spread.z + Math.cos(time * 0.37 + i * 1.7) * 1.9
			};
			let dx = (to.x - b.x) * 0.25;
			let dz = (to.z - b.z) * 0.25;
			for (const o of flyers) {
				const d = Math.hypot(b.x - o.x, b.z - o.z);
				if (o === b || d > 1.5) continue;
				dx += ((b.x - o.x) / (d + 0.1)) * (1.5 - d) * 2.4;
				dz += ((b.z - o.z) / (d + 0.1)) * (1.5 - d) * 2.4;
			}
			let scared = 0;
			if (bad) {
				const d = Math.hypot(b.x - bad.x, b.z - bad.z);
				const push = Math.max(0, 13 - d) * 1.7;
				dx += ((b.x - bad.x) / (d + 0.1)) * push;
				dz += ((b.z - bad.z) / (d + 0.1)) * push;
				scared = Math.max(0, Math.min(1, (13 - d) / 6));
			}
			b.fear += (scared - b.fear) * Math.min(1, dt * 2);
			const want = Math.atan2(dz, dx) + Math.sin(time * 0.9 + i * 2.3) * 0.5;
			const off = Math.atan2(Math.sin(want - b.heading), Math.cos(want - b.heading));
			// They can only turn so fast, and lean into it.
			const most = 1.25 + b.fear * 1.6;
			const turn = Math.max(-most, Math.min(most, off * (1.6 + b.fear * 2)));
			b.turn += (turn - b.turn) * Math.min(1, dt * 3);
			b.heading += b.turn * dt;
			const pace = 2.7 + (i % 3) * 0.28 + Math.sin(time * 0.5 + i) * 0.4 + b.fear * 2.6;
			b.x += Math.cos(b.heading) * pace * dt;
			b.z += Math.sin(b.heading) * pace * dt;
			b.beat += dt * (10 + (i % 3) * 0.8 + b.fear * 9);
			const { beat } = b;
			const glide = Math.max(0, Math.min(1, Math.sin(time * 0.8 + i * 1.1) * 4 - 2 - b.fear * 6));
			const y = 4.5 + Math.sin(time * 0.6 + i * 1.9) * 0.55;
			this.ducks.set(
				i,
				{
					x: b.x,
					y,
					z: b.z,
					heading: b.heading,
					state: 'fly',
					age: 0.5,
					duration: 1,
					spread: 1,
					flap: Math.sin(beat) * (1 - glide) + 0.12 * glide,
					follow: Math.sin(beat - 0.9) * (1 - glide),
					glide,
					bank: b.turn * 0.42
				},
				time
			);
			this.put(this.shades, new Vector3(b.x + y * 0.32, 0.13, b.z - y * 0.3), 0.95);
		});
		for (let i = 5; i < 7; i++) {
			const a = time * 0.23 + i * 0.75;
			const x = this.pool.x + Math.cos(a) * 0.8;
			const z = this.pool.z + B + Math.sin(a) * 0.75;
			this.ducks.set(
				i,
				{
					x: this.boat ? x : 999,
					y: -0.27 + Math.sin(time * 1.9 + i) * 0.025,
					z,
					heading: a + Math.PI / 2,
					state: 'paddle',
					age: 0,
					duration: 1,
					spread: 0,
					flap: 0,
					follow: 0,
					glide: 0,
					dip: Math.max(0, Math.sin(time * 0.6 + i * 2.4) * 5 - 4)
				},
				time
			);
		}
	}

	private tower(t: Tower, i: number, time: number) {
		const { group, lamp } = this.masts.get(t)!;
		// It flickers before it goes out.
		const r =
			!t.up && t.since > 0.4 && t.since < CRASH + 0.2 && Math.floor(t.since * 17) % 2
				? t.r * 0.35
				: t.r;
		const at = this.at(t);
		spots.value[i].set(at.x, at.z, r < 3 ? -1 : r * U);
		// Leans, topples and bounces, in time with the sound. It is put back up without any of that.
		const k = Math.min(1, t.since / (t.up ? 0.5 : CRASH / 0.62));
		const down = k < 0.62 ? (k / 0.62) ** 3.4 : 1 - Math.sin(((k - 0.62) / 0.38) * Math.PI) * 0.07;
		const fallen = t.up ? (1 - k) ** 2 : down;
		const lift = this.near === t ? 1.05 : 1;
		if (k < 1 || !group.position.equals(at) || t.since < 0.1) this.dirty = 2;
		group.position.copy(at);
		group.scale.setScalar(lift);
		group.rotation.set(t.falls.y * fallen * 1.5, 0, -t.falls.x * fallen * 1.5);
		lamp.material.color.set(t.up ? (Math.sin(time * 4 + i) > 0 ? RED : '#8c2a1e') : '#2b3a40');
		// Dust where it lands.
		const hit = t.since - CRASH;
		if (!t.up && hit > 0 && hit < 0.8)
			for (let n = 0; n < 12; n++) {
				const along = 0.9 + (n % 6) * 0.65;
				const side = n % 2 ? 1 : -1;
				const out = side * (0.25 + hit * (0.9 + (n % 3) * 0.35));
				this.put(
					this.puffs,
					new Vector3(
						at.x + t.falls.x * along + t.falls.y * out,
						0.2 + hit * 0.5,
						at.z + t.falls.y * along + t.falls.x * out
					),
					(0.16 + (n % 3) * 0.06) * Math.sin(Math.min(1, hit / 0.8) * Math.PI) * 1.6
				);
			}
	}

	private person(p: Person, time: number, dt: number) {
		const it = this.bodies.get(p)!;
		const { body } = it;
		const has = !!p.copy;
		const told = p.told >= 0;
		const lies = p.hurt && !p.held;
		const going = this.town.heading(p);
		// A hop when the message comes in, and when they hear that it arrived.
		const since = told ? p.told : has ? p.since : 9;
		const hop = !lies && since < 0.42 ? Math.sin((since / 0.42) * Math.PI) * 0.45 : 0;
		// Pavement, or the road when they cross.
		const off = (v: number) => Math.abs(((((v / BLOCK) % 1) + 1) % 1) - 0.5) * B;
		const curb = off(p.x) < LANE || off(p.y) < LANE ? 0 : CURB;
		it.y += (curb - it.y) * Math.min(1, dt * 14);
		let yaw = it.yaw;
		if (going) yaw = Math.atan2(going.x, going.y);
		else if (p.held) yaw = 0;
		const turn = Math.atan2(Math.sin(yaw - it.yaw), Math.cos(yaw - it.yaw));
		it.yaw += turn * Math.min(1, dt * 9);

		const { group } = body;
		const at = this.at(p, it.y);
		this.put(this.shades, at.clone().setY(it.y + 0.012), lies ? 1.5 : p.held ? 0.8 : 1);
		if (has)
			this.put(
				this.halos,
				at.clone().setY(it.y + 0.03),
				(lies ? 1.5 : 1) * (1 + Math.sin(time * 5 + p.id) * 0.06),
				told ? GREEN : RED
			);
		const grow = p.held ? 1.15 : this.near === p ? 1.1 : 1;
		group.scale.setScalar(grow);
		group.position.copy(at);
		group.position.y += hop + (p.held ? 0.8 : 0);
		if (lies) {
			// Knocked flat, with the head towards the viewer's left.
			const over = Math.min(1, p.fell / 0.3) ** 2;
			group.rotation.set(-1.5 * over, 0, 0);
			group.rotation.order = 'YXZ';
			group.rotation.y = it.yaw * (1 - over) + 1.25 * over;
			group.position.y += 0.2 * over;
		} else {
			group.rotation.order = 'YXZ';
			group.rotation.set(0, it.yaw, 0);
		}
		const { town } = this;
		body.pose({
			walk: p.held ? time * 15 : p.walked * 0.21,
			stride: lies ? 0 : going || p.held ? 1 : 0,
			reads: !lies && (has || p.id % 3 === 0),
			flails: p.held,
			phone: told ? GREEN : has ? RED : town.online(p) ? '#ffe07a' : '#5f7f8b'
		});
	}

	private inside({ x, y }: Spot) {
		const { house } = this.town;
		return Math.abs(x - house.x) < 20 && Math.abs(y - house.y) < 58;
	}

	/** Over the doors of the firehouse. */
	private sign() {
		const c = document.createElement('canvas');
		[c.width, c.height] = [512, 118];
		const g = c.getContext('2d')!;
		g.fillStyle = INKY;
		g.beginPath();
		g.roundRect(0, 0, c.width, c.height, 40);
		g.fill();
		g.fillStyle = CREAM;
		g.beginPath();
		g.roundRect(9, 9, c.width - 18, c.height - 18, 32);
		g.fill();
		g.font = '850 82px "Google Sans Flex", sans-serif';
		g.textAlign = 'center';
		g.fillStyle = INKY;
		g.fillText('FIREHOUSE', c.width / 2, 89, c.width - 50);
		const map = new CanvasTexture(c);
		map.colorSpace = SRGBColorSpace;
		map.anisotropy = 8;
		const material = withSignal(new MeshBasicMaterial({ map, transparent: true }), true);
		const mesh = new Mesh(new PlaneGeometry(1.95, 0.45), material);
		mesh.position.copy(this.at(this.town.house)).add(new Vector3(0.53, 1.58, 1.26));
		this.scene.add(mesh);
	}

	private engine(time: number) {
		const { truck, parked, done } = this.town;
		const open = Math.max(0, Math.min(1, (done - LEAVES + OPENS) / (OPENS - 0.15)));
		this.door.scale.y = 1 - 0.93 * open * open * (3 - 2 * open);
		this.truck.position.copy(this.at(truck ?? parked));
		// Down from the driveway to the street.
		const deep = this.truck.position.z - this.at(this.town.house).z;
		const high = truck && deep > 2 ? Math.max(0, CURB * (1 - (deep - 2) / 0.5)) : CURB;
		this.truck.position.y =
			(truck && !this.inside(truck) ? high : CURB) +
			Math.abs(Math.sin(time * 17)) * 0.012 * Math.min(1, (truck?.speed ?? 0) / 200);
		this.truck.rotation.y = -(truck?.angle ?? Math.PI / 2);
		if (open < 0.1) {
			for (const m of this.lights) m.color.set('#5b6a72');
			for (const g of this.glows) g.visible = false;
			return;
		}
		const on = Math.floor(time * 7) % 2;
		this.lights[0].color.set(on ? '#24517f' : '#5cb0ff');
		this.lights[1].color.set(on ? '#ff5a42' : '#8a2a1e');
		this.glows[0].visible = !on;
		this.glows[1].visible = !!on;
	}

	/**
	 * The way the message went: a line along the ground where somebody walked with it, and dots through the air where one
	 * phone gave it to the next. It draws itself from the sender to the tower.
	 */
	private route() {
		const { town } = this;
		const { route, done } = town;
		const goal = town.goal!;
		const lines: { points: Vector3[]; air: boolean }[] = [];
		const hop = (a: Vector3, b: Vector3) => {
			const points: Vector3[] = [];
			const rise = 0.7 + a.distanceTo(b) * 0.24;
			for (let k = 0; k <= 28; k++) {
				const t = k / 28;
				const p = a.clone().lerp(b, t);
				p.y += 4 * rise * t * (1 - t);
				points.push(p);
			}
			lines.push({ points, air: true });
		};
		route.forEach((p, n) => {
			const { gave, got, from, path } = p.copy!;
			if (from) hop(this.at(gave, 0.2), this.at(got, 0.2));
			const next = route[n + 1]?.copy;
			const walked = [got, ...(next ? [...path.slice(0, next.left), next.gave] : path)];
			lines.push({ points: smooth(walked).map((o) => this.at(o, 0.15)), air: false });
		});
		const last = route[route.length - 1].copy!;
		const top = this.top(goal);
		hop(this.at(last.path.at(-1) ?? last.got, 0.2), top);

		const lengths = lines.map(({ points }) =>
			points.reduce((sum, p, i) => sum + (i ? p.distanceTo(points[i - 1]) : 0), 0)
		);
		let left = (1 - (1 - Math.min(1, done / 1.5)) ** 2) * lengths.reduce((a, b) => a + b, 0);
		lines.forEach(({ points, air }, n) => {
			if (left <= 0) return;
			const long = lengths[n];
			const gap = air ? 0.36 : 0.1;
			const many = Math.max(1, Math.round(long / gap));
			let i = 1;
			let before = 0;
			for (let k = 0; k <= many; k++) {
				const want = (k / many) * long;
				if (want > left) break;
				while (i < points.length - 1 && before + points[i].distanceTo(points[i - 1]) < want)
					before += points[i].distanceTo(points[i++ - 1]);
				const step = points.length > 1 ? points[i].distanceTo(points[i - 1]) : 0;
				const at = step
					? points[i - 1].clone().lerp(points[i], Math.min(1, (want - before) / step))
					: points[0].clone();
				const end = k === 0 || k === many;
				if (air) {
					if (end) continue;
					this.put(this.hops, at, 0.085);
					this.put(this.hopRims, at, 0.125);
				} else {
					this.put(this.walks, at, end ? 0.15 : 0.08);
					this.put(this.walkRims, at, end ? 0.2 : 0.12);
				}
			}
			left -= long;
		});
		for (const { mesh, late } of this.waves) {
			const t = (done - 1.3 - late) / 1.4;
			mesh.visible = t > 0 && t < 1;
			mesh.position.copy(top);
			mesh.quaternion.copy(this.camera.quaternion);
			mesh.scale.setScalar(0.5 + t * 3.2);
			mesh.material.opacity = 1 - t;
			mesh.material.transparent = true;
		}
	}

	/** Where the message goes in: the antenna on the firehouse, or the top of a tower. */
	private top(goal: Spot) {
		if (goal !== this.town.house) return this.at(goal, 4.4);
		return this.at(goal, 3.2).add(new Vector3(-1.1, 0, -0.47));
	}

	private bubble() {
		const { sender, truck, done } = this.town;
		if (done < 0) for (const { mesh } of this.waves) mesh.visible = false;
		for (const { sprite } of Object.values(this.labels)) sprite.visible = false;
		const hurt = sender ?? this.town.people.find((p) => p.hurt);
		if (!hurt) return;
		const here = !!truck && truck.there >= 0;
		const told = hurt.told >= 0;
		const ow = !sender || (!told && sender.since < 0.6);
		if (ow && !sender && hurt.fell > 1.6) return;
		const text = here ? 'Help is here' : told ? 'They got it!' : ow ? '!' : 'SOS';
		const age = here
			? truck.there
			: told
				? hurt.told
				: sender && !ow
					? sender.since - 0.6
					: hurt.fell;
		const { sprite, wide, high } = this.labels[text];
		sprite.visible = true;
		const at = this.at(hurt, hurt.held ? 2.6 : 0.95);
		const far = at.distanceTo(this.camera.position);
		// The same size on the screen, however far away it is.
		const pixel = (2 * far * Math.tan((this.camera.fov * Math.PI) / 360)) / this.box.h;
		const px = this.box.w < 560 ? 30 : 38;
		const pop = Math.min(1, age / 0.18);
		const grow = ((px * pixel) / high) * (0.6 + 0.4 * pop) * 1.05;
		sprite.position.copy(at);
		sprite.scale.set(wide * grow, high * grow, 1);
		// Never past the edge of the picture.
		const p = at.clone().project(this.camera);
		const half = (wide * grow) / pixel / this.box.w;
		const over = Math.max(0, -1 + half - p.x) - Math.max(0, p.x + half - 1);
		sprite.center.x = 0.5 - over / (half * 2);
	}

	destroy() {
		this.scene.traverse((o) => {
			const mesh = o as Mesh;
			mesh.geometry?.dispose();
			for (const m of [mesh.material].flat() as Material[]) m?.dispose?.();
		});
		this.renderer.dispose();
		// Browsers only allow a few of these at a time, and would otherwise keep this one until they feel like cleaning up.
		this.renderer.forceContextLoss();
	}
}
