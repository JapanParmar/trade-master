/**
 * Pure TypeScript implementation of the Bruls-Huizing-van Wijk
 * Squarified Treemap algorithm for TradingView-style nested heatmaps.
 */

export interface TreemapRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface TreemapInputItem {
    id: string;
    value: number;
}

export interface TreemapNode<T extends TreemapInputItem> extends TreemapRect {
    data: T;
    normalizedArea: number;
}

function worstAspectRatio(
    rowAreas: number[],
    shortSide: number
): number {
    if (rowAreas.length === 0 || shortSide <= 0) return Infinity;
    let sum = 0;
    let minA = Infinity;
    let maxA = 0;
    for (const a of rowAreas) {
        sum += a;
        if (a < minA) minA = a;
        if (a > maxA) maxA = a;
    }
    if (sum <= 0 || minA <= 0) return Infinity;
    const s2 = shortSide * shortSide;
    return Math.max((s2 * maxA) / (sum * sum), (sum * sum) / (s2 * minA));
}

/**
 * Computes squarified rectangles inside `bounds` for a list of weighted items.
 * Items with value <= 0 are clamped to a tiny epsilon or skipped cleanly.
 */
export function computeSquarifiedTreemap<T extends TreemapInputItem>(
    items: T[],
    bounds: TreemapRect
): Array<TreemapNode<T>> {
    if (items.length === 0 || bounds.width <= 0 || bounds.height <= 0) {
        return [];
    }

    const positive = items
        .map((item) => ({
            item,
            weight: Math.max(0.0001, Number.isFinite(item.value) ? item.value : 0),
        }))
        .sort((a, b) => b.weight - a.weight);

    const totalWeight = positive.reduce((s, d) => s + d.weight, 0);
    if (totalWeight <= 0) return [];

    const totalArea = bounds.width * bounds.height;
    const scaled = positive.map((d) => ({
        item: d.item,
        area: (d.weight / totalWeight) * totalArea,
    }));

    const results: Array<TreemapNode<T>> = [];

    let rx = bounds.x;
    let ry = bounds.y;
    let rw = bounds.width;
    let rh = bounds.height;

    const layoutRow = (
        row: Array<{ item: T; area: number }>,
        horizontal: boolean
    ) => {
        const rowArea = row.reduce((s, d) => s + d.area, 0);
        if (rowArea <= 0) return;

        if (horizontal) {
            // Row spans along height (left strip of width = rowArea / rh)
            const stripW = Math.min(rw, rowArea / Math.max(1e-6, rh));
            let cy = ry;
            for (let i = 0; i < row.length; i++) {
                const h =
                    i === row.length - 1
                        ? Math.max(0, ry + rh - cy)
                        : row[i].area / Math.max(1e-6, stripW);
                results.push({
                    data: row[i].item,
                    x: rx,
                    y: cy,
                    width: stripW,
                    height: h,
                    normalizedArea: row[i].area,
                });
                cy += h;
            }
            rx += stripW;
            rw = Math.max(0, rw - stripW);
        } else {
            // Row spans along width (top strip of height = rowArea / rw)
            const stripH = Math.min(rh, rowArea / Math.max(1e-6, rw));
            let cx = rx;
            for (let i = 0; i < row.length; i++) {
                const w =
                    i === row.length - 1
                        ? Math.max(0, rx + rw - cx)
                        : row[i].area / Math.max(1e-6, stripH);
                results.push({
                    data: row[i].item,
                    x: cx,
                    y: ry,
                    width: w,
                    height: stripH,
                    normalizedArea: row[i].area,
                });
                cx += w;
            }
            ry += stripH;
            rh = Math.max(0, rh - stripH);
        }
    };

    let currentRow: Array<{ item: T; area: number }> = [];
    let idx = 0;

    while (idx < scaled.length) {
        const next = scaled[idx];
        const shortSide = Math.min(rw, rh);
        const horizontalStrip = rw >= rh;

        if (currentRow.length === 0) {
            currentRow.push(next);
            idx++;
            continue;
        }

        const currentAreas = currentRow.map((d) => d.area);
        const nextAreas = [...currentAreas, next.area];

        if (
            worstAspectRatio(nextAreas, shortSide) <=
            worstAspectRatio(currentAreas, shortSide)
        ) {
            currentRow.push(next);
            idx++;
        } else {
            layoutRow(currentRow, horizontalStrip);
            currentRow = [];
        }
    }

    if (currentRow.length > 0) {
        layoutRow(currentRow, rw >= rh);
    }

    return results;
}