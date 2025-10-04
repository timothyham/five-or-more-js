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

import { Board, Cell } from './board.js';
import { Piece } from './piece.js';
import { NextPiecesGenerator } from './piece-generator.js';

export enum StatusMessage {
    DESCRIPTION,
    NO_PATH,
    GAME_OVER,
    NONE
}

interface GameDifficulty {
    nCols: number;
    nRows: number;
    nTypes: number;
    nNextPieces: number;
}

interface KeyValue {
    key: string;
    name: string;
}

export class Game {
    static readonly N_TYPES = 7;
    static readonly N_ANIMATIONS = 4;
    static readonly N_MATCH = 5;

    static readonly gameDifficulty: GameDifficulty[] = [
        { nRows: -1, nCols: -1, nTypes: -1, nNextPieces: -1 },
        { nRows: 7, nCols: 7, nTypes: 5, nNextPieces: 3 },
        { nRows: 9, nCols: 9, nTypes: 7, nNextPieces: 3 },
        { nRows: 20, nCols: 15, nTypes: 7, nNextPieces: 7 }
    ];

    static readonly scorecats: KeyValue[] = [
        { key: "Small", name: "Small" },
        { key: "Medium", name: "Medium" },
        { key: "Large", name: "Large" }
    ];

    board: Board | null = null;
    nNextPieces!: number;
    private nCells!: number;
    nFilledCells!: number;
    currentPath: Cell[] | null = null;
    animating = false;
    animatingPiece: Piece | null = null;
    score = 0;
    private _currentPathCellPos = -1;
    private _nextPiecesQueue!: Piece[];
    isGameOver = false;
    nCategories = 3;
    scoreCurrentCategory: string | null = null;
    statusMessage: StatusMessage = StatusMessage.DESCRIPTION;

    private nextPiecesGenerator!: NextPiecesGenerator;

    // Event handlers
    public onCurrentPathCellPosChanged?: () => void;
    public onQueueChanged?: (queue: Piece[]) => void;
    public onGameOver?: () => void;
    public onScoreChanged?: (score: number) => void;
    public onStatusMessageChanged?: (message: StatusMessage) => void;

    get nRows(): number {
        if (!this.board) throw new Error("Board not initialized");
        return this.board.nRows;
    }

    get nCols(): number {
        if (!this.board) throw new Error("Board not initialized");
        return this.board.nCols;
    }

    get currentPathCellPos(): number {
        return this._currentPathCellPos;
    }

    set currentPathCellPos(value: number) {
        this._currentPathCellPos = value;
        this.onCurrentPathCellPosChanged?.();
    }

    get nextPiecesQueue(): Piece[] {
        return this._nextPiecesQueue;
    }

    set nextPiecesQueue(value: Piece[]) {
        this._nextPiecesQueue = value;
        this.onQueueChanged?.(this._nextPiecesQueue);
    }

    constructor(public size: number) {
        this.initGame();
    }

    private initGame(): void {
        this.isGameOver = false;
        const nRows = Game.gameDifficulty[this.size].nRows;
        const nCols = Game.gameDifficulty[this.size].nCols;
        this.nNextPieces = Game.gameDifficulty[this.size].nNextPieces;

        this.nCells = nRows * nCols;
        this.nFilledCells = 0;

        this.score = 0;
        this.scoreCurrentCategory = Game.scorecats[this.size - 1].key;

        this.statusMessage = StatusMessage.DESCRIPTION;

        this.nextPiecesGenerator = new NextPiecesGenerator(
            Game.gameDifficulty[this.size].nNextPieces,
            Game.gameDifficulty[this.size].nTypes
        );
        this.generateNextPieces();

        if (this.board === null) {
            this.board = new Board(nRows, nCols);
        } else {
            this.board.reset(nRows, nCols);
        }

        this.fillBoard(nRows, nCols);
        this.generateNextPieces();
    }

    generateNextPieces(): void {
        this.nextPiecesQueue = this.nextPiecesGenerator.yieldNextPieces();
    }

    private fillBoard(nRows: number, nCols: number): void {
        let row = -1, col = -1;

        for (let i = 0; i < this.nextPiecesQueue.length; i++) {
            do {
                row = Math.floor(Math.random() * nRows);
                col = Math.floor(Math.random() * nCols);
            } while (this.board!.getPiece(row, col) !== null);

            this.board!.setPiece(row, col, this.nextPiecesQueue[i]);

            const inactivate = this.board!.getCell(row, col).getAllDirections(
                this.board!.getGrid(),
                Game.N_MATCH
            );

            if (inactivate.size > 0) {
                this.nFilledCells -= inactivate.size;
                inactivate.forEach(cell => {
                    this.board!.setPiece(cell.row, cell.col, null);
                });

                this.updateScore(inactivate.size);
            }

            this.board!.gridChanged();
            this.nFilledCells++;

            if (this.checkGameOver()) {
                this.statusMessage = StatusMessage.GAME_OVER;
                this.onStatusMessageChanged?.(this.statusMessage);
                this.board!.gridChanged();
                return;
            }
        }
    }

    private updateScore(nMatched: number): void {
        this.score += Math.floor(45 * Math.log(0.25 * nMatched));
        this.onScoreChanged?.(this.score);
    }

    private checkGameOver(): boolean {
        if (this.nCells - this.nFilledCells === 0) {
            this.isGameOver = true;
            this.onGameOver?.();
            return true;
        }

        return false;
    }

    nextStep(): void {
        this.fillBoard(this.nRows, this.nCols);
        this.generateNextPieces();
    }

    makeMove(startRow: number, startCol: number, endRow: number, endCol: number): boolean {
        this.currentPath = this.board!.findPath(startRow, startCol, endRow, endCol);

        if (this.currentPath === null || this.currentPath.length === 0) {
            this.statusMessage = StatusMessage.NO_PATH;
            this.onStatusMessageChanged?.(this.statusMessage);
            return false;
        }

        this.currentPathCellPos = 0;
        this.animatingPiece = this.currentPath[this.currentPathCellPos].piece!;
        setTimeout(() => this.animate(), 20);

        return true;
    }

    animate(): boolean {
        this.animating = true;

        const currCell = this.currentPath![this.currentPathCellPos];

        if (this.currentPathCellPos === 0) {
            this.board!.setPiece(currCell.row, currCell.col, null);
        }

        if (this.currentPathCellPos === this.currentPath!.length - 1) {
            this.board!.setPiece(currCell.row, currCell.col, this.animatingPiece);

            this.currentPath = null;
            const inactivate = currCell.getAllDirections(this.board!.getGrid(), Game.N_MATCH);

            if (inactivate.size > 0) {
                this.nFilledCells -= inactivate.size;
                inactivate.forEach(cell => {
                    this.board!.setPiece(cell.row, cell.col, null);
                });

                this.updateScore(inactivate.size);
            }

            if (inactivate.size < Game.N_MATCH) {
                this.nextStep();
            }

            this.board!.gridChanged();
            this.animating = false;

            return false; // REMOVE
        }

        this.currentPathCellPos++;
        setTimeout(() => this.animate(), 20);

        return true; // CONTINUE
    }

    newGame(size: number): void {
        this.size = size;
        this.initGame();
    }
}
