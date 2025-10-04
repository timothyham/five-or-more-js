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

export class NextPiecesGenerator {
    private pieces: Piece[];

    constructor(
        private nNextPieces: number,
        private nTypes: number
    ) {
        this.pieces = [];
    }

    private yieldNextPiece(): number {
        return Math.floor(Math.random() * this.nTypes);
    }

    yieldNextPieces(): Piece[] {
        this.pieces = [];

        for (let i = 0; i < this.nNextPieces; i++) {
            const id = this.yieldNextPiece();
            this.pieces.push(new Piece(id));
        }

        return this.pieces;
    }
}
