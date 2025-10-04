/*
 * Color lines for GNOME
 * Copyright © 1999 Free Software Foundation
 * Authors: Robert Szokovacs <szo@szo.hu>
 *          Szabolcs Ban <shooby@gnome.hu>
 *          Karuna Grewal <karunagrewal98@gmail.com>
 *          Ruxandra Simion <ruxandra.simion93@gmail.com>
 * Copyright © 2007 Christian Persch
 *
 * This game is free software; you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation; either version 2, or (at your option)
 * any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program; if not, see <https://www.gnu.org/licenses/>.
 */

import { Piece } from './piece.js';

enum Direction {
    RIGHT,
    LEFT,
    UP,
    DOWN,
    UPPER_RIGHT,
    LOWER_LEFT,
    UPPER_LEFT,
    LOWER_RIGHT
}

export class Cell {
    cost: number;

    constructor(
        public row: number,
        public col: number,
        public parent: Cell | null,
        public piece: Piece | null
    ) {
        this.cost = Number.MAX_SAFE_INTEGER;
    }

    equal(cell: Cell): boolean {
        return this.row === cell.row && this.col === cell.col;
    }

    private getNeighbour(board: Cell[][], dir: Direction): Cell | null {
        let row = -1, col = -1;

        switch (dir) {
            case Direction.RIGHT:
                row = this.row;
                col = this.col + 1;
                break;
            case Direction.LEFT:
                row = this.row;
                col = this.col - 1;
                break;
            case Direction.UP:
                row = this.row - 1;
                col = this.col;
                break;
            case Direction.DOWN:
                row = this.row + 1;
                col = this.col;
                break;
            case Direction.UPPER_LEFT:
                row = this.row - 1;
                col = this.col - 1;
                break;
            case Direction.LOWER_RIGHT:
                row = this.row + 1;
                col = this.col + 1;
                break;
            case Direction.UPPER_RIGHT:
                row = this.row - 1;
                col = this.col + 1;
                break;
            case Direction.LOWER_LEFT:
                row = this.row + 1;
                col = this.col - 1;
                break;
        }

        if (row >= 0 && row < board.length &&
            col >= 0 && col < board[0].length) {
            return board[row][col];
        }

        return null;
    }

    getNeighbours(board: Cell[][]): Cell[] {
        const neighbours: Cell[] = [];

        const right = this.getNeighbour(board, Direction.RIGHT);
        if (right && right.piece === null)
            neighbours.push(right);

        const left = this.getNeighbour(board, Direction.LEFT);
        if (left && left.piece === null)
            neighbours.push(left);

        const up = this.getNeighbour(board, Direction.UP);
        if (up && up.piece === null)
            neighbours.push(up);

        const down = this.getNeighbour(board, Direction.DOWN);
        if (down && down.piece === null)
            neighbours.push(down);

        return neighbours;
    }

    private getDirection(board: Cell[][], dir: Direction, list: Cell[]): void {
        for (let cell: Cell | null = this;
            cell !== null && cell.piece !== null && this.piece !== null && cell.piece.equal(this.piece);
            cell = cell.getNeighbour(board, dir)) {
            if (!list.some(c => c.equal(cell!)))
                list.push(cell);
        }
    }

    private getHorizontal(board: Cell[][]): Cell[] {
        const list: Cell[] = [];
        this.getDirection(board, Direction.LEFT, list);
        this.getDirection(board, Direction.RIGHT, list);
        return list;
    }

    private getVertical(board: Cell[][]): Cell[] {
        const list: Cell[] = [];
        this.getDirection(board, Direction.UP, list);
        this.getDirection(board, Direction.DOWN, list);
        return list;
    }

    private getFirstDiagonal(board: Cell[][]): Cell[] {
        const list: Cell[] = [];
        this.getDirection(board, Direction.UPPER_LEFT, list);
        this.getDirection(board, Direction.LOWER_RIGHT, list);
        return list;
    }

    private getSecondDiagonal(board: Cell[][]): Cell[] {
        const list: Cell[] = [];
        this.getDirection(board, Direction.UPPER_RIGHT, list);
        this.getDirection(board, Direction.LOWER_LEFT, list);
        return list;
    }

    getAllDirections(board: Cell[][], nMatch: number): Set<Cell> {
        const inactivate = new Set<Cell>();

        const horizontal = this.getHorizontal(board);
        if (horizontal.length >= nMatch) {
            horizontal.forEach(l => inactivate.add(l));
        }

        const vertical = this.getVertical(board);
        if (vertical.length >= nMatch) {
            vertical.forEach(l => inactivate.add(l));
        }

        const firstDiagonal = this.getFirstDiagonal(board);
        if (firstDiagonal.length >= nMatch) {
            firstDiagonal.forEach(l => inactivate.add(l));
        }

        const secondDiagonal = this.getSecondDiagonal(board);
        if (secondDiagonal.length >= nMatch) {
            secondDiagonal.forEach(l => inactivate.add(l));
        }

        return inactivate;
    }
}

