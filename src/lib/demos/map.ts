/** The map in the boat's head: only what it has found out, where it wants to go and where it has been. */
import { LIDAR_RANGE, WORLD, castRay, type Boat, type Buoy, type Vec } from './course';

const FILL = { red: '#f0503a', green: '#46b57a', yellow: '#ffc93f' };
const RAYS = 150;

export class MapView {
	private scale: number;
	/** Everywhere the LiDAR has been able to see so far. */
	private seen: CanvasRenderingContext2D;
	private lastTime = 0;

	constructor(private g: CanvasRenderingContext2D) {
		this.scale = g.canvas.width / WORLD.w;
		const c = document.createElement('canvas');
		c.width = g.canvas.width;
		c.height = g.canvas.height;
		this.seen = c.getContext('2d')!;
	}

	draw(boat: Boat, buoys: Buoy[], goals: Vec[], heading: number, t: number) {
		const { g, seen, scale: s } = this;
		const { width: w, height: h } = g.canvas;
		if (boat.time < this.lastTime || !boat.time) seen.clearRect(0, 0, w, h);
		const active = !boat.broken && (boat.state === 'sailing' || boat.state === 'blocked');
		if (active) {
			seen.beginPath();
			for (let i = 0; i < RAYS; i++) {
				const a = (i / RAYS) * Math.PI * 2;
				const r = castRay(boat, a, buoys, LIDAR_RANGE);
				seen.lineTo((boat.x + Math.cos(a) * r) * s, (boat.y + Math.sin(a) * r) * s);
			}
			seen.fillStyle = '#1f3d49';
			seen.fill();
		}
		this.lastTime = boat.time;

		g.fillStyle = '#0b1417';
		g.fillRect(0, 0, w, h);
		g.drawImage(seen.canvas, 0, 0);
		g.fillStyle = 'rgba(230, 242, 244, 0.13)';
		for (let x = 2; x < WORLD.w; x += 2)
			for (let y = 2; y < WORLD.h; y += 2) g.fillRect(x * s - 1, y * s - 1, 2.5, 2.5);

		g.lineCap = g.lineJoin = 'round';
		const line = (points: Vec[]) => {
			g.beginPath();
			for (const p of points) g.lineTo(p.x * s, p.y * s);
			g.stroke();
		};
		g.lineWidth = 6;
		g.strokeStyle = '#8fd6ef';
		if (boat.trail.length) line([...boat.trail, boat]);
		g.strokeStyle = '#ffb52e';
		g.setLineDash([1, 13]);
		g.lineDashOffset = -t * 26;
		if (boat.route.length) line([boat, ...boat.route]);
		g.setLineDash([]);

		goals.forEach((goal, i) => {
			const done = i < boat.target && boat.state !== 'waiting';
			g.globalAlpha = done ? 0.4 : 1;
			g.lineWidth = 5;
			g.strokeStyle = '#ffb52e';
			g.beginPath();
			g.arc(goal.x * s, goal.y * s, 14, 0, 7);
			g.stroke();
			g.fillStyle = '#ffb52e';
			g.font = '800 17px "Google Sans Flex", sans-serif';
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			g.fillText(String(i + 1), goal.x * s, goal.y * s + 1);
			g.globalAlpha = 1;
		});
		for (const b of boat.known.values()) {
			g.beginPath();
			g.arc(b.x * s, b.y * s, 9.5, 0, 7);
			// Grey until the camera has had a look.
			g.fillStyle = b.colour ? FILL[b.colour] : '#93a7ae';
			g.fill();
		}

		g.save();
		g.translate(boat.x * s, boat.y * s);
		g.rotate(heading);
		g.beginPath();
		g.moveTo(17, 0);
		g.lineTo(-11, 11);
		g.lineTo(-6, 0);
		g.lineTo(-11, -11);
		g.closePath();
		g.lineWidth = 5;
		g.strokeStyle = '#0b1417';
		g.stroke();
		g.fillStyle = '#fff3e2';
		g.fill();
		g.restore();
	}
}
