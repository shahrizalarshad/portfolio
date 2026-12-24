// Ikon Shahr Studio: dua separuh yang bercantum jadi huruf S. Separuh atas boleh lain warna (--mark-top),
// separuh bawah sentiasa ikut warna teks. Bentuk yang sama ada dalam templates/assets/logo*.svg.
export const mark = {
  width: 600,
  height: 670,
  top: "M600 0H160A160 160 0 0 0 160 320H600Z",
  bottom: "M0 350H440A160 160 0 0 1 440 670H0Z",
};

export default function Mark() {
  return (
    <svg className="mark" viewBox={`0 0 ${mark.width} ${mark.height}`} aria-hidden="true">
      <path className="mark-top" d={mark.top} data-mark-top />
      <path d={mark.bottom} />
    </svg>
  );
}