export class Board {
    private grid: Cell[][];
    private open: Cell[] | null = null;
    private closed: Cell[] | null = null;
    private path: Cell[] | null = null;
    private src!: Cell;
    private dst!: Cell;

    public onGridChanged?: () => void;
    public onBoardChanged?: () => void;

    constructor(public nRows: number, public nCols: number) {
        this.grid = this.createGrid(nRows, nCols);
    }

    private createGrid(nRows: number, nCols: number): Cell[][] {
        const grid: Cell[][] = [];
        for (let row = 0; row < nRows; row++) {
            grid[row] = [];
            for (let col = 0; col < nCols; col++) {
                grid[row][col] = new Cell(row, col, null, null);
            }
        }
        return grid;
    }

    reset(nRows: number, nCols: number): void {
        this.nRows = nRows;
        this.nCols = nCols;
        this.grid = this.createGrid(nRows, nCols);
        this.onBoardChanged?.();
    }

    getGrid(): Cell[][] {
        return this.grid;
    }

    setPiece(row: number, col: number, piece: Piece | null): void {
        this.grid[row][col].piece = piece;
    }

    getPiece(row: number, col: number): Piece | null {
        return this.grid[row][col].piece;
    }

    getCell(row: number, col: number): Cell {
        return this.grid[row][col];
    }

    private resetPathSearch(): void {
        if (this.path !== null)
            this.path = [];
        else
            this.path = [];

        for (const row of this.grid) {
            for (const cell of row) {
                cell.parent = null;
                cell.cost = Number.MAX_SAFE_INTEGER;
            }
        }
    }

    // Manhattan distance heuristic
    private manhattan(startX: number, startY: number, endX: number, endY: number): number {
        return Math.abs(startX - endX) + Math.abs(startY - endY);
    }

    private totalCost(start: Cell, end: Cell, currentCost: number): number {
        const g = currentCost + 1;
        const h = this.manhattan(start.row, start.col, end.row, end.col);
        const f = g + h;
        return f;
    }

    private bestCandidate(neighbours: Cell[], currentCost: number, end: Cell): Cell | null {
        let lowestF = Number.MAX_SAFE_INTEGER;
        let bestCandidate: Cell | null = null;

        for (const neighbour of neighbours) {
            neighbour.cost = this.totalCost(neighbour, end, currentCost);

            if (neighbour.cost < lowestF) {
                lowestF = neighbour.cost;
                bestCandidate = neighbour;
            }
        }

        return bestCandidate;
    }

    findPath(startRow: number, startCol: number, endRow: number, endCol: number): Cell[] {
        this.resetPathSearch();

        this.src = this.grid[startRow][startCol];
        this.dst = this.grid[endRow][endCol];

        this.closed = [];
        this.open = [this.src];

        let currentCell: Cell | null = null;
        let currentCost = 0;

        do {
            currentCost = this.closed.length;

            currentCell = this.bestCandidate(this.open, currentCost, this.dst);
            if (currentCell) {
                this.closed.push(currentCell);
                const index = this.open.findIndex(c => c.equal(currentCell!));
                if (index !== -1) {
                    this.open.splice(index, 1);
                }
            }

            if (this.closed.some(c => c.equal(this.dst))) {
                for (let p: Cell | null = this.dst; p !== null; p = p.parent) {
                    this.path!.unshift(p);
                }
                return this.path!;
            }

            if (currentCell) {
                const neighbours = currentCell.getNeighbours(this.grid);
                for (const neighbour of neighbours) {
                    // if this adjacent square is already in the closed list ignore it
                    if (this.closed.some(c => c.equal(neighbour))) {
                        continue;
                    }

                    // if its not in the open list add it
                    if (!this.open.some(c => c.equal(neighbour))) {
                        neighbour.parent = currentCell;
                        this.open.push(neighbour);
                    }
                    // if its already in the open list and using the current score makes it lower,
                    // update the parent because it means it is a better path
                    else {
                        if (this.totalCost(neighbour, this.dst, currentCost) < neighbour.cost) {
                            neighbour.parent = currentCell;
                            neighbour.cost = this.totalCost(neighbour, this.dst, currentCost);
                        }
                    }
                }
            }
        } while (this.open.length !== 0);

        return this.path!;
    }

    gridChanged(): void {
        this.onGridChanged?.();
    }
}
