// Kiub pada hujung "Shahr": sistem yang siap bercantum. Muka atas boleh lain warna (--cube-top),
// dua muka tepi sentiasa ikut warna teks. Bentuk yang sama ada dalam templates/assets/logo*.svg.
export const cube = {
  width: 330.4,
  height: 372.4,
  top: "M165.2 0L312.4 85L165.2 170L18 85Z",
  sides: "M0 117.4L147.2 202.4L147.2 372.4L0 287.4ZM183.2 202.4L330.4 117.4L330.4 287.4L183.2 372.4Z",
};

export default function Cube() {
  return (
    <svg className="cube" viewBox={`0 0 ${cube.width} ${cube.height}`} aria-hidden="true" data-cube>
      <path className="cube-top" d={cube.top} />
      <path d={cube.sides} />
    </svg>
  );
}
