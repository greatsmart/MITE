export type ViewName = 'front' | 'back' | 'badge' | 'words' | 'collar' | 'shoulder' | 'mark';
type View = { label: string; note: string; yaw: number; pitch: number; /** Camera distance, or 0 for the whole tee. */ far: number; at: [number, number, number] };

/** Where the camera stands for each button. One unit is 10 cm, measured from the middle of the tee. */
export const VIEWS: Record<ViewName, View> = {
  front: { label: 'Front', note: 'Black body with one beige panel down the front.', yaw: -16, pitch: 4, far: 0, at: [0, 0, 0] },
  back: { label: 'Back', note: 'Black from collar to hem, left clean.', yaw: 196, pitch: 4, far: 0, at: [0, 0, 0] },
  badge: { label: 'Badge', note: 'The MITE ORIGINALS badge, 9 cm wide, at the top of the panel.', yaw: -10, pitch: 4, far: 8, at: [0, 1.7, 1.2] },
  words: { label: 'Words', note: 'The moon waits for its time to shine, we should do same as humans.', yaw: 8, pitch: 2, far: 14, at: [0, -0.8, 1.2] },
  collar: { label: 'Collar', note: 'Knitted rib collar with Mite Originals printed inside the neck.', yaw: -4, pitch: 15, far: 7.5, at: [0, 3.05, 0.2] },
  shoulder: { label: 'Shoulder', note: 'The seam sits below the shoulder, so the sleeve starts on the arm.', yaw: 48, pitch: 12, far: 12, at: [2.3, 1.7, 0.2] },
  mark: { label: 'Hem mark', note: 'The twisted monogram, low on the right of the back.', yaw: 190, pitch: 2, far: 8, at: [-1.6, -2.7, -1] },
};
