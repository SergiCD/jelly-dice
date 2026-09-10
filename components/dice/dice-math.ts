import { Quaternion, Vector3 } from 'three';

const WORLD_UP = new Vector3(0, 1, 0);

const FACE_NORMALS = [
  { value: 1, normal: new Vector3(0, 1, 0) },
  { value: 6, normal: new Vector3(0, -1, 0) },
  { value: 2, normal: new Vector3(0, 0, 1) },
  { value: 5, normal: new Vector3(0, 0, -1) },
  { value: 3, normal: new Vector3(1, 0, 0) },
  { value: 4, normal: new Vector3(-1, 0, 0) },
] as const;

export function upwardFaceValue(rotation: {
  x: number;
  y: number;
  z: number;
  w: number;
}) {
  const quaternion = new Quaternion(
    rotation.x,
    rotation.y,
    rotation.z,
    rotation.w,
  );

  let highest: (typeof FACE_NORMALS)[number] = FACE_NORMALS[0];
  let highestDot = -Infinity;

  for (const face of FACE_NORMALS) {
    const dot = face.normal.clone().applyQuaternion(quaternion).dot(WORLD_UP);
    if (dot > highestDot) {
      highest = face;
      highestDot = dot;
    }
  }

  return highest.value;
}
