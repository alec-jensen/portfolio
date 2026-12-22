/** The RoboBoat itself, for wherever it turns up. */
import {
	BoxGeometry,
	CapsuleGeometry,
	ConeGeometry,
	CylinderGeometry,
	SphereGeometry,
	type Mesh
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Parts } from './ink';

export const HEX = {
	red: '#f0503a',
	green: '#46b57a',
	yellow: '#ffc93f',
	cream: '#fff3e2',
	dark: '#27363d',
	amber: '#ffb52e',
	sky: '#8fd6ef',
	ink: '#16252b'
};

/**
 * Two hulls with the real boat's shark face, a striped box, a LiDAR and a camera on a bar. `put` decides what happens to
 * each of the pieces.
 */
export function boatModel<M extends Mesh>(
	put: (parts: Parts, x?: number, y?: number, z?: number) => M
) {
	const eyes: M[] = [];
	const brows: M[] = [];
	const hull = new CapsuleGeometry(0.27, 1.12, 10, 20).rotateZ(Math.PI / 2);
	const tooth = new ConeGeometry(0.075, 0.17, 4).rotateX(Math.PI);
	for (const side of [-1, 1]) {
		const z = side * 0.52;
		const body = new Parts();
		body.add(hull, HEX.dark, 0, 0.14, z);
		for (let i = 0; i < 4; i++)
			body.add(tooth, '#ffffff', 0.17 + i * 0.14, 0.12, z + side * (0.262 - i * 0.014));
		[HEX.sky, HEX.yellow, HEX.red].forEach((c, i) =>
			body.add(new BoxGeometry(0.12, 0.2, 0.04), c, -0.22 - i * 0.16, 0.17, z + side * 0.262, -0.35)
		);
		body.add(
			new CylinderGeometry(0.1, 0.1, 0.22, 14).rotateZ(Math.PI / 2),
			HEX.red,
			-0.86,
			0.02,
			z
		);
		put(body);
		eyes.push(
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
		brows.push(put(new Parts().add(brow, HEX.ink, 0, 0, 0), 0.53, 0.49, z + side * 0.13));
	}
	const body = new Parts();
	for (const x of [-0.42, 0.4]) body.add(new BoxGeometry(0.12, 0.09, 1.16), '#c9d6da', x, 0.44, 0);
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
	const lidar = put(
		new Parts()
			.add(new CylinderGeometry(0.22, 0.22, 0.27, 24), HEX.dark, 0, 0, 0)
			.add(new BoxGeometry(0.06, 0.12, 0.18), HEX.red, 0.205, 0, 0),
		0.18,
		1.2,
		0
	);
	return { eyes, brows, lidar };
}
