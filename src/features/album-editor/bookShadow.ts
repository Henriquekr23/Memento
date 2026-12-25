/**
 * A silhueta do livro 3D na tela — a forma da sombra dele.
 *
 * Conta pura: projeta os oito cantos do volume com a mesma rotação e a mesma
 * perspectiva do CSS e devolve o contorno. A sombra é este contorno, desfocado
 * e deslocado, então acompanha o livro em qualquer ângulo. Um `drop-shadow` na
 * caixa daria o mesmo desenho, mas achataria o `preserve-3d` dela.
 */

/** Perspectiva da cena, em px. O `Book3D` a escreve em linha a partir daqui. */
export const BOOK_PERSPECTIVE = 1900;
/** Altura do ponto de fuga, em fração da altura do livro. */
export const BOOK_ORIGIN_Y = 0.44;

export type Point = [number, number];

/** Canto projetado, em px a partir do canto superior esquerdo do livro parado. */
function project(
  [x, y, z]: [number, number, number],
  width: number,
  height: number,
  rotation: { x: number; y: number },
): Point {
  const ry = (rotation.y * Math.PI) / 180;
  const rx = (rotation.x * Math.PI) / 180;
  // `rotateX(…) rotateY(…)`: o CSS aplica o da direita primeiro.
  const x1 = x * Math.cos(ry) + z * Math.sin(ry);
  const z1 = z * Math.cos(ry) - x * Math.sin(ry);
  const y2 = y * Math.cos(rx) - z1 * Math.sin(rx);
  const z2 = y * Math.sin(rx) + z1 * Math.cos(rx);

  const originY = (BOOK_ORIGIN_Y - 0.5) * height;
  const scale = BOOK_PERSPECTIVE / Math.max(1, BOOK_PERSPECTIVE - z2);
  return [width / 2 + x1 * scale, height / 2 + originY + (y2 - originY) * scale];
}

/** Contorno convexo (cadeia monótona de Andrew). */
function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Point, a: Point, b: Point) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const chain = (list: Point[]) => {
    const out: Point[] = [];
    for (const point of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], point) <= 0) {
        out.pop();
      }
      out.push(point);
    }
    return out.slice(0, -1);
  };
  return [...chain(sorted), ...chain(sorted.reverse())];
}

export function bookSilhouette(
  width: number,
  height: number,
  depth: number,
  rotation: { x: number; y: number },
): Point[] {
  const corners: Point[] = [];
  for (const x of [-width / 2, width / 2]) {
    for (const y of [-height / 2, height / 2]) {
      for (const z of [-depth / 2, depth / 2]) {
        corners.push(project([x, y, z], width, height, rotation));
      }
    }
  }
  return hull(corners);
}
